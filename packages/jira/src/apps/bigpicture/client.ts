import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * BigPicture (Appfire, formerly SoftwarePlant) serves its public REST API at
 * /rest/softwareplant-bigpicture/1.0/public. Its "boxes" are the portfolios, programs, projects and
 * iterations it plans; its tasks are Jira issues, named by key. Paths were read from the BigPicture
 * 8.70.11.6 app's own Jakarta REST resources: only the `publicapi` packages, which Appfire documents.
 *
 * BigPicture guards every REST resource, the public API included, with its own JWT filter, which reads
 * `Authorization: Bearer` as a BigPicture token and answers 500 to a Jira personal access token. BigPicture's
 * pages first call GET /system/auth, which the filter skips and any signed-in Jira user may call, and then send
 * the `authentication` token it answers with as `bp-authorization: Bearer`, beside Jira's own authorization.
 * The server does the same. That token lasts 15 minutes, so it is fetched again shortly before it expires.
 */
const APP_PATH = '/softwareplant-bigpicture/1.0';
const PUBLIC_PATH = `${APP_PATH}/public`;
const RENEW_BEFORE_MS = 60_000;
const UNKNOWN_LIFETIME_MS = 5 * 60_000;

/** Starts GET /system/auth, BigPicture's token for the signed-in user; it also tells whether BigPicture is installed. */
export const startBigPictureAuth = () => startAppRequest<unknown>(APP_PATH, { method: 'GET', url: '/system/auth' });

interface Token {
  value: string;
  expiresAt: number;
}

let cached: Promise<Token> | undefined;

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

async function fetchToken(): Promise<Token> {
  const { authentication } = asRecord(await startBigPictureAuth());
  if (typeof authentication !== 'string' || !authentication) {
    throw new Error('BigPicture answered GET /system/auth without a token, so its API can\'t be called.');
  }
  return { value: authentication, expiresAt: expiryOf(authentication) };
}

async function bigPictureToken(renew: boolean): Promise<string> {
  const current = renew ? undefined : await cached?.catch(() => undefined);
  if (current && current.expiresAt - RENEW_BEFORE_MS > Date.now()) return current.value;
  cached = fetchToken();
  return (await cached).value;
}

/** Forgets BigPicture's token, so the next call fetches a new one. */
export function forgetBigPictureToken(): void {
  cached = undefined;
}

const withToken = async (options: AppRequest, renew: boolean): Promise<AppRequest> => ({
  ...options,
  headers: { ...options.headers, 'bp-authorization': `Bearer ${await bigPictureToken(renew)}` },
});

/** A refused token answers 401, an unreadable one 500; only reads are safe to repeat after a 500. */
const tokenRefused = (error: unknown, options: AppRequest) => {
  const { status } = asRecord(error);
  return status === 401 || (status === 500 && options.method === 'GET');
};

/** BigPicture 8.70 wraps its answers, errors included, as { currentVersion, latestVersion, cargo }; the answer is the cargo. */
function unwrap(answer: unknown): unknown {
  const record = asRecord(answer);
  return 'cargo' in record && 'currentVersion' in record ? record.cargo : answer;
}

/** The error with its body unwrapped, and BigPicture's 410 for an unknown box told as not found. */
function explained(error: unknown, subject: string): unknown {
  const record = asRecord(error);
  if (record.status === 410) return new Error(`${subject} was not found (410). Check the id and your access.`);
  if ('body' in record) (error as { body: unknown }).body = unwrap(record.body);
  return error;
}

async function call<T>(basePath: string, options: AppRequest, subject: string): Promise<T> {
  const messages = {
    notFound: `${subject} was not found (404). Check the id or key and your access, and that BigPicture is installed on this instance.`,
  };
  try {
    try {
      return unwrap(await callApp<unknown>(basePath, await withToken(options, false), messages)) as T;
    } catch (error) {
      if (!tokenRefused(error, options)) throw error;
      return unwrap(await callApp<unknown>(basePath, await withToken(options, true), messages)) as T;
    }
  } catch (error) {
    throw explained(error, subject);
  }
}

/**
 * Calls BigPicture's public API with its token, and answers with what BigPicture wraps. A 404, or BigPicture's
 * 410 for a box, says what wasn't found. If BigPicture refuses the token, a new one is fetched and the call made
 * once more.
 */
export const callBigPicture = <T = unknown>(options: AppRequest, subject: string): Promise<T> => call<T>(PUBLIC_PATH, options, subject);

/** The same for a route outside the public API, under /rest/softwareplant-bigpicture/1.0. */
export const callBigPictureApp = <T = unknown>(options: AppRequest, subject: string): Promise<T> => call<T>(APP_PATH, options, subject);
