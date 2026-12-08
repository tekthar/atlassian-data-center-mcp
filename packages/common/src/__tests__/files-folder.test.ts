import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveAttachmentGateway, resolveDownloadDestination } from '../attachment-gateway.js';
import type { ProductDefinition } from '../config/source.js';
import { DEFAULT_FILE_TYPES, describeFileTypes, fileType, isAllowedFileType, parseFileTypes } from '../files/file-types.js';
import { documentsFolder, ensureFilesFolder, resolveFilesSettings, type FilesFolderDeps } from '../files/files-folder.js';

const PRODUCT: ProductDefinition = {
  id: 'jira',
  envVars: { host: 'JIRA_HOST', apiBasePath: 'JIRA_API_BASE_PATH', token: 'JIRA_API_TOKEN', defaultPageSize: 'JIRA_DEFAULT_PAGE_SIZE' },
};

const silentWarn = () => undefined;

describe('file types', () => {
  it('allows documents, images and videos by default, and keeps config and secret files out', () => {
    const types = parseFileTypes(undefined);
    for (const name of ['report.PDF', 'notes.md', 'screen.png', 'bug.mp4', 'run.log', 'logs.zip']) expect(isAllowedFileType(name, types)).toBe(true);
    for (const name of ['settings.json', '.env', 'prod.env', 'id_rsa', 'key.pem', 'deploy.sh', 'config.yaml', 'Makefile']) expect(isAllowedFileType(name, types)).toBe(false);
  });

  it('adds to the list with "default,json" and replaces it with a list of its own', () => {
    expect(isAllowedFileType('a.json', parseFileTypes('default,json'))).toBe(true);
    expect(isAllowedFileType('a.pdf', parseFileTypes('default,json'))).toBe(true);
    const replaced = parseFileTypes(' .PNG, *.pdf ');
    expect([...replaced].sort()).toEqual(['pdf', 'png']);
    expect(isAllowedFileType('a.docx', replaced)).toBe(false);
  });

  it('never matches a file without an extension, whatever the list says', () => {
    expect(fileType('.env')).toBe('');
    expect(isAllowedFileType('id_rsa', parseFileTypes('default,'))).toBe(false);
  });

  it('describes the list for a sentence', () => {
    expect(describeFileTypes(parseFileTypes(undefined))).toBe('documents, images, videos, audio, logs and zip files');
    expect(describeFileTypes(parseFileTypes('default,json'))).toBe('documents, images, videos, audio, logs and zip files, .json');
    expect(describeFileTypes(parseFileTypes('pdf'))).toBe('.pdf');
    expect(DEFAULT_FILE_TYPES).not.toContain('json');
  });
});

describe('the files folder', () => {
  let home: string;
  let docs: string;

  const deps = (over: Partial<FilesFolderDeps> = {}): FilesFolderDeps => ({
    platform: 'win32', homedir: () => home, exists: (p) => fs.existsSync(p), windowsDocuments: () => docs, ...over,
  });

  beforeEach(() => {
    home = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-mcp-home-'));
    docs = path.join(home, 'OneDrive', 'Documents');
    fs.mkdirSync(docs, { recursive: true });
  });

  afterEach(() => fs.rmSync(home, { recursive: true, force: true }));

  it('uses the Documents folder Windows shows, even when OneDrive moved it', () => {
    expect(resolveFilesSettings(PRODUCT, {}, deps()).dir).toBe(path.join(docs, 'Jira files'));
  });

  it('falls back to ~/Documents, then to the home folder', () => {
    fs.mkdirSync(path.join(home, 'Documents'));
    expect(documentsFolder(deps({ platform: 'darwin' }))).toBe(path.join(home, 'Documents'));
    expect(documentsFolder(deps({ windowsDocuments: () => undefined }))).toBe(path.join(home, 'Documents'));
    fs.rmSync(path.join(home, 'Documents'), { recursive: true });
    expect(documentsFolder(deps({ platform: 'linux' }))).toBe(home);
  });

  it('takes the folder from JIRA_FILES_DIR, then JIRA_ATTACHMENTS_DIR, when it is a full path', () => {
    const chosen = path.join(home, 'chosen');
    expect(resolveFilesSettings(PRODUCT, { JIRA_FILES_DIR: chosen, JIRA_ATTACHMENTS_DIR: docs }, deps()).dir).toBe(chosen);
    expect(resolveFilesSettings(PRODUCT, { JIRA_ATTACHMENTS_DIR: chosen }, deps()).dir).toBe(chosen);
    expect(resolveFilesSettings(PRODUCT, { JIRA_FILES_DIR: 'relative/dir' }, deps()).dir).toBe(path.join(docs, 'Jira files'));
  });

  it('reads the other settings, and says how to turn files back on when they are off', () => {
    const settings = resolveFilesSettings(PRODUCT, { JIRA_FILES: 'off', JIRA_FILES_TYPES: 'pdf', JIRA_FILES_ASK: 'page' }, deps());
    expect(settings).toMatchObject({ enabled: false, ask: 'page', offReason: 'JIRA_FILES is off.', turnOn: { JIRA_FILES: 'on' } });
    expect([...settings.types]).toEqual(['pdf']);
    expect(resolveFilesSettings(PRODUCT, {}, deps())).toMatchObject({ enabled: true, ask: 'auto', settings: { ask: 'JIRA_FILES_ASK' } });
    expect(resolveFilesSettings(PRODUCT, { JIRA_FILES_ASK: ' Never ' }, deps()).ask).toBe('never');
    expect(resolveFilesSettings(PRODUCT, { JIRA_FILES_ASK: 'sometimes' }, deps()).ask).toBe('auto');
  });

  it('creates the folder, and turns files off with a reason when it can not', () => {
    const settings = resolveFilesSettings(PRODUCT, {}, deps());
    expect(ensureFilesFolder(settings, silentWarn).enabled).toBe(true);
    expect(fs.statSync(settings.dir).isDirectory()).toBe(true);

    const blocker = path.join(home, 'a-file');
    fs.writeFileSync(blocker, 'x');
    const blocked = ensureFilesFolder({ ...settings, dir: path.join(blocker, 'inside') }, silentWarn);
    expect(blocked).toMatchObject({ enabled: false, turnOn: { JIRA_FILES_DIR: expect.any(String) } });
    expect(blocked.offReason).toContain("couldn't be created");
  });
});

