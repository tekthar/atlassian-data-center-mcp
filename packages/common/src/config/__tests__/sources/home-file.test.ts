import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { HomeFileSource, getHomeFilePath } from '../../sources/home-file.js';
import { legacyHomeFilePath } from '../../names.js';
import { applySettingsFiles, resetSettingOrigins, saveSetting } from '../../settings-files.js';
import type { ProductDefinition } from '../../source.js';

const JIRA: ProductDefinition = {
  id: 'jira',
  envVars: {
    host: 'JIRA_HOST',
    apiBasePath: 'JIRA_API_BASE_PATH',
    token: 'JIRA_API_TOKEN',
    defaultPageSize: 'JIRA_DEFAULT_PAGE_SIZE',
  },
};

const CONFLUENCE: ProductDefinition = {
  id: 'confluence',
  envVars: {
    host: 'CONFLUENCE_HOST',
    apiBasePath: 'CONFLUENCE_API_BASE_PATH',
    token: 'CONFLUENCE_API_TOKEN',
    defaultPageSize: 'CONFLUENCE_DEFAULT_PAGE_SIZE',
  },
};

describe('HomeFileSource', () => {
  let tempHome: string;
  let homedirSpy: jest.SpyInstance;

  beforeEach(() => {
    tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'home-file-src-'));
    homedirSpy = jest.spyOn(os, 'homedir').mockReturnValue(tempHome);
  });

  afterEach(() => {
    homedirSpy.mockRestore();
    fs.rmSync(tempHome, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  it("keeps each server's settings in its own folder", () => {
    expect(getHomeFilePath(JIRA)).toBe(path.join(tempHome, '.mcp-jira-dc', 'settings.env'));
    expect(getHomeFilePath(CONFLUENCE)).toBe(path.join(tempHome, '.mcp-confluence-dc', 'settings.env'));
  });

  describe('settings an earlier version saved in ~/.atlassian-dc-mcp', () => {
    const writeLegacy = (contents: string) => {
      fs.mkdirSync(path.dirname(legacyHomeFilePath('jira')), { recursive: true });
      fs.writeFileSync(legacyHomeFilePath('jira'), contents);
    };

    it('are copied to the new file on first read, and the old file is left as it is', () => {
      writeLegacy('JIRA_HOST=old-host\nJIRA_FILES_TYPES=default,json\n');

      expect(new HomeFileSource().read(JIRA, 'host')).toBe('old-host');

      expect(fs.readFileSync(getHomeFilePath(JIRA), 'utf8')).toContain('JIRA_FILES_TYPES=default,json');
      expect(fs.readFileSync(legacyHomeFilePath('jira'), 'utf8')).toBe('JIRA_HOST=old-host\nJIRA_FILES_TYPES=default,json\n');
    });

    it('are ignored once the new file exists', () => {
      writeLegacy('JIRA_HOST=old-host\n');
      fs.mkdirSync(path.dirname(getHomeFilePath(JIRA)), { recursive: true });
      fs.writeFileSync(getHomeFilePath(JIRA), 'JIRA_HOST=new-host\n');

      expect(new HomeFileSource().read(JIRA, 'host')).toBe('new-host');
    });

    it('are still read in place when the copy fails', () => {
      writeLegacy('JIRA_API_TOKEN=old-token\n');
      const source = new HomeFileSource({ platform: 'win32', restrictToCurrentUser: () => { throw new Error('icacls failed'); } });

      expect(source.read(JIRA, 'token')).toBe('old-token');
      expect(fs.existsSync(getHomeFilePath(JIRA))).toBe(false);
    });
  });

  it('returns undefined when the home file does not exist', () => {
    expect(new HomeFileSource().read(JIRA, 'host')).toBeUndefined();
  });

  it('writes values and reads them back', () => {
    const source = new HomeFileSource();
    source.write(JIRA, 'host', 'j-host');
    source.write(JIRA, 'token', 'j-token');
    expect(source.read(JIRA, 'host')).toBe('j-host');
    expect(source.read(JIRA, 'token')).toBe('j-token');
  });

  it('writes files with mode 0600 on POSIX', () => {
    if (process.platform === 'win32') {
      return;
    }
    const source = new HomeFileSource();
    source.write(JIRA, 'host', 'j-host');
    const stat = fs.statSync(getHomeFilePath(JIRA));
    expect(stat.mode & 0o777).toBe(0o600);
  });

  it('merge preserves unrelated keys', () => {
    const filePath = getHomeFilePath(JIRA);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, 'JIRA_HOST=old\nUNRELATED_KEY=keep-me\n', { mode: 0o600 });
    const source = new HomeFileSource();
    source.write(JIRA, 'host', 'new');
    const contents = fs.readFileSync(filePath, 'utf8');
    expect(contents).toContain('JIRA_HOST=new');
    expect(contents).toContain('UNRELATED_KEY=keep-me');
  });

  it('clear removes only the specified key', () => {
    const source = new HomeFileSource();
    source.write(JIRA, 'host', 'j-host');
    source.write(JIRA, 'token', 'j-token');
    source.clear(JIRA, 'token');
    expect(source.read(JIRA, 'host')).toBe('j-host');
    expect(source.read(JIRA, 'token')).toBeUndefined();
  });

  it('quotes values that contain whitespace', () => {
    const source = new HomeFileSource();
    source.write(JIRA, 'host', 'value with spaces');
    const contents = fs.readFileSync(getHomeFilePath(JIRA), 'utf8');
    expect(contents).toMatch(/JIRA_HOST="value with spaces"/);
    expect(source.read(JIRA, 'host')).toBe('value with spaces');
  });

  it('stores each product in its own file', () => {
    const source = new HomeFileSource();
    source.write(JIRA, 'host', 'j-host');
    source.write(CONFLUENCE, 'host', 'c-host');
    expect(fs.existsSync(getHomeFilePath(JIRA))).toBe(true);
    expect(fs.existsSync(getHomeFilePath(CONFLUENCE))).toBe(true);
    expect(source.read(JIRA, 'host')).toBe('j-host');
    expect(source.read(CONFLUENCE, 'host')).toBe('c-host');
  });

  it('evicts cache when the home file is deleted externally so writes do not merge stale values', () => {
    const source = new HomeFileSource();
    source.write(JIRA, 'host', 'stale-host');
    expect(source.read(JIRA, 'host')).toBe('stale-host');

    fs.unlinkSync(getHomeFilePath(JIRA));
    expect(source.read(JIRA, 'host')).toBeUndefined();

    source.write(JIRA, 'token', 'fresh-token');
    const contents = fs.readFileSync(getHomeFilePath(JIRA), 'utf8');
    expect(contents).not.toContain('stale-host');
    expect(contents).toContain('JIRA_API_TOKEN=fresh-token');
  });

  it('removes the temp file if rename fails', () => {
    const source = new HomeFileSource();
    const renameSpy = jest.spyOn(fs, 'renameSync').mockImplementation(() => {
      throw new Error('boom');
    });
    try {
      expect(() => source.write(JIRA, 'host', 'x')).toThrow('boom');
      const dir = path.dirname(getHomeFilePath(JIRA));
      const entries = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
      expect(entries.filter((e) => e.includes('.tmp-'))).toEqual([]);
    } finally {
      renameSpy.mockRestore();
    }
  });

  describe('on Windows', () => {
    const files = () => fs.readdirSync(path.dirname(getHomeFilePath(JIRA)));

    it('limits the file to the current user before it replaces the old one', () => {
      const restricted: string[] = [];
      const source = new HomeFileSource({ platform: 'win32', restrictToCurrentUser: (file) => restricted.push(file) });

      source.write(JIRA, 'token', 'j-token');

      expect(restricted).toHaveLength(1);
      expect(restricted[0]).toContain(`${getHomeFilePath(JIRA)}.tmp-`);
      expect(source.read(JIRA, 'token')).toBe('j-token');
    });

    it('refuses to keep the token in a file it could not limit, and leaves no temporary file', () => {
      const source = new HomeFileSource({ platform: 'win32', restrictToCurrentUser: () => { throw new Error('icacls failed'); } });

      expect(() => source.write(JIRA, 'token', 'j-token')).toThrow(/Could not limit .*settings\.env to your Windows account.*icacls failed/);
      expect(files()).toEqual([]);
    });

    it('still saves settings without the token when the limit fails', () => {
      const source = new HomeFileSource({ platform: 'win32', restrictToCurrentUser: () => { throw new Error('icacls failed'); } });

      source.write(JIRA, 'host', 'j-host');

      expect(source.read(JIRA, 'host')).toBe('j-host');
    });

    it('does not run icacls on other platforms', () => {
      const restrict = jest.fn();

      new HomeFileSource({ platform: 'linux', restrictToCurrentUser: restrict }).write(JIRA, 'token', 'j-token');

      expect(restrict).not.toHaveBeenCalled();
    });
  });

  describe('saving one setting the person chose', () => {
    const file = () => getHomeFilePath(JIRA);
    const writeFile = (contents: string) => {
      fs.mkdirSync(path.dirname(file()), { recursive: true });
      fs.writeFileSync(file(), contents);
    };
    const source = () => new HomeFileSource({ restrictToCurrentUser: () => undefined });

    afterEach(() => resetSettingOrigins());

    it('adds the line and keeps the rest of the file, comments included', () => {
      writeFile('# set up by setup\r\nJIRA_HOST=h\r\nTOOLSETS=default');

      expect(source().saveSetting(JIRA, 'JIRA_FILES_ASK', 'never')).toBe(file());

      expect(fs.readFileSync(file(), 'utf8')).toBe('# set up by setup\r\nJIRA_HOST=h\r\nTOOLSETS=default\nJIRA_FILES_ASK=never\n');
    });

    it('changes the line where it is already there', () => {
      writeFile('JIRA_FILES_ASK=page\r\nJIRA_HOST=h\r\n');

      source().saveSetting(JIRA, 'JIRA_FILES_ASK', 'never');

      expect(fs.readFileSync(file(), 'utf8')).toBe('JIRA_FILES_ASK=never\r\nJIRA_HOST=h\r\n');
    });

    it('creates the file, copying in what an earlier version saved first', () => {
      fs.mkdirSync(path.dirname(legacyHomeFilePath('jira')), { recursive: true });
      fs.writeFileSync(legacyHomeFilePath('jira'), 'JIRA_HOST=old-host\n');

      source().saveSetting(JIRA, 'JIRA_FILES_ASK', 'never');

      expect(fs.readFileSync(file(), 'utf8')).toBe('JIRA_HOST=old-host\nJIRA_FILES_ASK=never\n');
      expect(fs.readFileSync(legacyHomeFilePath('jira'), 'utf8')).toBe('JIRA_HOST=old-host\n');
    });

    it("isn't saved where the client's configuration sets it, since that would still win", () => {
      applySettingsFiles(JIRA, { JIRA_FILES_ASK: 'page' });

      expect(saveSetting(JIRA, 'JIRA_FILES_ASK', 'never', source())).toEqual({ saved: false, why: "your MCP client's configuration sets JIRA_FILES_ASK" });
      expect(fs.existsSync(file())).toBe(false);
    });

    it('is saved in the settings file otherwise', () => {
      expect(saveSetting(JIRA, 'JIRA_FILES_ASK', 'never', source())).toEqual({ saved: true, file: file() });
    });
  });
});
