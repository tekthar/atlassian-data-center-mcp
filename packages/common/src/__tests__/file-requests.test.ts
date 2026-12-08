import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { ServerContext } from '@modelcontextprotocol/server';
import type { ProductDefinition } from '../config/source.js';
import { copyCheckedFile } from '../files/file-copy.js';
import { FileRequests, type AskInChat, type FileRequestsDeps } from '../files/file-requests.js';
import { chatAsker, registerFileTools } from '../files/file-tools.js';
import { resolveFilesSettings, type FilesSettings } from '../files/files-folder.js';
import type { PolicyRegistrar } from '../policy-registrar.js';

// A product id with no settings file in the real home folder.
const PRODUCT: ProductDefinition = {
  id: 'testprod',
  envVars: { host: 'TESTPROD_HOST', apiBasePath: 'TESTPROD_API_BASE_PATH', token: 'TESTPROD_API_TOKEN', defaultPageSize: 'TESTPROD_DEFAULT_PAGE_SIZE' },
};

function post(url: string, body: string | Buffer, headers: Record<string, string> = {}): Promise<{ status: number; text: string }> {
  const target = new URL(url);
  return new Promise((resolve, reject) => {
    const request = http.request(target, { method: 'POST', headers: { Origin: target.origin, 'Content-Length': String(Buffer.byteLength(body)), ...headers } }, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk: string) => { text += chunk; });
      response.on('end', () => resolve({ status: response.statusCode ?? 0, text }));
    });
    request.on('error', reject);
    request.end(body);
  });
}

const answer = (url: string, value: 'allow' | 'restart' | 'always' | 'deny') => post(url, `answer=${value}`, { 'Content-Type': 'application/x-www-form-urlencoded' });

