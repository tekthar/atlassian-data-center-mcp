import { asArray, asRecord } from '../../tools/context.js';
import { browsableIssue, issueKeysShown } from '../issue-access.js';
import { callJemh } from './client.js';
import { DEFAULT_MAIL } from './schemas.js';
import { defined, issueKeysOf, mailOf, profileOf, statusOf } from './shape.js';

/*
 * GET /public/status/processing and GET /public/profile/list answer JEMH's administrators only. GET
 * /ui2/auditing/incomingmail/list/{projectKey} and /pages/{projectKey} answer them and the project's administrators,
 * keep to the mail JEMH filed under that project, and answer 423 while JEMH's audit of incoming mail is off. A mail's
 * issues can lie in projects the caller may not browse, so the tools name only those Jira's search finds for them,
 * and count the rest. An issue to filter by is read through Jira first, so one the caller may not browse is refused.
 */
export interface IncomingMailArgs {
  projectKey: string;
  issueKey?: string;
  outcome?: string;
  status?: string;
  profileId?: number;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

const PROJECT_ADMINS = 'it answers only its own administrators and the project\'s administrators, about a project '
  + 'that exists';

export async function getStatus() {
  return statusOf(await callJemh('/public/status/processing', {}, 'JEMH\'s processing status'));
}

export async function listProfiles() {
  const profiles = asArray(await callJemh('/public/profile/list', {}, 'JEMH\'s profile list')).map(profileOf);
  return { total: profiles.length, profiles };
}

/** The one search JEMH's audit takes (`orderBy` names it, `query` holds its value); by id, unfiltered, by default. */
async function searchOf({ issueKey, outcome, status, profileId }: IncomingMailArgs) {
  const asked = [issueKey, outcome, status, profileId].filter((value) => value !== undefined);
  if (asked.length > 1) throw new Error('Filter by one of issueKey, outcome, status or profileId at a time.');
  if (issueKey) return { orderBy: 'ISSUE_KEY', query: (await browsableIssue(issueKey)).key };
  if (outcome) return { orderBy: 'OUTCOME', query: outcome };
  if (status) return { orderBy: 'STATUS', query: status };
  return profileId ? { orderBy: 'PROFILE_ID', query: String(profileId) } : { orderBy: 'ID', query: undefined };
}

async function auditCall<T>(url: string, projectKey: string, query: Record<string, unknown>): Promise<T> {
  try {
    return await callJemh<T>(url, { path: { projectKey }, query }, `The mail audit of ${projectKey}`, PROJECT_ADMINS);
  } catch (error) {
    if (asRecord(error).status !== 423) throw error;
    throw new Error('JEMH keeps no audit of incoming mail: it is turned off in JEMH\'s auditing settings.');
  }
}

/** A project's received mail, newest first, a page at a time, with only the issues Jira shows the caller. */
export async function listIncomingMail(args: IncomingMailArgs) {
  const projectKey = args.projectKey.toUpperCase();
  const page = args.page ?? 1;
  const query = defined({
    ...(await searchOf(args)), fromDate: args.fromDate, toDate: args.toDate, sortBy: 'DESC', selectedPage: page,
    rowsPerPage: args.limit ?? DEFAULT_MAIL,
  });
  const [rows, pages] = await Promise.all([
    auditCall<unknown>('/ui2/auditing/incomingmail/list/{projectKey}', projectKey, query),
    auditCall<unknown>('/ui2/auditing/incomingmail/pages/{projectKey}', projectKey, query).catch(() => undefined),
  ]);
  const mails = asArray(rows);
  const shown = new Set((await issueKeysShown(mails.flatMap(issueKeysOf))).keys());
  return defined({
    projectKey, page, pages: typeof pages === 'number' ? pages : undefined,
    mails: mails.map((mail) => mailOf(mail, shown)),
  });
}
