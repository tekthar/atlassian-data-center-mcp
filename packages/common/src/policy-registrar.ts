import type { McpServer, RegisteredTool, StandardSchemaWithJSON, ToolAnnotations, ToolCallback } from '@modelcontextprotocol/server';
import { auditLogFor } from './audit.js';
import { codeToolName, registerCodeTool } from './code-tool.js';
import { registerGatewayTools } from './gateway-tools.js';
import { createToolGateway, type GatewayOperation } from './tool-gateway.js';
import { annotationsFor, isGatewayTool, isHiddenByPermission, isToolAllowed, type ToolCatalog, type ToolCatalogEntry, type ToolPolicy } from './tool-policy.js';
import { guidanceContext, optInGuidance, policyGuidance, type GuidanceContext } from './unavailable-tools.js';
import type { ProductDefinition } from './config/source.js';

interface ToolConfig<InputArgs, OutputArgs> {
  title?: string;
  description?: string;
  inputSchema?: InputArgs;
  outputSchema?: OutputArgs;
  /** Overrides the annotations derived from the tool's catalog access level. */
  annotations?: ToolAnnotations;
}

/** Same call shape as `McpServer.registerTool`, but only registers tools the policy allows. */
export interface PolicyRegistrar {
  registerTool<OutputArgs extends StandardSchemaWithJSON, InputArgs extends StandardSchemaWithJSON | undefined = undefined>(
    name: string,
    config: ToolConfig<InputArgs, OutputArgs>,
    cb: ToolCallback<InputArgs>,
  ): RegisteredTool | undefined;
  /** Names registered so far, in registration order. */
  registeredTools(): string[];
  /** Tools the server tried to register that only the permission check kept out. */
  hiddenByPermission(): string[];
  /**
   * A registrar for tools that a setting turns on. When `on` is false, their tools aren't registered: a search or a
   * run of one says it is off, `why`, and the steps that set `settings` (with its toolset, when it needs that too).
   */
  optIn(on: boolean, settings: Record<string, string>, why?: string): PolicyRegistrar;
}

/** The server's registrar: tools outside the selected toolsets go to the tool gateway when the policy allows. */
export interface ServerToolRegistrar extends PolicyRegistrar {
  /** Tools offered through the gateway so far, in registration order. */
  gatewayTools(): string[];
  /** Read tools that sandboxed code may call, in registration order. */
  codeTools(): string[];
  /**
   * Call once after every tool is registered. Registers the gateway tools if any tool went to the
   * gateway, and the code tool if the policy allows it. Returns the names registered.
   */
  registerGatewayTools(options: { prefix: string; product: string; gapTool?: string }): string[];
}

function catalogEntry(catalog: ToolCatalog, name: string): ToolCatalogEntry {
  const entry = catalog.tools[name];
  if (!entry) throw new Error(`Tool "${name}" is missing from the tool catalog. Add it with a toolset and an access level.`);
  return entry;
}

export function createPolicyRegistrar(server: McpServer, catalog: ToolCatalog, policy: ToolPolicy, product?: ProductDefinition): ServerToolRegistrar {
  const context: GuidanceContext = guidanceContext(product);
  const registered: string[] = [];
  const hidden: string[] = [];
  const gateway = createToolGateway();
  const codeCallable = createToolGateway();
  // Listed tools are audited by the server itself; tools run through the gateway or from code are audited here.
  const audit = auditLogFor(server);
  const reachedVia = (operation: GatewayOperation, via: 'gateway' | 'code'): GatewayOperation =>
    (audit ? { ...operation, cb: audit.wrap(operation.name, operation.cb, via) } : operation);
  // Code the agent writes never reaches a tool that runs with elevated access, even one that only reads.
  const offerToCode = (operation: GatewayOperation, annotations: ToolAnnotations) => {
    if (policy.codeExecution && operation.access === 'read' && annotations.readOnlyHint !== false && !operation.elevated) codeCallable.add(reachedVia(operation, 'code'));
  };

  const registrar: ServerToolRegistrar = {
    registerTool(name, config, cb) {
      const entry = catalogEntry(catalog, name);
      const annotations = { ...annotationsFor(entry.access), ...config.annotations };
      // A read tool that a setting lets write (saving a download to disk) runs as a write through the gateway.
      const access = entry.access === 'read' && annotations.readOnlyHint === false ? 'write' : entry.access;
      const operation: GatewayOperation = {
        name, toolset: entry.toolset, access, description: config.description ?? '', inputSchema: config.inputSchema, cb: cb as GatewayOperation['cb'],
        ...(entry.elevated ? { elevated: true } : {}),
      };
      if (isToolAllowed(name, entry, policy)) {
        registered.push(name);
        offerToCode(operation, annotations);
        return server.registerTool(name, { ...config, annotations }, cb);
      }
      if (isGatewayTool(name, entry, policy)) {
        gateway.add(reachedVia(operation, 'gateway'));
        offerToCode(operation, annotations);
        return undefined;
      }
      if (isHiddenByPermission(name, entry, policy)) hidden.push(name);
      const guidance = policyGuidance(name, entry, catalog, policy, context);
      if (guidance) gateway.addUnavailable({ name, toolset: entry.toolset, access: entry.access, description: config.description ?? '', ...guidance });
      return undefined;
    },
    registeredTools: () => [...registered],
    hiddenByPermission: () => [...hidden],
    optIn(on, settings, why) {
      if (on) return registrar;
      return {
        ...registrar,
        registerTool(name, config) {
          const entry = catalogEntry(catalog, name);
          const guidance = optInGuidance(entry, catalog, policy, context, settings, why);
          gateway.addUnavailable({ name, toolset: entry.toolset, access: entry.access, description: config.description ?? '', ...guidance });
          return undefined;
        },
      };
    },
    gatewayTools: () => gateway.operations().map((operation) => operation.name),
    codeTools: () => codeCallable.operations().map((operation) => operation.name),
    registerGatewayTools(options) {
      const codeTool = codeCallable.operations().length > 0 ? codeToolName(options.prefix) : undefined;
      const gapToolListed = options.gapTool !== undefined && registered.includes(options.gapTool);
      const searchOff = (policy.gatewayToolsets?.size ?? 0) > 0;
      const names = registerGatewayTools(server, gateway, { ...options, toolsets: catalog.toolsets, codeTool, gapToolListed, searchOff });
      return codeTool ? [...names, registerCodeTool(server, codeCallable, options)] : names;
    },
  };
  return registrar;
}
