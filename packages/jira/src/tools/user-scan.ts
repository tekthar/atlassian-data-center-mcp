import { adminRequest } from './admin-requests.js';
import { asArray, asRecord } from './context.js';
import { textOrUndefined } from './workflow-operations.js';

/*
 * Reading Jira's whole user directory with the time each user last signed in. Jira lists users in pages without that
 * time (/rest/api/2/user/list); only each user's own record has it (lastLoginTime), so it takes one request a user.
 * With thousands of users that is longer than one tool call may take, so a scan keeps what it has read: each call
 * carries on where the last one stopped, and nothing runs between calls.
 */

export interface DirectoryUser {
  name: string;
  displayName?: string;
  emailAddress?: string;
  active: boolean;
  /** ISO time; null when they never signed in; missing when it wasn't read. */
  lastLogin?: string | null;
}

export interface ScanScope {
  includeInactive: boolean;
  lastLogin: boolean;
}

const PAGE = 1000;
const AT_ONCE = 8;
/** Failed reads in a row after which the scan stops with Jira's error instead of asking for everyone else. */
const MAX_FAILED_IN_A_ROW = 20;
const TOO_MANY_REQUESTS = 429;

const rethrown = (error: unknown) => error;

const shapeUser = (value: unknown): DirectoryUser => {
  const user = asRecord(value);
  return { name: String(user.name ?? ''), displayName: textOrUndefined(user.displayName), emailAddress: textOrUndefined(user.emailAddress), active: user.active === true };
};

/** A user's last sign-in as an ISO time, or null when they never signed in. */
async function lastLoginOf(name: string): Promise<string | null> {
  const user = asRecord(await adminRequest({ method: 'GET', url: '/api/2/user', query: { username: name } }, rethrown));
  const time = textOrUndefined(user.lastLoginTime);
  if (!time) return null;
  const at = new Date(time.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  return Number.isNaN(at.getTime()) ? time : at.toISOString();
}

export class UserScan {
  readonly users: DirectoryUser[] = [];
  /** When the last user was read; undefined until then. */
  finishedAt?: number;
  /** Jira refused a request for coming too fast; the next call tries again. */
  slowedDown = false;
  private listed = false;
  private cursor?: string;
  private readonly unread: DirectoryUser[] = [];
  private readonly triedTwice = new Set<string>();
  private failedInARow = 0;
  private running?: Promise<void>;

  constructor(private readonly scope: ScanScope) {}

  /** How far the scan is, for the answer while it isn't finished. */
  progress(): { listed: boolean; accounts: number; read: number } {
    return { listed: this.listed, accounts: this.users.length, read: this.users.length - this.unread.length };
  }

  /** Reads on until everything is read or the deadline passes. Calls made meanwhile share the same reading. */
  async advance(deadline: number): Promise<boolean> {
    this.slowedDown = false;
    while (this.finishedAt === undefined && !this.slowedDown && Date.now() < deadline) {
      this.running ??= this.run(deadline).finally(() => {
        this.running = undefined;
      });
      await this.running;
    }
    return this.finishedAt !== undefined;
  }

  private async run(deadline: number): Promise<void> {
    while (!this.listed) {
      if (Date.now() >= deadline) return;
      await this.listPage();
    }
    this.failedInARow = 0;
    const readers = await Promise.allSettled(Array.from({ length: AT_ONCE }, () => this.readLogins(deadline)));
    const failed = readers.find((reader) => reader.status === 'rejected');
    if (failed) throw failed.reason;
    if (this.unread.length === 0) this.finishedAt = Date.now();
  }

  private async listPage(): Promise<void> {
    const page = asRecord(await adminRequest({ method: 'GET', url: '/api/2/user/list', query: { cursor: this.cursor, maxResults: PAGE } }, rethrown));
    const users = asArray(page.values).map(asRecord).filter((user) => user.deleted !== true).map(shapeUser)
      .filter((user) => this.scope.includeInactive || user.active);
    this.users.push(...users);
    if (this.scope.lastLogin) this.unread.push(...users);
    this.cursor = page.isLast === true ? undefined : textOrUndefined(String(page.nextCursor ?? ''));
    this.listed = this.cursor === undefined;
  }

  private async readLogins(deadline: number): Promise<void> {
    while (this.unread.length > 0 && !this.slowedDown && Date.now() < deadline) {
      const user = this.unread.shift()!;
      try {
        user.lastLogin = await lastLoginOf(user.name);
        this.failedInARow = 0;
      } catch (error) {
        this.readFailed(user, error);
      }
    }
  }

  /** Puts the user back for one more try. Throws when Jira keeps failing, for example when the token has expired. */
  private readFailed(user: DirectoryUser, error: unknown): void {
    if (asRecord(error).status === TOO_MANY_REQUESTS) {
      this.slowedDown = true;
      this.unread.push(user);
      return;
    }
    this.failedInARow += 1;
    if (this.failedInARow >= MAX_FAILED_IN_A_ROW) {
      this.unread.push(user);
      throw error;
    }
    if (this.triedTwice.has(user.name)) return;
    this.triedTwice.add(user.name);
    this.unread.push(user);
  }
}

/** How long a scan is kept after it was last read on, so filters and further pages of the same list are answered at once. */
const KEEP_MS = 15 * 60_000;

/** The scans in progress or just finished, by what they cover. */
export class UserScans {
  private readonly scans = new Map<string, { scan: UserScan; touched: number }>();

  /** The scan of this scope, carried on until it is finished or the deadline passes. */
  async advance(scope: ScanScope, deadline: number): Promise<{ scan: UserScan; finished: boolean }> {
    this.forgetOld();
    const key = `${scope.includeInactive}|${scope.lastLogin}`;
    const entry = this.scans.get(key) ?? { scan: new UserScan(scope), touched: Date.now() };
    this.scans.set(key, entry);
    try {
      return { scan: entry.scan, finished: await entry.scan.advance(deadline) };
    } finally {
      entry.touched = entry.scan.finishedAt ?? Date.now();
    }
  }

  private forgetOld(): void {
    for (const [key, { touched }] of this.scans) if (Date.now() - touched > KEEP_MS) this.scans.delete(key);
  }
}
