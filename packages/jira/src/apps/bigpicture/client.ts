import type { AppRequest } from '../request.js';
import { ppmClient, SoftwarePlantApi } from '../softwareplant.js';

/*
 * BigPicture (Appfire, formerly SoftwarePlant) serves its public REST API at
 * /rest/softwareplant-bigpicture/1.0/public. Its "boxes" are the portfolios, programs, projects and
 * iterations it plans; its tasks are Jira issues, named by key. Paths were read from the BigPicture
 * 8.70.11.6 app's own Jakarta REST resources: only the `publicapi` packages, which Appfire documents.
 * BigPicture's JWT filter guards the public API too, so every call carries BigPicture's own token from
 * GET /system/auth (see SoftwarePlantApi).
 */
const APP_PATH = '/softwareplant-bigpicture/1.0';
const PUBLIC_PATH = `${APP_PATH}/public`;

const bigPicture = new SoftwarePlantApi('BigPicture', APP_PATH);

/** BigPicture's public API, for the operations BigPicture shares with BigGantt. */
export const BIGPICTURE_PPM = ppmClient(bigPicture, APP_PATH);

/** Starts GET /system/auth, BigPicture's token for the signed-in user; it also tells whether BigPicture is installed. */
export const startBigPictureAuth = () => bigPicture.startAuth();

/** Forgets BigPicture's token, so the next call fetches a new one. */
export const forgetBigPictureToken = (): void => bigPicture.forgetToken();

/**
 * Calls BigPicture's public API with its token, and answers with what BigPicture wraps. A 404, or BigPicture's
 * 410 for a box, says what wasn't found, in the words of `notFound` when given. If BigPicture refuses the token, a
 * new one is fetched and the call made once more.
 */
export const callBigPicture = <T = unknown>(options: AppRequest, subject: string, notFound?: string): Promise<T> =>
  bigPicture.call<T>(PUBLIC_PATH, options, subject, notFound);

/**
 * What a 404 means on the routes for global teams, team members, and holiday and workload plans. BigPicture added them
 * in 8.70.1.3 and 8.70.11.3, as its release notes say, so an older version answers 404 whatever is asked for.
 */
export const notFoundOrTooOld = (subject: string) =>
  `${subject} was not found (404). This needs BigPicture 8.70.1.3 or later on Jira 10, or 8.70.11.3 or later on Jira 11: `
  + 'older versions don\'t have it. If yours is recent enough, check the id, if you gave one, and your access.';

/** The same for a route outside the public API, under /rest/softwareplant-bigpicture/1.0. */
export const callBigPictureApp = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  bigPicture.call<T>(APP_PATH, options, subject);
