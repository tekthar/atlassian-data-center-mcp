import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import type { ProductDefinition } from './source.js';
import { ATLASSIAN_DC_MCP_CONFIG_FILE_ENV_VAR } from './sources/env-file.js';
import { getHomeFilePath } from './sources/home-file.js';

/*
 * The settings files hold more than the connection: TOOLSETS, the opt-in flags, the files folder and the rest. The
 * environment the MCP client passes wins; then the file named by ATLASSIAN_DC_MCP_CONFIG_FILE; then the file `setup`
 * writes. Only setting names this server reads are copied, and never the connection values, which the config
 * registry resolves itself (the token stays out of the environment that child processes inherit).
 */

type Env = Record<string, string | undefined>;

/** Where a setting's value came from: the client's environment, or one of the settings files. */
export type SettingOrigin = { kind: 'environment' } | { kind: 'file'; file: string };

const SHARED_SETTINGS = new Set(['TOOLSETS', 'READ_ONLY_MODE', 'ENABLED_TOOLS', 'TOOL_GATEWAY', 'CODE_EXECUTION', 'PERMISSION_FILTER']);

const origins = new Map<string, SettingOrigin>();

function isServerSetting(product: ProductDefinition, key: string): boolean {
  if (Object.values(product.envVars).includes(key) || key === ATLASSIAN_DC_MCP_CONFIG_FILE_ENV_VAR) return false;
  return SHARED_SETTINGS.has(key) || key.startsWith(`${product.id.toUpperCase()}_`) || key.startsWith('ATLASSIAN_DC_MCP_');
}

function readSettingsFile(file: string): Record<string, string> {
  try {
    return dotenv.parse(fs.readFileSync(file));
  } catch {
    return {};
  }
}

/** The settings files in the order they're read, the first winning: the client-named file, then `setup`'s. */
export function settingsFiles(product: ProductDefinition, env: Env = process.env): string[] {
  const named = env[ATLASSIAN_DC_MCP_CONFIG_FILE_ENV_VAR]?.trim();
  return [...(named && path.isAbsolute(named) ? [named] : []), getHomeFilePath(product)];
}

/** Copies the server's settings from the settings files into `env` where the environment doesn't set them. */
export function applySettingsFiles(product: ProductDefinition, env: Env = process.env): void {
  for (const [key, value] of Object.entries(env)) {
    if (value !== undefined && isServerSetting(product, key)) origins.set(key, { kind: 'environment' });
  }
  for (const file of settingsFiles(product, env)) {
    for (const [key, value] of Object.entries(readSettingsFile(file))) {
      if (!isServerSetting(product, key) || env[key] !== undefined) continue;
      env[key] = value;
      origins.set(key, { kind: 'file', file });
    }
  }
}

/** Where a setting came from, when it is set. */
export function settingOrigin(key: string): SettingOrigin | undefined {
  return origins.get(key);
}

/** For tests: forget recorded origins. */
export function resetSettingOrigins(): void {
  origins.clear();
}
