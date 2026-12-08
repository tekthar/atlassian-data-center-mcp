import type http from 'node:http';
import { readdir, realpath, rm, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { freeFileName } from '../attachment-gateway.js';
import { saveSetting, settingOrigin, type SaveSettingResult } from '../config/settings-files.js';
import type { ProductDefinition } from '../config/source.js';
import type { LocalPage } from '../local-page.js';
import { settingSteps } from '../turn-on-steps.js';
import { openConsentPage, type FileAnswer, type FileQuestion } from './consent-page.js';
import { formatBytes, insideFolder, inspectLocalFile, isRefusal, type LocalFile, type Refusal } from './file-checks.js';
import { copyCheckedFile, TooLargeError, writeCapped } from './file-copy.js';
import { describeFileTypes, fileType, isAllowedFileType } from './file-types.js';
import type { FilesSettings } from './files-folder.js';

/*
 * Getting a file from anywhere on the person's computer into the files folder, with their OK each time:
 *
 *   path ──checks (type, size)──▶ asked in the chat ──Allow──▶ copied into the folder
 *                                  └─ or on a page ──Allow──▶ copied into the folder
 *   no path ──▶ a page with "Choose file" ──chosen──▶ copied into the folder
 *
 * The client's own "allow this tool?" prompt isn't enough here: people set it to "always allow". So the server asks
 * itself. A page waits up to 40 seconds per call and stays open for 10 minutes, so the agent can call again for the
 * answer. Copies made here are temporary: once one is sent, it is removed.
 *
 * The person may answer "Allow until restart" (remembered by this process) or "Always allow" (saved as
 * <PRODUCT>_FILES_ASK=never); then later files are copied without a question, and each result says so. The type and
 * size checks still apply to every file.
 */

type Env = Record<string, string | undefined>;

/** The product's own attachment settings, where it reports them (Jira does). */
export interface ProductLimits {
  enabled: boolean;
  uploadLimit?: number;
}

/** Allow this file, every file until the AI app restarts, or every file from now on. */
export type Permission = Exclude<FileAnswer, 'deny'>;
export type ChatAnswer = FileAnswer | 'unavailable';
/** Asks the person in the chat; `unavailable` when the client can't, so the page asks instead. */
export type AskInChat = (message: string) => Promise<ChatAnswer>;

export type FileRequestResult =
  | { status: 'ready'; name: string; size: number; folder: string; copied: boolean; asked?: false; note?: string }
  | { status: 'waiting'; url: string; openedInBrowser: boolean; openUntil: string }
  | { status: 'declined'; message: string }
  | { status: 'refused'; why: string; howToTurnOn?: string[] };

export interface FileRequestsDeps {
  product: ProductDefinition;
  productName: string;
  files: FilesSettings;
  /** The upload direction of the attachment gateway. */
  upload: { enabled: boolean; maxBytes: number; offReason?: string; turnOn?: Record<string, string> };
  productLimits?: () => Promise<ProductLimits | undefined>;
  openBrowser?: (url: string) => boolean;
  env?: Env;
  waitMs?: number;
  pageMinutes?: number;
  /** Saves "Always allow" in the settings file; by default the one `setup` writes. */
  saveSetting?: (name: string, value: string) => SaveSettingResult;
}

export interface ListedFile {
  name: string;
  size: number;
  modified: string;
  /** A copy this server made; it is removed once sent. */
  temporary?: true;
}

interface Pending {
  key: string;
  page?: LocalPage;
  result?: FileRequestResult;
  opened: boolean;
  openUntil: number;
  waiters: (() => void)[];
  timer?: ReturnType<typeof setTimeout>;
}

const PICK = '(chosen on the page)';
const DECLINED: FileRequestResult = { status: 'declined', message: 'The person said no. Nothing was read.' };
const MAX_LISTED = 200;

export class FileRequests {
  private pending?: Pending;
  private readonly temporary = new Set<string>();
  /** Set when the person chose to skip the question, or when the settings say never to ask. */
  private allowed?: { until: 'restart' | 'always'; file?: string };

  constructor(private readonly deps: FileRequestsDeps) {
    if (deps.files.ask === 'never') this.allowed = { until: 'always' };
  }

  get enabled(): boolean {
    return this.deps.files.enabled && this.deps.upload.enabled;
  }

  get folder(): string {
    return this.deps.files.dir;
  }

  /** Why requests are off, and the setting lines that turn them on. */
  offGuidance(): { why: string; settings: Record<string, string> } {
    const { files, upload } = this.deps;
    if (!files.enabled) return { why: files.offReason ?? 'Local files are off.', settings: files.turnOn ?? {} };
    return { why: upload.offReason ?? 'Uploading files is off.', settings: upload.turnOn ?? {} };
  }

  /** Checks the file, asks the person, and copies it into the folder; or says why not. */
  async request(args: { path?: string; purpose: string }, askInChat: AskInChat): Promise<FileRequestResult> {
    if (!this.enabled) {
      const off = this.offGuidance();
      return { status: 'refused', why: off.why, howToTurnOn: settingSteps(this.deps.product, off.settings, { env: this.env }) };
    }
    const key = args.path?.trim() || PICK;
    if (this.pending?.key === key) return this.waitFor(this.pending);
    if (key === PICK) return this.askToPick(args.purpose);
    const file = await inspectLocalFile(key);
    if (isRefusal(file)) return { status: 'refused', ...file };
    const inFolder = insideFolder(file.path, await realpath(this.folder).catch(() => this.folder));
    if (inFolder) return this.ready(inFolder, file.size, false);
    const refusal = this.typeRefusal(file.name) ?? (await this.sizeRefusal(file.name, file.size));
    if (refusal) return { status: 'refused', ...refusal };
    if (this.allowed) return this.copyIn(file, { asked: false, note: this.notAskedNote() });
    if (this.deps.files.ask !== 'page') {
      const answer = await askInChat(this.chatQuestion(file, args.purpose));
      if (answer === 'deny') return DECLINED;
      if (answer !== 'unavailable') return this.allow(file, answer);
    }
    const shown = { name: file.name, from: file.folder, size: formatBytes(file.size) };
    return this.ask(key, { ...this.question(args.purpose), file: shown }, file);
  }

  /** Closes a page still waiting for an answer. */
  close(): void {
    this.drop();
  }

  /** After a successful upload: removes the file when it is a copy this server made. */
  async afterUpload(name: string): Promise<void> {
    const key = name.replace(/\\/g, '/');
    if (this.temporary.delete(key)) await rm(join(this.folder, key), { force: true });
  }

  /** The files in the folder (and one level of subfolders), newest first. */
  async list(): Promise<{ folder: string; files: ListedFile[]; more?: number }> {
    const entries = await readdir(this.folder, { recursive: true, withFileTypes: true }).catch(() => []);
    const files: ListedFile[] = [];
    for (const entry of entries) {
      const path = join(entry.parentPath, entry.name);
      const name = entry.isFile() ? insideFolder(path, this.folder) : undefined;
      const info = name && name.split('/').length <= 2 ? await stat(path).catch(() => undefined) : undefined;
      if (!name || !info) continue;
      files.push({ name, size: info.size, modified: info.mtime.toISOString(), ...(this.temporary.has(name) ? { temporary: true as const } : {}) });
    }
    files.sort((a, b) => b.modified.localeCompare(a.modified));
    return { folder: this.folder, files: files.slice(0, MAX_LISTED), ...(files.length > MAX_LISTED ? { more: files.length - MAX_LISTED } : {}) };
  }

  private get env(): Env {
    return this.deps.env ?? process.env;
  }

  private question(purpose: string): FileQuestion {
    return { productName: this.deps.productName, purpose, folder: this.folder };
  }

  private chatQuestion(file: LocalFile, purpose: string): string {
    return `Allow the agent to send ${file.name} (${formatBytes(file.size)}, from ${file.folder}) to ${this.deps.productName}?\n`
      + `Purpose: ${purpose}\nIt is copied into ${this.folder} first; the original stays where it is.\n`
      + 'Allow until restart, or Always allow, sends the files the agent asks for later without this question. The checks on type and size always apply.';
  }

  private ready(name: string, size: number, copied: boolean, extra: { asked?: false; note?: string } = {}): FileRequestResult {
    return { status: 'ready', name, size, folder: this.folder, copied, ...extra };
  }

  /** Copies the file the person allowed, remembering "until restart" or saving "always" first. */
  private async allow(file: LocalFile, permission: Permission): Promise<FileRequestResult> {
    return this.copyIn(file, permission === 'once' ? {} : { note: this.remember(permission) });
  }

  private remember(permission: 'restart' | 'always'): string {
    const later = 'the files the agent asks for are sent without asking';
    if (permission === 'restart') {
      this.allowed = { until: 'restart' };
      return `You chose Allow until restart: until your AI app restarts, ${later}.`;
    }
    const name = this.deps.files.settings.ask;
    const saved = (this.deps.saveSetting ?? ((key, value) => saveSetting(this.deps.product, key, value)))(name, 'never');
    if (!saved.saved) {
      this.allowed = { until: 'restart' };
      return `You chose Always allow, but it couldn't be saved (${saved.why}), so ${later} only until your AI app restarts.`;
    }
    this.allowed = { until: 'always', file: saved.file };
    return `You chose Always allow: from now on ${later}. To be asked again, delete the line ${name}=never from ${saved.file} and restart your AI app.`;
  }

  /** Why a file was copied without a question, and how to have the question back. */
  private notAskedNote(): string {
    if (this.allowed?.until === 'restart') return 'Not asked: you chose Allow until restart. Restart your AI app to be asked again.';
    const name = this.deps.files.settings.ask;
    const origin = settingOrigin(name);
    const where = this.allowed?.file ?? (origin?.kind === 'file' ? origin.file : undefined);
    const remove = where ? `delete the line ${name}=never from ${where}` : `remove ${name}=never from your MCP client's configuration`;
    return `Not asked: Always allow is on (${name}=never). To be asked again, ${remove} and restart your AI app.`;
  }

  private typeRefusal(name: string): Refusal | undefined {
    const { types, settings } = this.deps.files;
    if (isAllowedFileType(name, types)) return undefined;
    const type = fileType(name);
    const kind = type ? `.${type} files aren't` : "files without an extension (such as .env or id_rsa) aren't";
    const why = `${name} wasn't sent: ${kind} on the list of types this server may read from your computer (${describeFileTypes(types)}).`;
    const current = this.env[settings.types]?.trim() || 'default';
    const steps = type ? settingSteps(this.deps.product, { [settings.types]: `${current},${type}` }, { env: this.env }) : [];
    return { why, howToTurnOn: [...steps, `Or, just this once, put the file in ${this.folder} yourself and ask again.`] };
  }

  /** The most this server and the product accept, and whether the product has attachments off. */
  private async limits(): Promise<{ bytes: number; byProduct: boolean; off: boolean }> {
    const product = await this.deps.productLimits?.().catch(() => undefined);
    const productLimit = product?.uploadLimit && product.uploadLimit > 0 ? product.uploadLimit : Infinity;
    return { bytes: Math.min(this.deps.upload.maxBytes, productLimit), byProduct: productLimit < this.deps.upload.maxBytes, off: product?.enabled === false };
  }

  private async sizeRefusal(name: string, size: number): Promise<Refusal | undefined> {
    const { productName, product } = this.deps;
    const limits = await this.limits();
    if (limits.off) return { why: `${productName} has attachments turned off.`, howToTurnOn: [`Ask a ${productName} administrator to turn attachments on.`] };
    if (size <= limits.bytes) return undefined;
    const smaller = 'Make the file smaller (shorten or compress a video, or zip the file), then ask again.';
    if (limits.byProduct) {
      return { why: `${name} is ${formatBytes(size)}, and ${productName} accepts files up to ${formatBytes(limits.bytes)}.`, howToTurnOn: [smaller, `Or ask a ${productName} administrator to raise the attachment size limit.`] };
    }
    const setting = `${product.id.toUpperCase()}_ATTACHMENTS_MAX_UPLOAD_BYTES`;
    return { why: `${name} is ${formatBytes(size)}, and this server sends files up to ${formatBytes(limits.bytes)}.`, howToTurnOn: [smaller, ...settingSteps(product, { [setting]: String(size) }, { env: this.env })] };
  }

  private async copyIn(file: LocalFile, extra: { asked?: false; note?: string } = {}): Promise<FileRequestResult> {
    try {
      const destination = await freeFileName(join(this.folder, file.name));
      const size = await copyCheckedFile(file, destination, (await this.limits()).bytes);
      this.temporary.add(basename(destination));
      return this.ready(basename(destination), size, true, extra);
    } catch (error) {
      return { status: 'refused', why: error instanceof Error ? error.message : String(error) };
    }
  }

  private async askToPick(purpose: string): Promise<FileRequestResult> {
    const limits = await this.limits();
    if (limits.off) return { status: 'refused', why: `${this.deps.productName} has attachments turned off.`, howToTurnOn: [`Ask a ${this.deps.productName} administrator to turn attachments on.`] };
    return this.ask(PICK, { ...this.question(purpose), accept: [...this.deps.files.types] }, undefined);
  }

  /** Opens the page (closing any earlier one) and waits a little for the answer. */
  private async ask(key: string, question: FileQuestion, file: LocalFile | undefined): Promise<FileRequestResult> {
    this.drop();
    const minutes = this.deps.pageMinutes ?? 10;
    const pending: Pending = { key, opened: false, openUntil: Date.now() + minutes * 60_000, waiters: [] };
    this.pending = pending;
    pending.page = await openConsentPage(question, {
      onAnswer: async (answer) => this.settle(pending, answer !== 'deny' && file ? await this.allow(file, answer) : DECLINED),
      onFile: file ? undefined : (name, request) => this.receive(pending, name, request),
    });
    pending.timer = setTimeout(() => this.expire(pending, minutes), minutes * 60_000);
    pending.timer.unref?.();
    pending.opened = this.deps.openBrowser?.(pending.page.url) ?? false;
    return this.waitFor(pending);
  }

  /** A file chosen on the page: checked, then written into the folder as it arrives. */
  private async receive(pending: Pending, rawName: string, request: http.IncomingMessage): Promise<{ done: boolean; message: string }> {
    const name = basename(rawName.replace(/\\/g, '/'));
    const refusal = this.typeRefusal(name);
    if (refusal) return { done: false, message: `${refusal.why.replace(`${name} wasn't sent: `, '')} Choose another file, or Cancel.` };
    const limits = await this.limits();
    const tooLarge = `${name} is larger than ${formatBytes(limits.bytes)}, the most ${limits.byProduct ? this.deps.productName : 'this server'} accepts. Choose a smaller file, or Cancel.`;
    if (Number(request.headers['content-length']) > limits.bytes) return { done: false, message: tooLarge };
    const destination = await freeFileName(join(this.folder, name));
    try {
      const size = await writeCapped(request, destination, limits.bytes, () => tooLarge);
      this.temporary.add(basename(destination));
      return { done: true, message: this.settle(pending, this.ready(basename(destination), size, true)) };
    } catch (error) {
      if (error instanceof TooLargeError) return { done: false, message: tooLarge };
      throw error;
    }
  }

  /** Records the answer, wakes a waiting call, and returns what the page says. */
  private settle(pending: Pending, result: FileRequestResult): string {
    pending.result = result;
    pending.page?.close();
    pending.waiters.splice(0).forEach((wake) => wake());
    if (result.status === 'ready') return `${result.name} is in your files folder. The agent can carry on; you can close this page.${result.note ? ` ${result.note}` : ''}`;
    return result.status === 'refused' ? result.why : 'Nothing was sent.';
  }

  private expire(pending: Pending, minutes: number): void {
    pending.page?.close();
    pending.result ??= { status: 'declined', message: `No answer within ${minutes} minutes, so nothing was read. Ask again if it's still needed.` };
    pending.waiters.splice(0).forEach((wake) => wake());
  }

  private async waitFor(pending: Pending): Promise<FileRequestResult> {
    if (!pending.result) await this.waitForAnswer(pending, this.deps.waitMs ?? 40_000);
    if (this.pending !== pending) return pending.result ?? { status: 'declined', message: 'A newer file request replaced this one.' };
    if (!pending.result) return { status: 'waiting', url: pending.page?.url ?? '', openedInBrowser: pending.opened, openUntil: new Date(pending.openUntil).toISOString() };
    this.drop();
    return pending.result;
  }

  private waitForAnswer(pending: Pending, ms: number): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, ms);
      timer.unref?.();
      pending.waiters.push(() => { clearTimeout(timer); resolve(); });
    });
  }

  private drop(): void {
    const pending = this.pending;
    if (!pending) return;
    this.pending = undefined;
    clearTimeout(pending.timer);
    pending.page?.close();
    pending.waiters.splice(0).forEach((wake) => wake());
  }
}
