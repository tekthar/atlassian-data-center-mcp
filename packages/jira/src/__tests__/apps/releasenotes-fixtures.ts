import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerReleaseNotesReadTools } from '../../apps/releasenotes/read-tools.js';

/*
 * Shared by the Automated Release Notes tests, which mock request.js themselves. Routes are answered by `METHOD url`,
 * with URLs before their {placeholders} are filled; an Error answer is thrown and a function is called with the
 * request. Jira lets the caller browse WEB (10000) and not SEC; it shows them Jane Doe (JIRAUSER10) and Ravi Patel
 * (JIRAUSER11), and nobody behind JIRAUSER99; its search finds WEB-1 for them and never SEC-4. Addresses, endpoints,
 * tokens, webhook URLs and channel ids appear only in the app's answers, never in the tools'.
 */
export interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;
export const BASE = '/arn/1.0';
export const PROBE = `GET ${BASE}/calendar/formatDate`;
export const RULES = `GET ${BASE}/rule/list`;
export const RULE = `GET ${BASE}/rule/{ruleId}`;
export const TEMPLATES = `GET ${BASE}/template/list`;
export const TEMPLATE = `GET ${BASE}/template/{templateId}`;
export const LOGS = `GET ${BASE}/log/list`;
export const PERMISSIONS = 'GET /api/2/mypermissions';
export const SEARCH = 'POST /api/2/search';
export const PRIVATE_DATA = new RegExp(['@', 'example\\.com', 'JIRAUSER', 'hooks\\.', 'webhook/', 's3cret', 'Bearer',
  'C0123', 'releases@', 'X-Api'].join('|'));

export const apiError = (status: number, body?: unknown) =>
  Object.assign(new Error(String(status)), { status, body });

const PEOPLE: Record<string, string> = { JIRAUSER10: 'Jane Doe', JIRAUSER11: 'Ravi Patel' };
const permissions = (options: RequestOptions) => {
  const key = String(options.query?.projectKey);
  if (!['WEB', 'SEC'].includes(key)) throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: key === 'WEB' } } };
};
const project = (options: RequestOptions) => {
  if (options.path?.projectIdOrKey !== 'WEB') throw apiError(404);
  return { id: '10000', key: 'WEB', name: 'Website' };
};
const user = (options: RequestOptions) => {
  const key = String(options.query?.key ?? '');
  if (!PEOPLE[key]) throw apiError(404);
  return { key, name: key.toLowerCase(), displayName: PEOPLE[key], emailAddress: `${key}@example.com` };
};
const search = (options: RequestOptions) => {
  const wanted = String(options.body?.jql).match(/[A-Z]+-\d+/g) ?? [];
  const issues = wanted.filter((key) => key === 'WEB-1')
    .map((key) => ({ id: '20001', key, fields: { summary: 'Login' } }));
  return { issues, total: issues.length };
};

/** Jira's own routes, answered as for the caller described above. */
export const JIRA_ROUTES: Record<string, unknown> = {
  [PERMISSIONS]: permissions, 'GET /api/2/project/{projectIdOrKey}': project, 'GET /api/2/user': user,
  [SEARCH]: search,
};

export function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const all: Record<string, unknown> = { ...JIRA_ROUTES, ...routes };
    const route = all[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

export const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);

export const page = (content: unknown[], totalElements = content.length) =>
  ({ content, totalElements, totalPages: Math.ceil(totalElements / 25), number: 0, size: 25 });

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerReleaseNotesReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

const action = (fields: Record<string, unknown>) => ({ isDeleted: false, createdDate: '2026-11-02', ...fields });

export const EMAIL = action({
  id: 41, name: 'Mail the release notes', actionType: 1, sequenceNumber: 1, emailFrom: 'releases@example.com',
  replyTo: 'jane.doe@example.com', externalUsers: 'cto@example.com, pm@example.com', sendEmailAsBcc: true,
  sendTo: [{ accountId: 'JIRAUSER10', name: 'Jane Doe' }, { accountId: 'JIRAUSER11', name: 'Ravi Patel' }],
  jiraUserGroups: [{ groupId: 'g1', name: 'release-managers' }], jiraProjectRoles: [{ id: 10002, name: 'Developers' }],
  isWatcherSelected: true, emailTemplate: { id: 7, name: 'Customer email', type: 1 },
  attachments: [{ id: 1, pdfTemplate: { id: 8, name: 'PDF notes', type: 2 } }],
});
export const CONFLUENCE = action({
  id: 42, name: 'Publish to Confluence', actionType: 3, sequenceNumber: 2, spaceKey: 'DOCS', pageAction: 2,
  confluenceInstance: { id: 3, name: 'Docs wiki', type: 1 }, confluenceTemplate: { id: 9, name: 'Release page' },
});
export const POST = action({
  id: 43, name: 'Notify the deploy bot', actionType: 7, sequenceNumber: 3,
  postEndpoint: 'https://hooks.example.com/webhook/123', postUsername: 'bot', authToken: 'Bearer s3cret',
  postCustomHeader: 'X-Api-Key: s3cret', postType: 'POST', template: { id: 10, name: 'JSON payload' },
});
export const SLACK = action({
  id: 44, name: 'Tell the team', actionType: 13, sequenceNumber: 4, slackChannelId: 'C0123ABC',
  slackIntegration: { value: 2, label: 'Engineering workspace' }, template: { id: 11, name: 'Slack summary' },
});

export const RULE_ROW = {
  id: 5, projectId: 10000, name: 'Release notes on release', enabled: true, deleted: false, actionCount: 4,
  webhookUrl: 'https://jira.example.com/rest/arn/1.0/webhook/5?token=s3cret', runRuleAs: 'JIRAUSER11',
  crossProject: false, lastUsed: '20/Dec/26 10:15 AM', modified: '18/Dec/26 4:02 PM', lastModifiedBy: 'JIRAUSER10',
  triggerType: 2, versionPattern: '^v\\d+', notifyOnRuleExecution: 1, timezone: 'Europe/Istanbul',
  jiraUsers: [{ accountId: 'JIRAUSER10', name: 'Jane Doe' }, { accountId: 'JIRAUSER99', name: 'Hidden Person' }],
  actions: [EMAIL, CONFLUENCE, POST, SLACK, action({ id: 45, actionType: 1, isDeleted: true })],
};
