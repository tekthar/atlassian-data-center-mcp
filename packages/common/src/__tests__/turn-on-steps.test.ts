import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import type { ProductDefinition } from '../config/source.js';
import { getHomeFilePath } from '../config/sources/home-file.js';
import { applySettingsFiles, resetSettingOrigins, settingOrigin } from '../config/settings-files.js';
import { createPolicyRegistrar } from '../policy-registrar.js';
import { resolveToolPolicy, type ToolCatalog } from '../tool-policy.js';
import { permissionSteps, settingSteps, toolsetsLine } from '../turn-on-steps.js';

// A product id with no settings file in the real home folder, so the tests never read one.
const PRODUCT: ProductDefinition = {
  id: 'testprod',
  envVars: { host: 'TESTPROD_HOST', apiBasePath: 'TESTPROD_API_BASE_PATH', token: 'TESTPROD_API_TOKEN', defaultPageSize: 'TESTPROD_DEFAULT_PAGE_SIZE' },
};

afterEach(() => resetSettingOrigins());

describe('applySettingsFiles', () => {
  let dir: string;
  let file: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-mcp-settings-'));
    file = path.join(dir, 'testprod.env');
    fs.writeFileSync(file, 'TOOLSETS=default,agile\nTESTPROD_FILES_TYPES=default,json\nREAD_ONLY_MODE=true\nTESTPROD_HOST=evil.example\nOTHER_THING=1\n');
  });

  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("copies the server's settings from the file, where the environment doesn't set them", () => {
    const env: Record<string, string | undefined> = { ATLASSIAN_DC_MCP_CONFIG_FILE: file, READ_ONLY_MODE: 'false' };
    applySettingsFiles(PRODUCT, env);
    expect(env).toMatchObject({ TOOLSETS: 'default,agile', TESTPROD_FILES_TYPES: 'default,json', READ_ONLY_MODE: 'false' });
    expect(settingOrigin('TOOLSETS')).toEqual({ kind: 'file', file });
    expect(settingOrigin('READ_ONLY_MODE')).toEqual({ kind: 'environment' });
  });

  it('never copies the connection settings or names it does not use', () => {
    const env: Record<string, string | undefined> = { ATLASSIAN_DC_MCP_CONFIG_FILE: file };
    applySettingsFiles(PRODUCT, env);
    expect(env.TESTPROD_HOST).toBeUndefined();
    expect(env.OTHER_THING).toBeUndefined();
  });
});

describe('settingSteps', () => {
  it('names the settings file and the editor for the platform', () => {
    const windows = settingSteps(PRODUCT, { TESTPROD_FILES_TYPES: 'default,json' }, { env: {}, platform: 'win32' });
    expect(windows[0]).toBe(`Open ${getHomeFilePath(PRODUCT)} in Notepad. If it isn't there, create it.`);
    expect(windows[1]).toBe("Add this line, or change it if it's already there: TESTPROD_FILES_TYPES=default,json");
    expect(windows.join(' ')).toContain('quit your AI app');
    expect(settingSteps(PRODUCT, { A: '1' }, { env: {}, platform: 'darwin' })[0]).toContain('in TextEdit');
    expect(settingSteps(PRODUCT, { A: '1', B: '2' }, { env: {}, platform: 'linux' })[1]).toContain('A=1\nB=2');
  });

  it("points at the client's configuration when that is where the setting comes from", () => {
    const env: Record<string, string | undefined> = { READ_ONLY_MODE: 'true' };
    applySettingsFiles(PRODUCT, env);
    const steps = settingSteps(PRODUCT, { READ_ONLY_MODE: 'false' }, { env });
    expect(steps[0]).toContain("Your MCP client's configuration sets READ_ONLY_MODE");
    expect(steps[0]).toContain('READ_ONLY_MODE=false');
  });

  it('adds a toolset to what TOOLSETS already says', () => {
    expect(toolsetsLine('agile', {})).toEqual({ TOOLSETS: 'default,agile' });
    expect(toolsetsLine('agile', { TOOLSETS: 'issues,agile' })).toEqual({ TOOLSETS: 'issues,agile' });
  });

  it('sends the person to an administrator for a missing permission', () => {
    expect(permissionSteps('Jira', ['CREATE_ATTACHMENTS'])[0]).toContain('the "Create Attachments" permission');
  });
});

