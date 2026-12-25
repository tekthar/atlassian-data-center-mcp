import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerPowerScriptsReadTools } from '../../apps/powerscripts/read-tools.js';

/*
 * Shared by the Power Scripts tests, which mock request.js themselves. Routes are answered by `METHOD url`, with the
 * URL as the tools write it, before its {placeholders} are filled; an Error answer is thrown and a function is called
 * with the request. The answers follow the beans of version 8.2.1.
 */
export interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;

const BASE = '/keplerrominfo/jjupin/latest';
export const PROBE = `GET ${BASE}/wfoperations/movelast`;
export const LISTENERS = `GET ${BASE}/listener/listeners`;
export const JOBS = `GET ${BASE}/scheduler/jobs`;
export const DEFINITION = `GET ${BASE}/scheduler/definition/{id}`;
export const PANELS = `GET ${BASE}/silpanel/config`;
export const ANONYMOUS = `GET ${BASE}/silpanel/config/anonymous`;
export const LIVE_FIELDS = `GET ${BASE}/lfc/config`;
export const STARTUP = `GET ${BASE}/startstop`;
export const REPORT = `GET ${BASE}/wfviewer/report`;
export const ISSUE_TYPES = 'GET /api/2/issuetype';
export const PROJECT = 'GET /api/2/project/{projectIdOrKey}';

export function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

export const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
export const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

export const HOME = '/var/atlassian/application-data/jira/silprograms';

// The app gives a person's username and avatar, and sometimes an email; the tools keep the display name only.
const USER = {
  username: 'jsmith', displayName: 'Jane Smith', email: 'jane.smith@example.com',
  avatarUrl: 'https://jira.example.com/secure/useravatar?ownerId=jsmith',
};

export const LISTENER_LIST = [
  {
    id: 3, user: USER, path: `${HOME}/listeners/onCreate.sil`, events: [{ id: 1, name: 'Issue Created' }],
    enabled: true, detached: false, filterProjects: ['PROJ'], filterIssueTypes: ['10001', '10900'],
    filterEventClass: null,
  },
  {
    id: 5, user: null, path: 'listeners/escalate.sil',
    events: [{ id: 2, name: 'Issue Updated' }, { id: 6, name: 'Issue Commented' }, { id: 10100 }],
    enabled: false, detached: true, filterProjects: [], filterIssueTypes: [], filterEventClass: '',
  },
];

export const TYPES = [{ id: '10001', name: 'Bug' }, { id: '10002', name: 'Task' }];

export const JOB_LIST = [
  {
    id: 7, schedule: 'Daily at 2:00 am', nextRun: '2026-12-26 02:00:00', user: USER,
    path: `${HOME}/jobs/nightly.sil`, args: ['token=s3cr3t', 'PROJ'],
  },
  { id: 8, schedule: 'Every 15 minutes', nextRun: '', user: null, path: `${HOME}/jobs/sync.sil`, args: [] },
];

export const JOB_DEFINITION = [{
  id: 7, stype: 'CRON', schedule: '0 0 2 * * ?', repeatable: true, silFile: `${HOME}/jobs/nightly.sil`,
  arguments: 'token=s3cr3t PROJ', user: USER,
}];

export const PANEL_LIST = [
  {
    id: 1, name: 'Customer health', project: 'PROJ', issueTypes: ['10001'], issueTypesNames: ['Bug'],
    templatePath: `${HOME}/panels/health.sil`, displayType: 'Right',
  },
  {
    id: 2, name: 'Runbook', project: 'OPS', issueTypes: ['10002'], issueTypesNames: [],
    templatePath: 'panels/runbook.sil', displayType: 'Left',
  },
];

export const LIVE_FIELD_LIST = [
  {
    id: 1, name: 'Hide budget', description: 'Hides the budget outside finance', silScriptPath: `${HOME}/lf/budget.sil`,
    global: false, projects: ['PROJ'], projectCategories: [10000], categoriesNames: ['Finance'],
    applicationEnvironments: ['Jira Core', 'Service Desk Customer Portal'],
  },
  {
    id: 2, name: 'Due date rules', description: '', silScriptPath: 'lf/due.sil', global: true, projects: [],
    projectCategories: [], applicationEnvironments: [], categoriesNames: [],
  },
  {
    id: 3, name: 'Ops only', silScriptPath: 'lf/ops.sil', global: false, projects: ['OPS'], projectCategories: [10001],
    applicationEnvironments: ['Jira Core'],
  },
];

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerPowerScriptsReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}
