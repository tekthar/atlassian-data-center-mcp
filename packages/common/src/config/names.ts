import os from 'node:os';
import path from 'node:path';

/** A server's own name: its npm package, its settings folder (~/.mcp-jira-dc) and its keychain service. */
export const toolName = (productId: string): string => `mcp-${productId}-dc`;

/** The folder `setup` writes each server's settings to, such as ~/.mcp-jira-dc. */
export const toolHomeDir = (productId: string): string => path.join(os.homedir(), `.${toolName(productId)}`);

/** Settings every server reads are named MCP_DC_<name>, such as MCP_DC_CONFIG_FILE. */
export const SHARED_SETTING_PREFIX = 'MCP_DC_';

/*
 * Before 0.50.0 these servers used the names of the project they started from: the ~/.atlassian-dc-mcp folder, the
 * atlassian-dc-mcp keychain service and ATLASSIAN_DC_MCP_* settings. That project still uses them, so ours are read
 * only when our own names hold nothing, and are never changed or deleted.
 */
export const LEGACY_SHARED_SETTING_PREFIX = 'ATLASSIAN_DC_MCP_';
export const LEGACY_KEYCHAIN_SERVICE = 'atlassian-dc-mcp';
export const legacyHomeFilePath = (productId: string): string =>
  path.join(os.homedir(), '.atlassian-dc-mcp', `${productId}.env`);

/** A shared setting by its short name ('AUDIT'): MCP_DC_AUDIT, or else the old ATLASSIAN_DC_MCP_AUDIT. */
export function sharedSetting(name: string, env: Record<string, string | undefined> = process.env): string | undefined {
  const value = env[`${SHARED_SETTING_PREFIX}${name}`];
  return value !== undefined && value.trim() !== '' ? value : env[`${LEGACY_SHARED_SETTING_PREFIX}${name}`];
}
