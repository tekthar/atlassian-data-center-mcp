/*
 * The administrator session's own HTTP client. Admin pages need a signed-in Jira session, which lives in cookies;
 * the token-based client never keeps any. Redirects are read, not followed: where an admin page sends the browser
 * says whether a change was saved, refused, or needs the password again.
 */
import { sharedSetting } from '@mcp-dc/common';

export interface AdminResponse {
  status: number;
  contentType: string;
  location: string;
  text: string;
}

export interface RequestOptions {
  form?: Record<string, string>;
  json?: unknown;
  headers?: Record<string, string>;
}

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

const DEFAULT_TIMEOUT_MS = 30_000;

export function requestTimeoutMs(env: Record<string, string | undefined> = process.env): number {
  const parsed = Number.parseInt(sharedSetting('REQUEST_TIMEOUT_MS', env)?.trim() ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TIMEOUT_MS;
}

export class CookieClient {
  private readonly jar = new Map<string, string>();

  constructor(
    private readonly siteBase: string,
    private readonly fetchImpl: FetchLike = fetch,
    private readonly timeoutMs: number = requestTimeoutMs(),
  ) {}

  cookie(name: string): string | undefined {
    return this.jar.get(name);
  }

  clear(): void {
    this.jar.clear();
  }

  async request(method: string, path: string, options: RequestOptions = {}): Promise<AdminResponse> {
    const headers: Record<string, string> = { 'X-Atlassian-Token': 'no-check', Accept: 'text/html, application/json, */*', ...options.headers };
    if (this.jar.size) headers.Cookie = [...this.jar].map(([key, value]) => `${key}=${value}`).join('; ');
    let body: string | undefined;
    if (options.form) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      body = new URLSearchParams(options.form).toString();
    } else if (options.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.json);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchImpl(this.siteBase + path, { method, headers, body, redirect: 'manual', signal: controller.signal });
      this.keep(response);
      return {
        status: response.status,
        contentType: (response.headers.get('content-type') ?? '').split(';')[0].trim(),
        location: (response.headers.get('location') ?? '').replace(this.siteBase, ''),
        text: await response.text(),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  private keep(response: Response): void {
    const cookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : [];
    for (const cookie of cookies) {
      const pair = cookie.split(';')[0];
      const split = pair.indexOf('=');
      if (split <= 0) continue;
      const value = pair.slice(split + 1);
      if (value === '' || /max-age=0|expires=thu, 01 jan 1970/i.test(cookie)) this.jar.delete(pair.slice(0, split));
      else this.jar.set(pair.slice(0, split), value);
    }
  }
}
