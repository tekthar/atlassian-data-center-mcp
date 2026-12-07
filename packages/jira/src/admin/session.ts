import { CookieClient, type AdminResponse, type FetchLike, type RequestOptions } from './cookie-client.js';
import { openApprovalPage, type ApprovalPage, type ApprovalResult } from './approval-page.js';
import { ADMIN_PROBE_PATH, closeAdminSession, openAdminSession } from './sign-in.js';
import { isLoginRedirect, isWebSudoPage } from './html.js';

/*
 * One administrator session at a time, approved by a person with their password and ended by a hard time limit.
 *
 *   none ──request──▶ waiting ──password──▶ active ──limit, drop or lapse──▶ ended
 *
 * Jira's "Administrator Access" lapses after Jira's own idle time (10 minutes by default) and Jira doesn't say how
 * long it is. So the session keeps itself alive with a small admin page every few minutes until its own limit,
 * checks Jira on request, and treats Jira's password page or a sign-in redirect on any call as the end.
 */

export interface AdminSettings {
  /** Longest session a tool may ask for, and the default (JIRA_ADMIN_ACCESS_MINUTES). */
  maxMinutes: number;
  /** How long the approval link waits for the person. */
  approvalWaitMinutes: number;
  /** How often the session touches Jira to keep "Administrator Access" from lapsing; 0 lets Jira end it when idle. */
  keepAliveMinutes: number;
  /** Open the approval page in the person's default browser when a session is asked for (JIRA_ADMIN_ACCESS_OPEN_BROWSER). */
  openBrowser: boolean;
  /** Let workflow rules carry scripts: script rule types, script settings, scripts in imported XML (JIRA_ADMIN_ALLOW_SCRIPTED_RULES). */
  allowScriptedRules: boolean;
}

export type AdminState = 'none' | 'waiting' | 'active' | 'ended';

export interface AdminStatus {
  state: AdminState;
  account?: string;
  purpose?: string;
  minutes?: number;
  approvalUrl?: string;
  code?: string;
  /** True when the server opened the approval page in the person's browser. */
  openedInBrowser?: boolean;
  approveBy?: string;
  activeSince?: string;
  activeUntil?: string;
  minutesLeft?: number;
  jiraAdminPagesOpen?: boolean;
  endedAt?: string;
  endReason?: string;
}

export interface AdminSessionDeps {
  siteBase: () => string;
  account: () => Promise<string>;
  settings: AdminSettings;
  fetchImpl?: FetchLike;
  now?: () => number;
  /** Opens a URL in the person's browser; returns whether it could. */
  openBrowser?: (url: string) => boolean;
}

/** Only the workflow admin pages are reachable through the session; never the script console, users, apps or licences. */
export const ADMIN_PATH_ALLOWLIST = [/^\/secure\/admin\/workflows\/[A-Za-z]+(!\w+)?\.jspa(\?|$)/];

const MAX_PASSWORD_ATTEMPTS = 2;

export class AdminAccessError extends Error {}

const iso = (ms?: number) => (ms === undefined ? undefined : new Date(ms).toISOString());

export class AdminSession {
  private state: AdminState = 'none';
  private client?: CookieClient;
  private page?: ApprovalPage;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private changed: (() => void)[] = [];
  private attempts = 0;
  private info: { account?: string; purpose?: string; minutes?: number; opened?: boolean; approveBy?: number; since?: number; until?: number; endedAt?: number; endReason?: string } = {};

  constructor(private readonly deps: AdminSessionDeps) {}

  private now(): number {
    return (this.deps.now ?? Date.now)();
  }

  /** Opens an approval link, or returns the current session when one is waiting or active. */
  async request(purpose: string, minutes?: number): Promise<AdminStatus> {
    if (this.state === 'waiting' || this.state === 'active') return this.status();
    const length = Math.min(Math.max(Math.round(minutes ?? this.deps.settings.maxMinutes), 1), this.deps.settings.maxMinutes);
    const account = await this.deps.account();
    this.reset();
    this.info = { account, purpose, minutes: length, approveBy: this.now() + this.deps.settings.approvalWaitMinutes * 60_000 };
    this.page = await openApprovalPage(
      { jiraUrl: this.deps.siteBase(), account, purpose, minutes: length },
      (password) => this.approve(password),
    );
    this.setState('waiting');
    this.after(this.deps.settings.approvalWaitMinutes * 60_000, () => {
      if (this.state === 'waiting') void this.end(`No approval within ${this.deps.settings.approvalWaitMinutes} minutes.`);
    });
    if (this.deps.settings.openBrowser && this.deps.openBrowser) this.info.opened = this.deps.openBrowser(this.page.url);
    return this.status();
  }