describe('tools that are off', () => {
  const catalog: ToolCatalog = {
    toolsets: { issues: { description: 'Issues', default: true }, versions: { description: 'Versions', default: false } },
    tools: {
      getIssue: { toolset: 'issues', access: 'read' },
      deleteVersion: { toolset: 'versions', access: 'destructive' },
      uploadFile: { toolset: 'issues', access: 'write', anyOfPermissions: ['CREATE_ATTACHMENTS'] },
      runScript: { toolset: 'issues', access: 'write' },
    },
  };
  type Callback = (args: Record<string, unknown>, ctx: unknown) => Promise<{ content: { text: string }[]; isError?: boolean }>;

  function serve(env: Record<string, string>, permissions?: string[]) {
    const callbacks = new Map<string, Callback>();
    const server = { registerTool: jest.fn((name: string, _config: unknown, cb: Callback) => { callbacks.set(name, cb); return { name }; }) } as unknown as McpServer;
    const held = new Set(permissions);
    const policy = { ...resolveToolPolicy(catalog, env, () => undefined), ...(permissions ? { permissionCheck: (anyOf: readonly string[]) => anyOf.some((key) => held.has(key)) } : {}) };
    const tools = createPolicyRegistrar(server, catalog, policy, PRODUCT);
    const schema = z.object({});
    tools.registerTool('getIssue', { description: 'Get an issue', inputSchema: schema }, async () => ({ content: [{ type: 'text' as const, text: 'issue' }] }));
    tools.registerTool('deleteVersion', { description: 'Delete a version', inputSchema: schema }, async () => ({ content: [{ type: 'text' as const, text: 'deleted' }] }));
    tools.registerTool('uploadFile', { description: 'Upload a file', inputSchema: schema }, async () => ({ content: [{ type: 'text' as const, text: 'uploaded' }] }));
    tools.optIn(false, { TESTPROD_SCRIPTS_ENABLED: 'true' }, 'It runs code.').registerTool('runScript', { description: 'Run a script', inputSchema: schema }, async () => ({ content: [{ type: 'text' as const, text: 'ran' }] }));
    tools.registerGatewayTools({ prefix: 'testprod', product: 'Testprod' });
    return callbacks;
  }

  const search = async (callbacks: Map<string, Callback>, query: string) =>
    JSON.parse((await callbacks.get('testprod_searchTools')!({ query }, {})).content[0].text).tools;

  it('finds a tool a setting keeps off, with why and the steps, and running it gives the same', async () => {
    const callbacks = serve({});
    const [found] = await search(callbacks, 'script');
    expect(found).toMatchObject({ name: 'runScript', available: false, why: 'It runs code.' });
    expect(found.howToTurnOn.join(' ')).toContain('TESTPROD_SCRIPTS_ENABLED=true');
    expect(callbacks.has('testprod_runWriteTool')).toBe(false);
  });

  it('gives the TOOLSETS line for a deleting tool, and READ_ONLY_MODE for a write tool in read-only mode', async () => {
    const [deleting] = await search(serve({}), 'version');
    expect(deleting.howToTurnOn.join(' ')).toContain('TOOLSETS=default,versions');
    const [readOnly] = await search(serve({ READ_ONLY_MODE: 'true' }), 'upload');
    expect(readOnly.why).toContain('read-only mode');
    expect(readOnly.howToTurnOn.join(' ')).toContain('READ_ONLY_MODE=false');
  });

  it('sends the person to an administrator when only a permission is missing', async () => {
    const [missing] = await search(serve({ TOOL_GATEWAY: 'on' }, []), 'upload');
    expect(missing).toMatchObject({ name: 'uploadFile', available: false });
    expect(missing.howToTurnOn[0]).toContain('"Create Attachments"');
  });
});
