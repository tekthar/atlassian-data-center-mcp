import type { ProductDefinition } from './config/source.js';
import { isHiddenByPermission, type ToolCatalog, type ToolCatalogEntry, type ToolPolicy } from './tool-policy.js';
import { permissionSteps, settingSteps, toolsetsLine, type TurnOnGuidance } from './turn-on-steps.js';

/*
 * Why a catalog tool isn't offered, and the steps that would offer it. A search or a run of such a tool answers with
 * these instead of "unknown tool", so the agent can tell the person what to do.
 */

type Env = Record<string, string | undefined>;

export interface GuidanceContext {
  /** Names the settings file in the steps; without it the steps stay generic. */
  product?: ProductDefinition;
  /** "Jira", "Confluence" or "Bitbucket". */
  productName: string;
  env?: Env;
}

export function guidanceContext(product?: ProductDefinition, env?: Env): GuidanceContext {
  const id = product?.id ?? 'server';
  return { product, productName: id[0].toUpperCase() + id.slice(1), env };
}

function steps(context: GuidanceContext, lines: Record<string, string>): string[] {
  if (context.product) return settingSteps(context.product, lines, { env: context.env });
  const text = Object.entries(lines).map(([key, value]) => `${key}=${value}`).join(' and ');
  return [`Set ${text} in the server's settings, then restart it.`];
}

/** The `TOOLSETS` line a tool still needs once its own setting is on: deleting tools and toolsets kept out of the search. */
function toolsetLines(entry: ToolCatalogEntry, catalog: ToolCatalog, policy: ToolPolicy, env?: Env): Record<string, string> {
  if (policy.toolsets.has(entry.toolset)) return {};
  const searchable = entry.access !== 'destructive' && catalog.toolsets[entry.toolset]?.gateway !== false && (policy.gatewayToolsets?.has(entry.toolset) ?? false);
  return searchable ? {} : toolsetsLine(entry.toolset, env);
}

/** Why the policy keeps a tool out, when a person can change that; undefined when it is offered or `ENABLED_TOOLS` decides. */
export function policyGuidance(name: string, entry: ToolCatalogEntry, catalog: ToolCatalog, policy: ToolPolicy, context: GuidanceContext): TurnOnGuidance | undefined {
  if (isHiddenByPermission(name, entry, policy)) {
    return { why: `Your ${context.productName} account doesn't have the permission this tool needs.`, howToTurnOn: permissionSteps(context.productName, entry.anyOfPermissions ?? []) };
  }
  if (policy.enabledTools) return undefined;
  if (policy.readOnly && entry.access !== 'read') {
    return { why: 'The server runs in read-only mode (READ_ONLY_MODE), so tools that change anything are off.', howToTurnOn: steps(context, { READ_ONLY_MODE: 'false' }) };
  }
  const lines = toolsetLines(entry, catalog, policy, context.env);
  if (Object.keys(lines).length === 0) return undefined;
  const why = entry.access === 'destructive'
    ? `It deletes, so it's offered only when its toolset, ${entry.toolset}, is named in TOOLSETS.`
    : `Its toolset, ${entry.toolset}, is off.`;
  return { why, howToTurnOn: steps(context, lines) };
}

/** Why a tool that a setting turns on is off, with every line it needs: the setting, and its toolset where required. */
export function optInGuidance(entry: ToolCatalogEntry, catalog: ToolCatalog, policy: ToolPolicy, context: GuidanceContext, settings: Record<string, string>, why?: string): TurnOnGuidance {
  const readOnly: Record<string, string> = policy.readOnly && entry.access !== 'read' ? { READ_ONLY_MODE: 'false' } : {};
  const lines = { ...settings, ...readOnly, ...toolsetLines(entry, catalog, policy, context.env) };
  return { why: why ?? 'A setting keeps it off until someone turns it on.', howToTurnOn: steps(context, lines) };
}
