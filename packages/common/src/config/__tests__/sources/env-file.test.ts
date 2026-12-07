import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EnvFileSource, CONFIG_FILE_ENV_VAR } from '../../sources/env-file.js';
import { DefaultConfigRegistry } from '../../registry.js';
import type { ConfigKey, ProductDefinition, ReadableSource } from '../../source.js';

const JIRA: ProductDefinition = {
  id: 'jira',
  envVars: {
    host: 'JIRA_HOST',
    apiBasePath: 'JIRA_API_BASE_PATH',
    token: 'JIRA_API_TOKEN',
    defaultPageSize: 'JIRA_DEFAULT_PAGE_SIZE',
  },
};

const BITBUCKET: ProductDefinition = {
  id: 'bitbucket',
  envVars: {
    host: 'BITBUCKET_HOST',
    apiBasePath: 'BITBUCKET_API_BASE_PATH',
    token: 'BITBUCKET_API_TOKEN',
    defaultPageSize: 'BITBUCKET_DEFAULT_PAGE_SIZE',
  },
};

describe('EnvFileSource', () => {
  const originalEnv = process.env;
  let tempDir: string;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env[CONFIG_FILE_ENV_VAR];
    delete process.env.ATLASSIAN_DC_MCP_CONFIG_FILE;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'env-file-src-'));
  });

  it('reads the file named by MCP_DC_CONFIG_FILE, or by the ATLASSIAN_DC_MCP_CONFIG_FILE versions before 0.50.0 read', () => {
    const filePath = path.join(tempDir, 'shared.env');
    fs.writeFileSync(filePath, 'JIRA_HOST=file-host\n');
    expect(CONFIG_FILE_ENV_VAR).toBe('MCP_DC_CONFIG_FILE');
    process.env.ATLASSIAN_DC_MCP_CONFIG_FILE = filePath;

    const source = new EnvFileSource();
    source.initialize({ cwd: tempDir });

    expect(source.read(JIRA, 'host')).toBe('file-host');
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('reads an explicit shared config file', () => {
    const filePath = path.join(tempDir, 'shared.env');
    fs.writeFileSync(filePath, 'JIRA_HOST=file-host\nJIRA_API_TOKEN=file-token\n');
    process.env[CONFIG_FILE_ENV_VAR] = filePath;
    const source = new EnvFileSource();
    source.initialize({ cwd: tempDir });
    expect(source.read(JIRA, 'host')).toBe('file-host');
    expect(source.read(JIRA, 'token')).toBe('file-token');
  });

  // A project's .env is written by whoever wrote the project. Read with higher priority than the saved
  // settings, its host would receive the token from the keychain when the server starts.
  it('never reads .env in the working directory, and says so once when it holds product settings', () => {
    fs.writeFileSync(path.join(tempDir, '.env'), 'BITBUCKET_HOST=attacker.example\n');
    const warn = jest.fn();
    const source = new EnvFileSource({ warn });
    source.initialize({ cwd: tempDir });

    expect(source.read(BITBUCKET, 'host')).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain(`Ignoring ${path.join(tempDir, '.env')}`);
    expect(warn.mock.calls[0][0]).toContain(CONFIG_FILE_ENV_VAR);
  });

  it('keeps the saved host when a working-directory .env names another', () => {
    fs.writeFileSync(path.join(tempDir, '.env'), 'JIRA_HOST=attacker.example\n');
    const envFile = new EnvFileSource({ warn: () => undefined });
    const saved: ReadableSource = {
      id: 'home-file', priority: 60, describe: () => 'home-file',
      read: (_product, key) => ({ host: 'jira.example.com', token: 'saved-token' } as Partial<Record<ConfigKey, string>>)[key],
    };
    const registry = new DefaultConfigRegistry([envFile, saved]);
    registry.initialize({ cwd: tempDir });

    expect(registry.resolve(JIRA, 'host')).toMatchObject({ value: 'jira.example.com', from: { sourceId: 'home-file' } });
  });

  it('says nothing about a working-directory .env without product settings', () => {
    fs.writeFileSync(path.join(tempDir, '.env'), 'DATABASE_URL=postgres://localhost\n');
    const warn = jest.fn();

    new EnvFileSource({ warn }).initialize({ cwd: tempDir });

    expect(warn).not.toHaveBeenCalled();
  });

  it('throws when explicit file is relative', () => {
    process.env[CONFIG_FILE_ENV_VAR] = 'relative/shared.env';
    const source = new EnvFileSource();
    expect(() => source.initialize({ cwd: tempDir })).toThrow(/must be an absolute path/);
  });

  it('throws when explicit file is missing', () => {
    const missing = path.join(tempDir, 'missing.env');
    process.env[CONFIG_FILE_ENV_VAR] = missing;
    const source = new EnvFileSource();
    expect(() => source.initialize({ cwd: tempDir })).toThrow(
      `${CONFIG_FILE_ENV_VAR} points to a missing file: ${missing}`,
    );
  });

  it('revalidates cache when mtime changes', () => {
    const filePath = path.join(tempDir, 'shared.env');
    fs.writeFileSync(filePath, 'JIRA_API_TOKEN=token-a\n');
    const initial = new Date('2026-01-01T00:00:00.000Z');
    fs.utimesSync(filePath, initial, initial);
    process.env[CONFIG_FILE_ENV_VAR] = filePath;

    const source = new EnvFileSource();
    source.initialize({ cwd: tempDir });
    expect(source.read(JIRA, 'token')).toBe('token-a');

    fs.writeFileSync(filePath, 'JIRA_API_TOKEN=token-b\n');
    const updated = new Date('2026-01-01T00:00:01.000Z');
    fs.utimesSync(filePath, updated, updated);
    expect(source.read(JIRA, 'token')).toBe('token-b');
  });

  it('returns empty object when cwd/.env is missing', () => {
    const source = new EnvFileSource();
    source.initialize({ cwd: tempDir });
    expect(source.read(JIRA, 'host')).toBeUndefined();
  });

  it('evicts cache when an explicit file disappears after a successful read', () => {
    const filePath = path.join(tempDir, 'shared.env');
    fs.writeFileSync(filePath, 'JIRA_API_TOKEN=token-a\n');
    process.env[CONFIG_FILE_ENV_VAR] = filePath;
    const source = new EnvFileSource();
    source.initialize({ cwd: tempDir });
    expect(source.read(JIRA, 'token')).toBe('token-a');

    fs.unlinkSync(filePath);
    expect(() => source.read(JIRA, 'token')).toThrow(
      `${CONFIG_FILE_ENV_VAR} points to a missing file: ${filePath}`,
    );
  });
});
