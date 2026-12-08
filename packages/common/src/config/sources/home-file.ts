import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { legacyHomeFilePath, toolHomeDir } from '../names.js';
import type { ConfigKey, ProductDefinition, SourceId, WritableSource } from '../source.js';
import { getNonEmptyValue } from '../source.js';
import {
  DotenvFileCache,
  DotenvFileNotFoundError,
  type ParsedEnvironment,
} from './dotenv-file-cache.js';
import { restrictToCurrentWindowsUser } from './windows-acl.js';

/** The settings file `setup` writes: ~/.mcp-jira-dc/settings.env. */
function getHomeFilePath(product: ProductDefinition | string): string {
  const id = typeof product === 'string' ? product : product.id;
  return path.join(toolHomeDir(id), 'settings.env');
}

function needsQuoting(value: string): boolean {
  return /[\s#'"]/.test(value);
}

function serializeValue(value: string): string {
  if (!needsQuoting(value)) {
    return value;
  }
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function serialize(values: ParsedEnvironment): string {
  const lines: string[] = [];
  for (const [key, raw] of Object.entries(values)) {
    lines.push(`${key}=${serializeValue(raw)}`);
  }
  return lines.length > 0 ? `${lines.join('\n')}\n` : '';
}

export type HomeFileDeps = {
  platform: NodeJS.Platform;
  /** Limits a file to the current user; on Windows, where the 0600 mode is ignored. */
  restrictToCurrentUser: (file: string) => void;
};

export class HomeFileSource implements WritableSource {
  readonly id: SourceId = 'home-file';
  readonly priority = 60;

  private cache = new DotenvFileCache();
  private readonly deps: HomeFileDeps;

  constructor(deps: Partial<HomeFileDeps> = {}) {
    this.deps = { platform: process.platform, restrictToCurrentUser: (file) => restrictToCurrentWindowsUser(file), ...deps };
  }

  isAvailable(): boolean {
    return true;
  }

  read(product: ProductDefinition, key: ConfigKey): string | undefined {
    const values = this.loadFile(product);
    return getNonEmptyValue(values[product.envVars[key]]);
  }

  describe(): string {
    return 'home-file (~/.mcp-<product>-dc/settings.env)';
  }

  describeForProduct(product: ProductDefinition): string {
    return `home-file (${getHomeFilePath(product)})`;
  }

  write(product: ProductDefinition, key: ConfigKey, value: string): void {
    const envVar = product.envVars[key];
    const existing = this.readFileIgnoringErrors(product);
    existing[envVar] = value;
    this.persist(product, existing);
  }

  clear(product: ProductDefinition, key: ConfigKey): void {
    const envVar = product.envVars[key];
    const existing = this.readFileIgnoringErrors(product);
    if (!(envVar in existing)) {
      return;
    }
    delete existing[envVar];
    this.persist(product, existing);
  }

  private loadFile(product: ProductDefinition): ParsedEnvironment {
    try {
      return this.cache.load(getHomeFilePath(product));
    } catch (error) {
      if (error instanceof DotenvFileNotFoundError) {
        return this.adoptLegacyFile(product);
      }
      throw error;
    }
  }

  /** Copies the settings a version before 0.50.0 saved in ~/.atlassian-dc-mcp, leaving that file as it is. */
  private adoptLegacyFile(product: ProductDefinition): ParsedEnvironment {
    let values: ParsedEnvironment;
    try {
      values = dotenv.parse(fs.readFileSync(legacyHomeFilePath(product.id)));
    } catch {
      return {};
    }
    try {
      this.persist(product, values);
    } catch {
      // Not copied, say because the file holding the token couldn't be limited to this user: read the old one.
    }
    return values;
  }

  private readFileIgnoringErrors(product: ProductDefinition): ParsedEnvironment {
    try {
      return { ...this.loadFile(product) };
    } catch {
      return {};
    }
  }

  /**
   * Sets one setting in the file, such as JIRA_FILES_ASK=never, keeping its other lines and comments as they are;
   * returns the file's path. A file a version before 0.50.0 left in ~/.atlassian-dc-mcp is copied in first.
   */
  saveSetting(product: ProductDefinition, name: string, value: string): string {
    const values = this.readFileIgnoringErrors(product);
    const filePath = getHomeFilePath(product);
    const text = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : serialize(values);
    const line = `${name}=${serializeValue(value)}`;
    const existing = new RegExp(`^[ \\t]*(?:export[ \\t]+)?${name}[ \\t]*=[^\\r\\n]*`, 'gm');
    const next = text.search(existing) !== -1
      ? text.replace(existing, line)
      : `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`;
    this.writeText(product, next, dotenv.parse(next));
    return filePath;
  }

  private persist(product: ProductDefinition, values: ParsedEnvironment): void {
    this.writeText(product, serialize(values), values);
  }

  private writeText(product: ProductDefinition, text: string, values: ParsedEnvironment): void {
    const filePath = getHomeFilePath(product);
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });

    const tmpPath = `${filePath}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
    try {
      fs.writeFileSync(tmpPath, text, { mode: 0o600 });
      this.restrict(tmpPath, product, values);
      fs.renameSync(tmpPath, filePath);
    } catch (error) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        // best-effort cleanup
      }
      throw error;
    }

    this.cache.invalidate();
  }

  /**
   * On Windows, limits the file to the current user before it replaces the old one. A file holding the token is
   * never left with inherited permissions: if they can't be replaced, the write fails. One without the token
   * (host, base path, page size) is written anyway.
   */
  private restrict(file: string, product: ProductDefinition, values: ParsedEnvironment): void {
    if (this.deps.platform !== 'win32') return;
    try {
      this.deps.restrictToCurrentUser(file);
    } catch (error) {
      if (getNonEmptyValue(values[product.envVars.token]) === undefined) return;
      throw new Error(`Could not limit ${getHomeFilePath(product)} to your Windows account, so the token was not saved there (${(error as Error).message}).`);
    }
  }
}

export { getHomeFilePath };