  /**
   * For an admin tool: returns at once when a session is active; otherwise asks for one (unless one is already
   * waiting) and waits up to `waitMs` for the person to approve it.
   */
  async ready(purpose: string, waitMs: number): Promise<AdminStatus> {
    if (this.state === 'active' && this.info.until !== undefined && this.now() >= this.info.until) await this.end('The time limit was reached.');
    if (this.state === 'active') return this.snapshot();
    if (this.state !== 'waiting') await this.request(purpose);
    if (this.state === 'waiting') await this.waitForChange(waitMs);
    return this.snapshot();
  }

  /** The session's state. With `checkJira`, asks Jira whether its admin pages still open for this session. */
  async status(options: { checkJira?: boolean; waitSeconds?: number } = {}): Promise<AdminStatus> {
    if (options.waitSeconds && this.state === 'waiting') await this.waitForChange(Math.min(options.waitSeconds, 50) * 1000);
    let open: boolean | undefined;
    if (options.checkJira && this.state === 'active') {
      open = await this.adminPagesOpen();
      if (!open) await this.end('Jira ended "Administrator Access" for this session: it lapsed or was dropped in Jira.');
    }
    return this.snapshot(open);
  }

  /** Drops "Administrator Access", signs the session out and closes the approval link. */
  async end(reason: string): Promise<AdminStatus> {
    if (this.state === 'ended' || this.state === 'none') return this.snapshot();
    this.clearTimers();
    this.page?.close();
    this.page = undefined;
    const client = this.client;
    this.client = undefined;
    this.info.endedAt = this.now();
    this.info.endReason = reason;
    this.setState('ended');
    if (client) await closeAdminSession(client);
    return this.snapshot();
  }

  /** Jira's anti-forgery token for this session, which admin links that change something carry. */
  xsrfToken(): string | undefined {
    return this.client?.cookie('atlassian.xsrf.token');
  }

  /** A request to an allowed admin page with the session. Throws when there's no active session or Jira ended it. */
  async call(method: string, path: string, options: RequestOptions = {}): Promise<AdminResponse> {
    if (!ADMIN_PATH_ALLOWLIST.some((allowed) => allowed.test(path))) throw new AdminAccessError(`Not an allowed admin page: ${path.split('?')[0]}`);
    const client = this.activeClient();
    const response = await client.request(method, path, options);
    if (isWebSudoPage(response.text, response.location) || isLoginRedirect(response.location)) {
      await this.end('Jira ended "Administrator Access" for this session: it lapsed or was dropped in Jira.');
      throw new AdminAccessError('Jira ended the administrator session. Ask for it again with jira_requestAdminAccess.');
    }
    return response;
  }

  private activeClient(): CookieClient {
    if (this.state === 'active' && this.info.until !== undefined && this.now() >= this.info.until) void this.end('The time limit was reached.');
    if (this.state !== 'active' || !this.client) {
      const hint = this.state === 'waiting' ? `The person hasn't approved yet: give them ${this.page?.url ?? 'the approval link'} and the code.` : 'Ask for one with jira_requestAdminAccess.';
      throw new AdminAccessError(`No active administrator session. ${hint}`);
    }
    return this.client;
  }

  private async approve(password: string): Promise<ApprovalResult> {
    if (this.state !== 'waiting') return { ok: false, message: 'This approval link is no longer waiting.' };
    this.attempts += 1;
    const client = new CookieClient(this.deps.siteBase(), this.deps.fetchImpl);
    const outcome = await openAdminSession(client, this.info.account ?? '', password);
    if (outcome.ok) {
      this.activate(client);
      return { ok: true, message: `Administrator access is open until ${new Date(this.info.until ?? 0).toLocaleTimeString()} at the latest. The agent can carry on.` };
    }
    await closeAdminSession(client);
    if (outcome.reason === 'password' && this.attempts < MAX_PASSWORD_ATTEMPTS) return { ok: false, retry: true, message: `${outcome.message} One more try, or close this page.` };
    await this.end(outcome.message);
    return { ok: false, message: outcome.message };
  }

