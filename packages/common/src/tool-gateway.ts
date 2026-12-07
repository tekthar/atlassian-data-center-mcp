import type { CallToolResult, StandardSchemaWithJSON } from '@modelcontextprotocol/server';
import type { ToolAccess } from './tool-policy.js';

/**
 * Tools kept out of the tool list but still runnable: the model finds them with a search tool
 * and runs them through a read or write tool, so their schemas cost tokens only when looked up.
 */

type GatewayCallback = (args: unknown, ctx: unknown) => CallToolResult | Promise<CallToolResult>;

export interface GatewayOperation {
  name: string;
  toolset: string;
  access: ToolAccess;
  description: string;
  inputSchema?: StandardSchemaWithJSON;
  /** Needs a session a person approves; see `ToolCatalogEntry.elevated`. */
  elevated?: boolean;
  cb: GatewayCallback;
}

export interface GatewayOperationSummary {
  name: string;
  toolset: string;
  access: ToolAccess;
  /** Present on tools that ask the person to approve elevated access before they run. */
  elevated?: true;
  description: string;
  inputSchema: Record<string, unknown>;
}

/** A catalog tool the server doesn't offer, with why and how the person can turn it on. */
export interface UnavailableTool {
  name: string;
  toolset: string;
  access: ToolAccess;
  description: string;
  why: string;
  howToTurnOn: string[];
}

type Searchable = Pick<GatewayOperation, 'name' | 'toolset' | 'description'>;

const EMPTY_INPUT_SCHEMA = { type: 'object', properties: {} };

const words = (text: string): string[] =>
  text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 1);

const matches = (term: string, candidates: string[]): boolean =>
  candidates.some((word) => word === term || (term.length >= 4 && word.startsWith(term)) || (word.length >= 4 && term.startsWith(word)));

/** Keyword score: a term in the name counts most, then the toolset, then the description. */
export function scoreOperation(operation: Searchable, query: string): number {
  const name = words(operation.name);
  const toolset = words(operation.toolset);
  const description = words(operation.description);
  return words(query).reduce((score, term) => {
    if (matches(term, name)) return score + 3;
    if (matches(term, toolset)) return score + 2;
    return matches(term, description) ? score + 1 : score;
  }, 0);
}

export function inputJsonSchema(schema: StandardSchemaWithJSON | undefined): Record<string, unknown> {
  if (!schema) return EMPTY_INPUT_SCHEMA;
  const { $schema: _ignored, ...json } = schema['~standard'].jsonSchema.input({ target: 'draft-2020-12' });
  return json;
}

export const summarizeOperation = (operation: GatewayOperation): GatewayOperationSummary => ({
  name: operation.name,
  toolset: operation.toolset,
  access: operation.access,
  ...(operation.elevated ? { elevated: true as const } : {}),
  description: operation.description,
  inputSchema: inputJsonSchema(operation.inputSchema),
});

const errorResult = (message: string): CallToolResult => ({ content: [{ type: 'text', text: message }], isError: true });

/** Validates the arguments against the operation's schema, as the MCP server would for a listed tool, then runs it. */
export async function runOperation(operation: GatewayOperation, args: unknown, ctx: unknown): Promise<CallToolResult> {
  if (!operation.inputSchema) return operation.cb(args, ctx);
  const result = await operation.inputSchema['~standard'].validate(args ?? {});
  if (result.issues) {
    const problems = result.issues.map((issue) => {
      const path = (issue.path ?? []).map((part) => (typeof part === 'object' ? String(part.key) : String(part))).join('.');
      return path ? `${path}: ${issue.message}` : issue.message;
    });
    return errorResult(`Invalid arguments for ${operation.name}: ${problems.join('; ')}`);
  }
  return operation.cb(result.value, ctx);
}

export interface ToolGateway {
  add(operation: GatewayOperation): void;
  get(name: string): GatewayOperation | undefined;
  operations(): GatewayOperation[];
  /** Best matches first; an empty query lists the toolset's operations (or all of them) in order. */
  search(query: string, options?: { toolset?: string; limit?: number }): GatewayOperation[];
  /** Records a tool the server doesn't offer, so a search or a run can say how to turn it on. */
  addUnavailable(tool: UnavailableTool): void;
  unavailable(name: string): UnavailableTool | undefined;
  unavailableTools(): UnavailableTool[];
  /** Unavailable tools matching a non-empty query, best first. */
  searchUnavailable(query: string, options?: { toolset?: string; limit?: number }): UnavailableTool[];
}

function bestMatches<T extends Searchable>(pool: T[], query: string, limit: number): T[] {
  return pool
    .map((item) => ({ item, score: scoreOperation(item, query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ item }) => item);
}

export function createToolGateway(): ToolGateway {
  const byName = new Map<string, GatewayOperation>();
  const off = new Map<string, UnavailableTool>();

  return {
    add(operation) {
      byName.set(operation.name, operation);
      off.delete(operation.name);
    },
    get: (name) => byName.get(name),
    operations: () => [...byName.values()],
    search(query, { toolset, limit = 8 } = {}) {
      const pool = [...byName.values()].filter((operation) => !toolset || operation.toolset === toolset);
      if (words(query).length === 0) return pool.slice(0, limit);
      return bestMatches(pool, query, limit);
    },
    addUnavailable(tool) {
      if (!byName.has(tool.name)) off.set(tool.name, tool);
    },
    unavailable: (name) => off.get(name),
    unavailableTools: () => [...off.values()],
    searchUnavailable(query, { toolset, limit = 3 } = {}) {
      if (words(query).length === 0) return [];
      return bestMatches([...off.values()].filter((tool) => !toolset || tool.toolset === toolset), query, limit);
    },
  };
}