describe('FileRequests', () => {
  let root: string;
  let folder: string;
  let outside: string;
  let files: FilesSettings;
  let opened: string[];
  let made: FileRequests[];

  const make = (over: Partial<FileRequestsDeps> = {}) => {
    const requests = new FileRequests({
      product: PRODUCT, productName: 'Jira', files, upload: { enabled: true, maxBytes: 1000 }, env: {},
      openBrowser: (url) => { opened.push(url); return true; }, waitMs: 50, pageMinutes: 1, ...over,
    });
    made.push(requests);
    return requests;
  };
  const write = (dir: string, name: string, content = 'hello') => {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    return file;
  };
  const opens = async () => {
    for (let tries = 0; opened.length === 0 && tries < 100; tries++) await new Promise((resolve) => setTimeout(resolve, 10));
    return opened[opened.length - 1];
  };

  beforeEach(() => {
    root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'dc-mcp-req-')));
    folder = path.join(root, 'Jira files');
    outside = path.join(root, 'Desktop');
    fs.mkdirSync(folder);
    fs.mkdirSync(outside);
    files = { ...resolveFilesSettings(PRODUCT, {}), dir: folder };
    opened = [];
    made = [];
  });

  afterEach(() => {
    made.forEach((requests) => requests.close());
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('refuses a relative path, a folder and a missing file without asking', async () => {
    const ask = jest.fn<ReturnType<AskInChat>, Parameters<AskInChat>>();
    const requests = make();
    for (const requested of ['Desktop/a.pdf', outside, path.join(outside, 'missing.pdf')]) {
      expect(await requests.request({ path: requested, purpose: 'test' }, ask)).toMatchObject({ status: 'refused' });
    }
    expect(ask).not.toHaveBeenCalled();
  });

  it('refuses .json, .env and files without an extension, with the steps to allow them', async () => {
    const ask = jest.fn<ReturnType<AskInChat>, Parameters<AskInChat>>();
    const requests = make();
    const json = await requests.request({ path: write(outside, 'settings.json'), purpose: 'test' }, ask);
    expect(json).toMatchObject({ status: 'refused', why: expect.stringContaining(".json files aren't on the list") });
    const steps = json.status === 'refused' ? json.howToTurnOn ?? [] : [];
    expect(steps.join('\n')).toContain('TESTPROD_FILES_TYPES=default,json');
    expect(steps[steps.length - 1]).toBe(`Or, just this once, put the file in ${folder} yourself and ask again.`);

    const env = await requests.request({ path: write(outside, '.env'), purpose: 'test' }, ask);
    expect(env).toMatchObject({ status: 'refused', why: expect.stringContaining('without an extension') });
    expect(env.status === 'refused' ? env.howToTurnOn : []).toEqual([`Or, just this once, put the file in ${folder} yourself and ask again.`]);
    expect(ask).not.toHaveBeenCalled();
  });

  it('copies a markdown file from any folder once the person says yes, leaving the original', async () => {
    const original = write(path.join(outside, '.hidden'), 'notes.md');
    const ask = jest.fn<ReturnType<AskInChat>, Parameters<AskInChat>>().mockResolvedValue('once');
    const result = await make().request({ path: original, purpose: 'attach to ACS-1' }, ask);

    expect(result).toEqual({ status: 'ready', name: 'notes.md', size: 5, folder, copied: true });
    expect(fs.readFileSync(path.join(folder, 'notes.md'), 'utf8')).toBe('hello');
    expect(fs.existsSync(original)).toBe(true);
    expect(ask.mock.calls[0][0]).toContain('notes.md (5 bytes, from');
    expect(ask.mock.calls[0][0]).toContain('Purpose: attach to ACS-1');
  });

  it('picks a free name when the folder already has the file', async () => {
    write(folder, 'notes.md', 'mine');
    const result = await make().request({ path: write(outside, 'notes.md'), purpose: 'test' }, async () => 'once');
    expect(result).toMatchObject({ status: 'ready', name: 'notes (2).md' });
    expect(fs.readFileSync(path.join(folder, 'notes.md'), 'utf8')).toBe('mine');
  });

  it('reads nothing when the person says no', async () => {
    const result = await make().request({ path: write(outside, 'a.pdf'), purpose: 'test' }, async () => 'deny');
    expect(result).toMatchObject({ status: 'declined' });
    expect(fs.readdirSync(folder)).toEqual([]);
  });

  it('needs no question, and no type check, for a file already in the folder', async () => {
    const ask = jest.fn<ReturnType<AskInChat>, Parameters<AskInChat>>();
    const result = await make().request({ path: write(folder, 'export.json'), purpose: 'test' }, ask);
    expect(result).toEqual({ status: 'ready', name: 'export.json', size: 5, folder, copied: false });
    expect(ask).not.toHaveBeenCalled();
  });

  it("refuses a file over this server's or Jira's limit, or when Jira has attachments off, before asking", async () => {
    const big = write(outside, 'bug.mp4', 'x'.repeat(50));
    const ask = jest.fn<ReturnType<AskInChat>, Parameters<AskInChat>>();
    expect(await make({ upload: { enabled: true, maxBytes: 10 } }).request({ path: big, purpose: 'test' }, ask))
      .toMatchObject({ status: 'refused', why: 'bug.mp4 is 50 bytes, and this server sends files up to 10 bytes.' });
    expect(await make({ productLimits: async () => ({ enabled: true, uploadLimit: 20 }) }).request({ path: big, purpose: 'test' }, ask))
      .toMatchObject({ status: 'refused', why: 'bug.mp4 is 50 bytes, and Jira accepts files up to 20 bytes.' });
    expect(await make({ productLimits: async () => ({ enabled: false }) }).request({ path: big, purpose: 'test' }, ask))
      .toMatchObject({ status: 'refused', why: 'Jira has attachments turned off.' });
    expect(ask).not.toHaveBeenCalled();
  });

  it('removes a copy once it is sent, and never a file the person put in the folder', async () => {
    const requests = make();
    await requests.request({ path: write(outside, 'notes.md'), purpose: 'test' }, async () => 'once');
    write(folder, 'own.pdf');
    await requests.afterUpload('notes.md');
    await requests.afterUpload('own.pdf');
    expect(fs.readdirSync(folder)).toEqual(['own.pdf']);
  });

  it('lists the folder newest first, marking copies it made', async () => {
    const requests = make();
    write(path.join(folder, 'ACS-1'), 'saved.png');
    await requests.request({ path: write(outside, 'notes.md'), purpose: 'test' }, async () => 'once');
    const listed = await requests.list();
    expect(listed.folder).toBe(folder);
    expect(listed.files.map((file) => [file.name, file.temporary ?? false]).sort()).toEqual([['ACS-1/saved.png', false], ['notes.md', true]]);
  });

  it('says how to turn files on when they are off', async () => {
    const off = make({ files: { ...files, enabled: false, offReason: 'TESTPROD_FILES is off.', turnOn: { TESTPROD_FILES: 'on' } } });
    const result = await off.request({ path: write(outside, 'a.pdf'), purpose: 'test' }, async () => 'once');
    expect(result).toMatchObject({ status: 'refused', why: 'TESTPROD_FILES is off.' });
    expect(result.status === 'refused' ? result.howToTurnOn?.join(' ') : '').toContain('TESTPROD_FILES=on');
    expect(off.enabled).toBe(false);
  });

  describe('Allow until restart and Always allow', () => {
    const notAsked = () => jest.fn<ReturnType<AskInChat>, Parameters<AskInChat>>();

    it('Allow until restart skips the question for later files, still checking type and size', async () => {
      const requests = make({ upload: { enabled: true, maxBytes: 10 } });
      const first = await requests.request({ path: write(outside, 'a.png'), purpose: 'test' }, async () => 'restart');
      expect(first).toMatchObject({ status: 'ready', name: 'a.png', note: expect.stringContaining('until your AI app restarts') });

      const ask = notAsked();
      expect(await requests.request({ path: write(outside, 'b.png'), purpose: 'test' }, ask))
        .toMatchObject({ status: 'ready', name: 'b.png', asked: false, note: 'Not asked: you chose Allow until restart. Restart your AI app to be asked again.' });
      expect(await requests.request({ path: write(outside, 'c.json'), purpose: 'test' }, ask)).toMatchObject({ status: 'refused' });
      expect(await requests.request({ path: write(outside, 'd.png', 'x'.repeat(50)), purpose: 'test' }, ask)).toMatchObject({ status: 'refused' });
      expect(ask).not.toHaveBeenCalled();

      const afterRestart = notAsked().mockResolvedValue('deny');
      expect(await make().request({ path: write(outside, 'e.png'), purpose: 'test' }, afterRestart)).toMatchObject({ status: 'declined' });
      expect(afterRestart).toHaveBeenCalled();
    });

    it('Always allow saves <PRODUCT>_FILES_ASK=never and skips the question from then on', async () => {
      const saveSetting = jest.fn().mockReturnValue({ saved: true, file: '/home/me/.mcp-testprod-dc/settings.env' });
      const requests = make({ saveSetting });
      const first = await requests.request({ path: write(outside, 'a.png'), purpose: 'test' }, async () => 'always');
      expect(saveSetting).toHaveBeenCalledWith('TESTPROD_FILES_ASK', 'never');
      expect(first).toMatchObject({ status: 'ready', note: expect.stringContaining('delete the line TESTPROD_FILES_ASK=never from /home/me/.mcp-testprod-dc/settings.env') });

      const ask = notAsked();
      expect(await requests.request({ path: write(outside, 'b.png'), purpose: 'test' }, ask))
        .toMatchObject({ status: 'ready', asked: false, note: expect.stringContaining('Always allow is on (TESTPROD_FILES_ASK=never)') });
      expect(ask).not.toHaveBeenCalled();
    });

    it("Always allow that can't be saved lasts until restart, and says why", async () => {
      const saveSetting = jest.fn().mockReturnValue({ saved: false, why: "your MCP client's configuration sets TESTPROD_FILES_ASK" });
      const requests = make({ saveSetting });
      expect(await requests.request({ path: write(outside, 'a.png'), purpose: 'test' }, async () => 'always'))
        .toMatchObject({ note: expect.stringContaining("couldn't be saved (your MCP client's configuration sets TESTPROD_FILES_ASK)") });
      expect(await requests.request({ path: write(outside, 'b.png'), purpose: 'test' }, notAsked()))
        .toMatchObject({ asked: false, note: expect.stringContaining('Allow until restart') });
    });

    it('never asks with <PRODUCT>_FILES_ASK=never', async () => {
      const ask = notAsked();
      expect(await make({ files: { ...files, ask: 'never' } }).request({ path: write(outside, 'a.png'), purpose: 'test' }, ask))
        .toMatchObject({ status: 'ready', asked: false, note: expect.stringContaining('Always allow is on') });
      expect(ask).not.toHaveBeenCalled();
    });

    it('takes Allow until restart and Always allow on the page, and anything else there as Deny', async () => {
      const saveSetting = jest.fn().mockReturnValue({ saved: true, file: 'settings.env' });
      const requests = make({ saveSetting, waitMs: 5000 });
      const pending = requests.request({ path: write(outside, 'a.png'), purpose: 'test' }, async () => 'unavailable');
      const reply = await answer(await opens(), 'always');
      expect(reply.text).toContain('Always allow');
      expect(await pending).toMatchObject({ status: 'ready', note: expect.stringContaining('Always allow') });
      expect(saveSetting).toHaveBeenCalledTimes(1);

      opened = [];
      const other = make({ waitMs: 5000 });
      const denied = other.request({ path: write(outside, 'b.png'), purpose: 'test' }, async () => 'unavailable');
      await post(await opens(), 'answer=constructor', { 'Content-Type': 'application/x-www-form-urlencoded' });
      expect(await denied).toMatchObject({ status: 'declined' });
    });
  });

  describe('on the page', () => {
    it('asks on a page when the chat can not, and copies once the person allows', async () => {
      const requests = make({ waitMs: 5000 });
      const pending = requests.request({ path: write(outside, 'shot.png'), purpose: 'test' }, async () => 'unavailable');
      const url = await opens();
      expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/files\//);
      expect((await answer(url, 'allow')).status).toBe(200);
      expect(await pending).toMatchObject({ status: 'ready', name: 'shot.png', copied: true });
    });

    it('says it is waiting, then gives the answer on the next call with the same path', async () => {
      const requests = make();
      const file = write(outside, 'shot.png');
      const first = await requests.request({ path: file, purpose: 'test' }, async () => 'unavailable');
      expect(first).toMatchObject({ status: 'waiting', url: opened[0], openedInBrowser: true });
      await answer(opened[0], 'deny');
      expect(await requests.request({ path: file, purpose: 'test' }, async () => 'unavailable')).toMatchObject({ status: 'declined' });
      expect(opened).toHaveLength(1);
      expect(fs.readdirSync(folder)).toEqual([]);
    });

    it('always uses the page with ASK=page, and refuses a post from another site', async () => {
      const ask = jest.fn<ReturnType<AskInChat>, Parameters<AskInChat>>();
      const requests = make({ files: { ...files, ask: 'page' } });
      await requests.request({ path: write(outside, 'shot.png'), purpose: 'test' }, ask);
      expect(ask).not.toHaveBeenCalled();
      expect((await post(opened[0], 'answer=allow', { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'http://evil.example' })).status).toBe(403);
    });

    it('takes a file chosen with the picker, refusing a type not on the list', async () => {
      const requests = make();
      expect(await requests.request({ purpose: 'test' }, async () => 'once')).toMatchObject({ status: 'waiting' });
      const refused = await post(opened[0], 'SECRET=1', { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent('prod.env') });
      expect(refused.status).toBe(422);
      expect(refused.text).toContain('.env files');
      const taken = await post(opened[0], 'png-bytes', { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent('screen shot.png') });
      expect(taken.status).toBe(200);
      expect(await requests.request({ purpose: 'test' }, async () => 'once')).toMatchObject({ status: 'ready', name: 'screen shot.png', size: 9, copied: true });
      expect(fs.readdirSync(folder)).toEqual(['screen shot.png']);
    });

    it('refuses a chosen file over the limit and keeps nothing of it', async () => {
      const requests = make({ upload: { enabled: true, maxBytes: 4 } });
      await requests.request({ purpose: 'test' }, async () => 'once');
      const response = await post(opened[0], 'too many bytes', { 'Content-Type': 'application/octet-stream', 'X-File-Name': 'a.txt' });
      expect(response.status).toBe(422);
      expect(fs.readdirSync(folder)).toEqual([]);
    });

    it('ends a page nobody answers, so nothing is read', async () => {
      const requests = make({ pageMinutes: 0.002, waitMs: 10 });
      const file = write(outside, 'shot.png');
      await requests.request({ path: file, purpose: 'test' }, async () => 'unavailable');
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(await requests.request({ path: file, purpose: 'test' }, async () => 'unavailable')).toMatchObject({ status: 'declined', message: expect.stringContaining('No answer') });
    });
  });
});