  private activate(client: CookieClient): void {
    this.client = client;
    this.page?.close();
    this.clearTimers();
    this.info.since = this.now();
    this.info.until = this.info.since + (this.info.minutes ?? 1) * 60_000;
    this.setState('active');
    this.after(this.info.until - this.info.since, () => void this.end('The time limit was reached.'));
    const every = this.deps.settings.keepAliveMinutes * 60_000;
    if (every > 0) this.keepAlive(every);
  }

  private keepAlive(every: number): void {
    this.after(every, async () => {
      if (this.state !== 'active') return;
      if (await this.adminPagesOpen()) this.keepAlive(every);
      else await this.end('Jira ended "Administrator Access" for this session: it lapsed or was dropped in Jira.');
    });
  }

  private async adminPagesOpen(): Promise<boolean> {
    if (!this.client) return false;
    try {
      const probe = await this.client.request('GET', ADMIN_PROBE_PATH);
      return probe.status === 200 && !isWebSudoPage(probe.text, probe.location);
    } catch {
      return false;
    }
  }

  private snapshot(jiraAdminPagesOpen?: boolean): AdminStatus {
    const { account, purpose, minutes, opened, approveBy, since, until, endedAt, endReason } = this.info;
    const waiting = this.state === 'waiting';
    const active = this.state === 'active';
    return {
      state: this.state, account, purpose, minutes,
      approvalUrl: waiting ? this.page?.url : undefined, code: waiting ? this.page?.code : undefined,
      openedInBrowser: waiting && opened ? true : undefined, approveBy: waiting ? iso(approveBy) : undefined,
      activeSince: iso(since), activeUntil: active ? iso(until) : undefined,
      minutesLeft: active && until !== undefined ? Math.max(0, Math.round((until - this.now()) / 6000) / 10) : undefined,
      jiraAdminPagesOpen, endedAt: iso(endedAt), endReason,
    };
  }

  private reset(): void {
    this.clearTimers();
    this.attempts = 0;
    this.client = undefined;
    this.info = {};
  }

  private setState(state: AdminState): void {
    this.state = state;
    const waiting = this.changed;
    this.changed = [];
    waiting.forEach((resolve) => resolve());
  }

  private waitForChange(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, ms);
      timer.unref?.();
      this.changed.push(() => { clearTimeout(timer); resolve(); });
    });
  }

  private after(ms: number, run: () => unknown): void {
    const timer = setTimeout(() => void run(), ms);
    timer.unref?.();
    this.timers.push(timer);
  }

  private clearTimers(): void {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }
}

const bounded = (raw: string | undefined, fallback: number, min: number, max: number): number => {
  const parsed = Number.parseFloat(raw?.trim() ?? '');
  return Number.isFinite(parsed) ? Math.min(Math.max(parsed, min), max) : fallback;
};

const flag = (raw: string | undefined, fallback: boolean): boolean => {
  const value = raw?.trim().toLowerCase() ?? '';
  if (['1', 'true', 'on', 'yes'].includes(value)) return true;
  return ['0', 'false', 'off', 'no'].includes(value) ? false : fallback;
};

/**
 * JIRA_ADMIN_ACCESS_MINUTES (1 to 480, default 10), JIRA_ADMIN_ACCESS_KEEPALIVE_MINUTES (0 to 30, default 4),
 * JIRA_ADMIN_ACCESS_OPEN_BROWSER (default on) and JIRA_ADMIN_ALLOW_SCRIPTED_RULES (default off).
 */
export function readAdminSettings(env: Record<string, string | undefined> = process.env): AdminSettings {
  return {
    maxMinutes: Math.round(bounded(env.JIRA_ADMIN_ACCESS_MINUTES, 10, 1, 480)),
    approvalWaitMinutes: 10,
    keepAliveMinutes: bounded(env.JIRA_ADMIN_ACCESS_KEEPALIVE_MINUTES, 4, 0, 30),
    openBrowser: flag(env.JIRA_ADMIN_ACCESS_OPEN_BROWSER, true),
    allowScriptedRules: flag(env.JIRA_ADMIN_ALLOW_SCRIPTED_RULES, false),
  };
}
