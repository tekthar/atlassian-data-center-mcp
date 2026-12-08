import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import type { ProductDefinition } from './source.js';
import { LEGACY_SHARED_SETTING_PREFIX, SHARED_SETTING_PREFIX, legacyHomeFilePath, sharedSetting } from './names.js';
import { getHomeFilePath, HomeFileSource } from './sources/home-file.js';

/*
 * The settings files hold more than the connection: TOOLSETS, the opt-in flags, the files folder and the rest. The
 * environment the MCP client passes wins; then the file named by MCP_DC_CONFIG_FILE; then the file `setup`
 * writes. Only setting names this server reads are copied, and never the connection values, which the config
 * registry resolves itself (the token stays out of the environment that child processes inherit).
 */

type Env = Record<string, string | undefined>;

/** Where a setting's value came from: the client's environment, or one of the settings files. */
export type SettingOrigin = { kind: 'environment' } | { kind: 'file'; file: string };

const SHARED_SETTINGS = new Set(['TOOLSETS', 'READ_ONLY_MODE', 'ENABLED_TOOLS', 'TOOL_GATEWAY', 'CODE_EXECUTION', 'PERMISSION_FILTER']);

const origins = new Map<string, SettingOrigin>();

function isServerSetting(product: ProductDefinition, key: string): boolean {
  if (Object.values(product.envVars).includes(key) || key.endsWith('_CONFIG_FILE')) return false;
  return SHARED_SETTINGS.has(key) || [`${product.id.toUpperCase()}_`, SHARED_SETTING_PREFIX, LEGACY_SHARED_SETTING_PREFIX]
    .some((prefix) => key.startsWith(prefix));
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
  const named = sharedSetting('CONFIG_FILE', env)?.trim();
  const home = getHomeFilePath(product);
  const legacy = legacyHomeFilePath(product.id);
  const setupFile = !fs.existsSync(home) && fs.existsSync(legacy) ? legacy : home;
  return [...(named && path.isAbsolute(named) ? [named] : []), setupFile];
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

export type SaveSettingResult = { saved: true; file: string } | { saved: false; why: string };

/**
 * Saves a setting the person chose (such as "Always allow") in the settings file `setup` writes. Not where the
 * client's configuration or another settings file sets it, since that one would still win at the next start.
 */
export function saveSetting(product: ProductDefinition, name: string, value: string, source = new HomeFileSource()): SaveSettingResult {
  const origin = settingOrigin(name);
  if (origin?.kind === 'environment') return { saved: false, why: `your MCP client's configuration sets ${name}` };
  if (origin?.kind === 'file' && path.resolve(origin.file) !== path.resolve(getHomeFilePath(product))) return { saved: false, why: `${origin.file} sets ${name}` };
  try {
    return { saved: true, file: source.saveSetting(product, name, value) };
  } catch (error) {
    return { saved: false, why: error instanceof Error ? error.message : String(error) };
  }
}