describe('copyCheckedFile', () => {
  it('refuses a file that changed after it was checked', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-mcp-copy-'));
    try {
      const source = path.join(dir, 'a.txt');
      fs.writeFileSync(source, 'x');
      const info = fs.statSync(source, { bigint: true });
      await expect(copyCheckedFile({ path: source, size: 1, dev: info.dev, ino: info.ino + 1n }, path.join(dir, 'b.txt'), 10)).rejects.toThrow('changed after it was checked');
      expect(fs.existsSync(path.join(dir, 'b.txt'))).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('asking in the chat', () => {
  const ctx = (elicitInput: jest.Mock) => ({ mcpReq: { elicitInput } }) as unknown as ServerContext;

  it('maps the answer, and falls back to the page when the client can not ask', async () => {
    const accept = (answer?: string) => ctx(jest.fn().mockResolvedValue({ action: 'accept', content: answer === undefined ? {} : { answer } }));
    expect(await chatAsker(accept('Allow this file'), () => true)('q')).toBe('once');
    expect(await chatAsker(accept('Allow until the app restarts'), () => true)('q')).toBe('restart');
    expect(await chatAsker(accept('Always allow'), () => true)('q')).toBe('always');
    expect(await chatAsker(accept(), () => true)('q')).toBe('once');
    expect(await chatAsker(accept('constructor'), () => true)('q')).toBe('once');
    expect(await chatAsker(ctx(jest.fn().mockResolvedValue({ action: 'decline' })), () => true)('q')).toBe('deny');
    expect(await chatAsker(ctx(jest.fn().mockResolvedValue({ action: 'cancel' })), () => true)('q')).toBe('deny');
    expect(await chatAsker(ctx(jest.fn().mockRejectedValue(new Error('unsupported'))), () => true)('q')).toBe('unavailable');
    const never = jest.fn();
    expect(await chatAsker(ctx(never), () => false)('q')).toBe('unavailable');
    expect(never).not.toHaveBeenCalled();
  });

  it('registers the file tools, and the request tells the agent what to do next', async () => {
    const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'dc-mcp-tools-')));
    try {
      const folder = path.join(dir, 'Jira files');
      fs.mkdirSync(folder);
      const source = path.join(dir, 'notes.md');
      fs.writeFileSync(source, 'hi');
      const requests = new FileRequests({ product: PRODUCT, productName: 'Jira', files: { ...resolveFilesSettings(PRODUCT, {}), dir: folder }, upload: { enabled: true, maxBytes: 100 }, env: {} });
      const callbacks = new Map<string, (args: Record<string, unknown>, ctx: unknown) => Promise<{ content: { text: string }[] }>>();
      const registrar = { registerTool: (name: string, _config: unknown, cb: never) => { callbacks.set(name, cb); return undefined; } } as unknown as PolicyRegistrar;
      registrar.optIn = () => registrar;
      registerFileTools(registrar, { prefix: 'jira', productName: 'Jira', requests, canAskInChat: () => true, uploadTool: 'jira_uploadAttachment' });

      expect([...callbacks.keys()]).toEqual(['jira_requestFile', 'jira_listFiles']);
      const elicit = jest.fn().mockResolvedValue({ action: 'accept', content: { answer: 'Allow until the app restarts' } });
      const reply = await callbacks.get('jira_requestFile')!({ path: source, purpose: 'attach' }, ctx(elicit));
      expect(elicit.mock.calls[0][0].requestedSchema.properties.answer.enum).toEqual(['Allow this file', 'Allow until the app restarts', 'Always allow']);
      expect(JSON.parse(reply.content[0].text)).toMatchObject({
        status: 'ready',
        name: 'notes.md',
        next: expect.stringMatching(/jira_uploadAttachment, sourcePath "notes\.md".*Tell the person, in your own words: You chose Allow until restart/),
      });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
