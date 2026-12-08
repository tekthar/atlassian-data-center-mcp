import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { unavailableResult } from './gateway-tools.js';
import type { TurnOnGuidance } from './turn-on-steps.js';

/**
 * For a server without a tool search (Bitbucket): lists a tool that a setting keeps off, so the agent finds it.
 * Calling it changes nothing and answers why it is off and the steps that turn it on.
 */
export function registerSwitchedOffTool(server: McpServer, name: string, summary: string, guidance: TurnOnGuidance): void {
  server.registerTool(name, {
    description: `${summary} Switched off on this server: ${guidance.why} Calling it changes nothing and returns the steps to turn it on; give them to the person as they are.`,
    inputSchema: z.looseObject({}),
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async () => unavailableResult({ name, toolset: '', access: 'write', description: summary, ...guidance }));
}
