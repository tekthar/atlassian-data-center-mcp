import type { CancelablePromise } from '../jira-client/core/CancelablePromise.js';
import { asRecord } from '../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from './request.js';

/*
 * SoftwarePlant's apps (BigPicture, BigTemplate, now Appfire's) guard every REST resource with the same JWT filter
 * (JiraServerJwtAuthorizationResourceFilterV2). It reads `Authorization: Bearer` as a SoftwarePlant token and answers
 * 500 to a Jira personal access token. The apps' own pages first call GET <app>/system/auth, which the filter skips
 * and any signed-in Jira user may call, and then send the `authentication` token it answers with as
 * `bp-authorization: Bearer`, beside Jira's own authorization. Each app bundles its own copy of the filter and keeps
 * its own signing secrets, so each app's token is fetched and kept on its own. A token lasts 15 minutes, so it is
 * fetched again shortly before it expires.
 */
const RENEW_BEFORE_MS = 60_000;
const UNKNOWN_LIFETIME_MS = 5 * 60_000;

interface Token {
  value: string;
  expiresAt: number;
}

/** When a JWT says it expires, or a short life when it doesn't say. */
function expiryOf(jwt: string): number {
  try {
    const { exp } = JSON.parse(Buffer.from(jwt.split('.')[1] ?? '', 'base64url').toString('utf8')) as { exp?: unknown };
    if (typeof exp === 'number') return exp * 1000;
  } catch {
    // Not a JWT this can read; fall back to a short life.
  }
  return Date.now() + UNKNOWN_LIFETIME_MS;
}

/** SoftwarePlant's public API wraps its answers, errors included, as { currentVersion, latestVersion, cargo }; the answer is the cargo. */
export function unwrapCargo(answer: unknown): unknown {
  const record = asRecord(answer);
  return 'cargo' in record && 'currentVersion' in record ? record.cargo : answer;
}

/** A refused token answers 401, an unreadable one 500; only reads are safe to repeat after a 500. */
const tokenRefused = (error: unknown, options: AppRequest) => {
  const { status } = asRecord(error);
  return status === 401 || (status === 500 && options.method === 'GET');
};

/**
 * The error with its body unwrapped, SoftwarePlant's 410 for an unknown box told as not found, and a refusal
 * explained when the app has words for it. Refusals are explained only here, after the token retry has seen them.
 */
function explained(error: unknown, subject: string, forbidden?: (status: number) => string): unknown {
  const record = asRecord(error);
  if (record.status === 410) return new Error(`${subject} was not found (410). Check the id and your access.`);
  if (forbidden && (record.status === 401 || record.status === 403)) return new Error(forbidden(record.status));
  if ('body' in record) (error as { body: unknown }).body = unwrapCargo(record.body);
  return error;
}

/** One SoftwarePlant app's REST API, reached with the app's own token. */
export class SoftwarePlantApi {
  private cached: Promise<Token> | undefined;

  constructor(
    readonly appName: string,
    private readonly appPath: string,
    private readonly forbidden?: (status: number) => string,
  ) {}

  /** Starts GET <app>/system/auth, the app's token for the signed-in user; it also tells whether the app is installed. */
  startAuth(): CancelablePromise<unknown> {
    return startAppRequest<unknown>(this.appPath, { method: 'GET', url: '/system/auth' });
  }

  /** Forgets the app's token, so the next call fetches a new one. */
  forgetToken(): void {
    this.cached = undefined;
  }

  /**
   * Calls the app under `basePath` with its token, and answers with what it wraps. A 404, or a 410 for a box, says
   * what wasn't found, in the words of `notFound` when given. If the app refuses the token, a new one is fetched and
   * the call made once more.
   */
  async call<T>(basePath: string, options: AppRequest, subject: string, notFound?: string): Promise<T> {
    const messages = {
      notFound: notFound ?? `${subject} was not found (404). Check the id or key and your access, and that ${this.appName} is installed on this instance.`,
    };
    try {
      try {
        return unwrapCargo(await callApp<unknown>(basePath, await this.withToken(options, false), messages)) as T;
      } catch (error) {
        if (!tokenRefused(error, options)) throw error;
        return unwrapCargo(await callApp<unknown>(basePath, await this.withToken(options, true), messages)) as T;
      }
    } catch (error) {
      throw explained(error, subject, this.forbidden);
    }
  }

  private async withToken(options: AppRequest, renew: boolean): Promise<AppRequest> {
    return { ...options, headers: { ...options.headers, 'bp-authorization': `Bearer ${await this.token(renew)}` } };
  }

  /** The cached token while it has more than a minute left; calls made at once share one fetch. */
  private async token(renew: boolean): Promise<string> {
    const pending = this.cached;
    const current = renew || !pending ? undefined : await pending.catch(() => undefined);
    if (current && current.expiresAt - RENEW_BEFORE_MS > Date.now()) return current.value;
    if (this.cached === pending) this.cached = this.fetchToken();
    return (await (this.cached as Promise<Token>)).value;
  }

  private async fetchToken(): Promise<Token> {
    const { authentication } = asRecord(await this.startAuth());
    if (typeof authentication !== 'string' || !authentication) {
      throw new Error(`${this.appName} answered GET /system/auth without a token, so its API can't be called.`);
    }
    return { value: authentication, expiresAt: expiryOf(authentication) };
  }
}

/**
 * BigPicture's public API (/public/ppm/...) as one SoftwarePlant app serves it. BigPicture serves it, and so does
 * BigGantt, BigPicture's Gantt module sold on its own, from the same code under its own base path.
 */
export interface PpmClient {
  appName: string;
  /** Calls a route under <app>/public. `notFound` replaces the usual words for a 404. */
  call<T = unknown>(options: AppRequest, subject: string, notFound?: string): Promise<T>;
  /** Calls a route under <app> outside the public API, such as /extplatform. */
  callApp<T = unknown>(options: AppRequest, subject: string): Promise<T>;
}

export function ppmClient(api: SoftwarePlantApi, appPath: string): PpmClient {
  return {
    appName: api.appName,
    call: <T>(options: AppRequest, subject: string, notFound?: string) => api.call<T>(`${appPath}/public`, options, subject, notFound),
    callApp: <T>(options: AppRequest, subject: string) => api.call<T>(appPath, options, subject),
  };
}
