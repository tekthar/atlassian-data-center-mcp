import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerExporterReadTools } from '../../apps/exporter/read-tools.js';

/*
 * Shared by the Exporter tests, which mock request.js themselves. Routes are answered by `METHOD url`; an Error answer
 * is thrown and a function is called with the request. Jira shows the people JIRAUSER10100 (Ana Lima) and bkoch (Ben
 * Koch) to the caller, not JIRAUSER10900; a lookup by username finds nobody, so the tools must look people up by key.
 */
export interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;
export const BASE = '/exporter/1.0';
export const PROBE = `GET ${BASE}/license/isLicense`;
export const LIST = `GET ${BASE}/schedule`;
export const LOG = `GET ${BASE}/schedule/log/7`;
export const USER = 'GET /api/2/user';
export const PRIVATE_DATA = /@|JIRAUSER|alima|bkoch|useravatar|exporter-7-|SECRET-TRACE/;

export const apiError = (status: number, body?: unknown) =>
  Object.assign(new Error(String(status)), { status, statusText: 'Error', body });

const USERS: Record<string, string> = { JIRAUSER10100: 'Ana Lima', bkoch: 'Ben Koch' };

const user = (options: RequestOptions) => {
  const name = USERS[String(options.query?.key)];
  if (!name || options.query?.username !== undefined) throw apiError(404);
  return { key: options.query?.key, name: 'alima', displayName: name, emailAddress: 'ana.lima@example.com' };
};

export function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const all: Record<string, unknown> = { [USER]: user, ...routes };
    const route = all[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

export const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerExporterReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

const person = (key: string, name: string) => ({
  key, username: key, name: key, email: `${key}@example.com`, displayName: name,
  avatarUrl: `https://jira.example.com/secure/useravatar?ownerId=${key}`,
});

/** Scheduled exports as the app's list gives them, with the owner's mail address and avatar the app adds. */
export const SCHEDULES = [
  {
    id: 7, name: 'Weekly bugs for ana.lima@example.com', userKey: 'JIRAUSER10100', cron: '0 0 0 * * 2,6',
    frequency: '{"type":"weekdays","values":[2,6]}', active: true, created: 1798761600000, timeZone: 'Europe/Madrid',
    lastRun: 1799366400000, sendTo: 'bkoch, JIRAUSER10900',
    export: {
      jql: 'project = WEB AND reporter = "ana.lima@example.com"', filterId: null, columnType: 'user',
      format: '{"type":"csv","option":";"}', content: '{"data":["COMMENTS","transitions"],"option":{}}',
      userName: 'alima', all: true, unselected: [], sendTo: 'bkoch, JIRAUSER10900',
    },
    history: null, accountName: 'Ana Lima', accountEMail: 'ana.lima@example.com',
    accountAvatarUrl: 'https://jira.example.com/secure/useravatar?ownerId=alima',
    usersSendTo: [person('bkoch', 'Ben Koch'), person('JIRAUSER10900', 'Cara Fox')], waiting: false, running: false,
  },
  {
    id: 9, name: 'Monthly report', userKey: 'JIRAUSER10900', frequency: '{"type":"monthdays","values":[1,15,40]}',
    active: false, created: 1798761600000, timeZone: 'UTC', lastRun: null, sendTo: '',
    export: {
      jql: 'filter = 10400', filterId: '10400', columnType: 'filter',
      format: '{"type":"pdf","option":{"size":"A4","orientation":"landscape"}}', content: '{"data":[]}', sendTo: '',
    },
    accountName: 'Cara Fox', accountEMail: 'cfox@example.com', usersSendTo: [person('JIRAUSER10900', 'Cara Fox')],
  },
  {
    id: 11, name: '  ', userKey: 'bkoch', frequency: 'every day', active: true, timeZone: 'Mars/<b>Base</b>',
    sendTo: 'JIRAUSER10100',
    export: { jql: '', columnType: 'mine', format: '{"type":"docx"}', content: 'none' },
  },
];

/** A schedule's log as the app gives it: its last runs, each with the schedule it belongs to, and a last sent date. */
export const RUN_LOG = {
  lastLogs: [
    {
      id: 31, timeZone: 'Europe/Madrid', runNow: false, queued: 1799366400000, start: 1799366401000,
      end: 1799366430000, exported: true, notified: true, fileName: 'exporter-7-a1b2c3.csv', details: null,
      schedule: { id: 7, userKey: 'JIRAUSER10100', sendTo: 'bkoch', export: { userName: 'alima' } },
    },
    {
      id: 30, timeZone: 'Europe/Madrid', runNow: true, queued: 1799280000000, start: 1799280001000,
      end: 1799280020000, exported: true, notified: false, fileName: 'exporter-7-d4e5f6.csv',
      details: 'SMTP_MISSING_ERROR',
    },
    {
      id: 29, timeZone: 'Europe/Madrid', runNow: false, queued: 1799193600000, start: null, end: null,
      exported: false, notified: false, details: 'SOMETHING_NEW: SECRET-TRACE',
    },
  ],
  lastSent: 1798761600000,
};