describe('the attachment gateway with the files folder', () => {
  let dir: string;
  let files: ReturnType<typeof resolveFilesSettings>;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-mcp-files-'));
    files = { ...resolveFilesSettings(PRODUCT, {}), dir };
  });

  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('reads uploads from and saves downloads into the folder, with no setting', () => {
    const gateway = resolveAttachmentGateway(PRODUCT, { env: {}, warn: silentWarn, files });
    const real = fs.realpathSync.native(dir);
    expect(gateway.upload).toMatchObject({ enabled: true, roots: [real], maxBytes: 100 * 1024 * 1024 });
    expect(gateway.download).toMatchObject({ enabled: true, roots: [real], maxBytes: 500 * 1024 * 1024 });
  });

  it('lets the older settings decide a direction when they are set, keeping the folder as a root', () => {
    const other = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-mcp-other-'));
    try {
      const gateway = resolveAttachmentGateway(PRODUCT, {
        env: { JIRA_ATTACHMENTS_UPLOAD_ENABLED: 'true', JIRA_ATTACHMENTS_UPLOAD_ROOTS: other, JIRA_ATTACHMENTS_DOWNLOAD_ENABLED: 'false' }, warn: silentWarn, files,
      });
      expect(gateway.upload.roots).toEqual([fs.realpathSync.native(other), fs.realpathSync.native(dir)]);
      expect(gateway.download).toMatchObject({ enabled: false, offReason: 'JIRA_ATTACHMENTS_DOWNLOAD_ENABLED is off.', turnOn: { JIRA_ATTACHMENTS_DOWNLOAD_ENABLED: 'true' } });
    } finally {
      fs.rmSync(other, { recursive: true, force: true });
    }
  });

  it('is off, with the files reason, when files are off', () => {
    const gateway = resolveAttachmentGateway(PRODUCT, { env: {}, warn: silentWarn, files: { ...files, enabled: false, offReason: 'JIRA_FILES is off.', turnOn: { JIRA_FILES: 'on' } } });
    expect(gateway.upload).toMatchObject({ enabled: false, offReason: 'JIRA_FILES is off.', turnOn: { JIRA_FILES: 'on' } });
  });

  it('saves a download under the issue key and picks a free name instead of failing', async () => {
    const side = resolveAttachmentGateway(PRODUCT, { env: {}, warn: silentWarn, files }).download;
    const first = await resolveDownloadDestination({ requestedName: 'bug.mp4', side, subfolder: 'ACS-123' });
    expect(first).toBe(path.join(fs.realpathSync.native(dir), 'ACS-123', 'bug.mp4'));
    fs.writeFileSync(first, 'x');
    expect(await resolveDownloadDestination({ requestedName: 'bug.mp4', side, subfolder: 'ACS-123' })).toBe(path.join(path.dirname(first), 'bug (2).mp4'));
    const escaped = await resolveDownloadDestination({ requestedName: 'a.txt', side, subfolder: '../..' });
    expect(path.relative(fs.realpathSync.native(dir), escaped).split(path.sep)).toEqual(['_..', 'a.txt']);
  });
});
