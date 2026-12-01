import type { AppRequest } from '../request.js';
import { SoftwarePlantApi } from '../softwareplant.js';

/*
 * BigTemplate (Appfire, formerly SoftwarePlant) serves /rest/softwareplant-bigtemplate/1.0. Its templates are the
 * Word, Excel, MS Project and CSV files BigPicture fills when it exports a view (Gantt, Board, Risks, Overview...)
 * or an issue to a document, kept per scope: global, a Jira project, or a BigPicture program box. Paths, beans and
 * permissions were read from BigTemplate 8.70.11.6's Jakarta REST resources under /app/bigtemplate; none is in a
 * public package. Like BigPicture, BigTemplate's JWT filter guards every route, so each call carries
 * BigTemplate's own token from its GET /system/auth (see SoftwarePlantApi).
 */
const APP_PATH = '/softwareplant-bigtemplate/1.0';
const TEMPLATES_PATH = `${APP_PATH}/app/bigtemplate`;

const bigTemplate = new SoftwarePlantApi('BigTemplate', APP_PATH, (status) =>
  `BigTemplate refused this (${status}). Global templates need a Jira administrator, and a project's templates need access to the project in BigTemplate.`);

/** Starts GET /system/auth, BigTemplate's token for the signed-in user; it also tells whether BigTemplate is installed. */
export const startBigTemplateAuth = () => bigTemplate.startAuth();

/** Forgets BigTemplate's token, so the next call fetches a new one. */
export const forgetBigTemplateToken = (): void => bigTemplate.forgetToken();

/** Calls a route under /rest/softwareplant-bigtemplate/1.0/app/bigtemplate with BigTemplate's token. */
export const callBigTemplate = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  bigTemplate.call<T>(TEMPLATES_PATH, options, subject);
