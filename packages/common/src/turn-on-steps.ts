import { getHomeFilePath } from './config/sources/home-file.js';
import type { ProductDefinition } from './config/source.js';
import { settingOrigin } from './config/settings-files.js';
import { splitList, TOOLSETS_ENV_VAR } from './tool-policy.js';

/*
 * The steps a person follows to turn something on that a setting keeps off, in words an agent can pass on as they
 * are. Most people never open a terminal, so the steps edit the settings file `setup` wrote, in a text editor.
 */

type Env = Record<string, string | undefined>;

export interface TurnOnGuidance {
  /** Why it is off, in a sentence. */
  why: string;
  /** Numbered steps for the person, or for whoever set the server up for them. */
  howToTurnOn: string[];
}

export interface StepsOptions {
  env?: Env;
  platform?: NodeJS.Platform;
}

const EDITORS: Partial<Record<NodeJS.Platform, string>> = { win32: 'Notepad', darwin: 'TextEdit' };
const RESTART = 'Save it, then quit your AI app (Claude, Cursor or the like) completely and open it again, so the server restarts.';
const HANDOFF = 'If someone else set up this MCP server for you, send them these steps.';

/** The `TOOLSETS` line that adds `toolset` to what is set now. */
export function toolsetsLine(toolset: string, env: Env = process.env): Record<string, string> {
  const current = splitList(env[TOOLSETS_ENV_VAR]);
  const next = current.length > 0 ? current : ['default'];
  return { [TOOLSETS_ENV_VAR]: [...new Set([...next, toolset])].join(',') };
}

/** Steps that set each `key=value` line, in the settings file, or where the client's configuration already sets it. */
export function settingSteps(product: ProductDefinition, lines: Record<string, string>, options: StepsOptions = {}): string[] {
  const env = options.env ?? process.env;
  const entries = Object.entries(lines);
  const inClient = entries.filter(([key]) => env[key] !== undefined && settingOrigin(key)?.kind === 'environment');
  if (inClient.length > 0) {
    const text = inClient.map(([key, value]) => `${key}=${value}`).join(' and ');
    return [
      `Your MCP client's configuration sets ${inClient.map(([key]) => key).join(' and ')} (for Claude Desktop, in claude_desktop_config.json; for Claude Code, in .claude.json). Change it there to ${text}.`,
      RESTART,
      HANDOFF,
    ];
  }
  const editor = EDITORS[options.platform ?? process.platform] ?? 'a text editor';
  const shown = entries.map(([key, value]) => `${key}=${value}`).join('\n');
  return [
    `Open ${getHomeFilePath(product)} in ${editor}. If it isn't there, create it.`,
    entries.length === 1 ? `Add this line, or change it if it's already there: ${shown}` : `Add these lines, or change them if they're already there:\n${shown}`,
    RESTART,
    HANDOFF,
  ];
}

const words = (key: string) => key.toLowerCase().split('_').map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');

/** Steps for a tool only some accounts may use: a permission the product's administrators grant. */
export function permissionSteps(productName: string, anyOfPermissions: readonly string[]): string[] {
  const names = anyOfPermissions.map((key) => `"${words(key)}"`);
  return [
    `Ask a ${productName} administrator to give your account ${names.length === 1 ? `the ${names[0]} permission` : `one of these permissions: ${names.join(', ')}`}, in the project or space you're working in.`,
    'Then quit your AI app completely and open it again, so the server reads your permissions afresh.',
  ];
}
