import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { registerConfiFormsReadTools } from '../../apps/confiforms/read-tools.js';

/*
 * Shared by the ConfiForms tests, which mock request.js themselves. Page 100 defines the form "leave", which shows
 * people only their own entries, and "feedback", which doesn't, and shows a view of a form on another page. The caller
 * is ana.lopez, who may see pages 100 and 200 but not 300.
 */
export const mockedRequest = request as jest.Mock;

export interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

export const BASE = '/rest/confiforms/1.0';
export const DEFINITION = `${BASE}/definition/{pageId}/{formName}`;
export const SEARCH_ENTRIES = `${BASE}/search/{pageId}/{formName}`;
export const FILTERED = `${BASE}/search/{pageId}/{formName}/{filter}`;
export const GET_ENTRY = `${BASE}/get/{pageId}/{formName}/{id}`;
export const CONTENT = '/rest/api/content/{id}';
export const SEARCH = '/rest/api/search';
export const USER = '/rest/api/user';
export const CURRENT = '/rest/api/user/current';
export const ANA_KEY = '8a7f80ab0000000000000000000000a1';

export const ENTRY_ID = '0b6f1c2e-8d4a-4f3b-9c1d-2e5f6a7b8c9d';
export const LEAVE = { pageId: '100', formName: 'leave' };

export const failure = (status: number, statusText: string) =>
  Object.assign(new Error(statusText), { status, statusText });

export const macro = (name: string, params: Record<string, string>, body = '') => {
  const parameters = Object.entries(params)
    .map(([key, value]) => `<ac:parameter ac:name="${key}">${value}</ac:parameter>`).join('');
  const richText = body ? `<ac:rich-text-body>${body}</ac:rich-text-body>` : '';
  return `<ac:structured-macro ac:name="${name}">${parameters}${richText}</ac:structured-macro>`;
};

export const STORAGE = [
  '<p>Leave requests</p>',
  macro('confiform', {
    formName: 'leave', showOnlyOwnRecords: 'true', export: 'true', additionalFormAdmins: 'hr-team,ana.lopez',
    registrationFormTitle: '<b>Request leave</b>',
  }, macro('confiform-field-definition', { fieldName: 'reason', type: 'textarea' })),
  macro('confiform', { formName: 'feedback', locked: 'true', maxCapacity: '20' }),
  macro('confiform-table', { formName: 'salaries', pageTitle: 'HR:Salaries' }),
].join('');

export const PAGES: Record<string, unknown> = {
  100: { id: '100', type: 'page', title: 'Leave', space: { key: 'HR' }, body: { storage: { value: STORAGE } } },
  200: { id: '200', type: 'page', title: 'Office list' },
  900: { id: '900', type: 'comment', title: 'Re: Leave' },
};

export const FIELDS = [
  { name: 'reason', title: 'Reason', type: 'textarea', required: true, description: '<p>Why you <i>need</i> it</p>' },
  {
    name: 'kind', title: 'Kind', type: 'select', valuePairs: [{ id: 'a', value: 'Annual' }, { id: 's', value: 'Sick' }],
    viewRestrictions: 'hr-team,bob',
  },
  { name: 'from', title: 'From', type: 'date' },
  { name: 'approver', title: 'Approver', type: 'user' },
  { name: 'backups', title: 'Backups', type: 'multiuser' },
  { name: 'related', title: 'Related pages', type: 'multipage' },
  { name: 'secret', title: 'PIN', type: 'password' },
  { name: 'contact', title: 'Work e-mail', type: 'text' },
  { name: 'proof', title: 'Proof', type: 'file' },
  {
    name: 'office', title: 'Office', type: 'select', smartField: true, valuePairs: [{ id: 'x', value: 'Berlin' }],
    smartFieldConfig: { pageId: '200', formName: 'offices', fieldName: 'name' },
    sql: 'select 1', serviceUrl: 'https://x',
  },
  {
    name: 'budget', title: 'Budget line', type: 'select', smartField: true,
    valuePairs: [{ id: 'y', value: 'Secret line' }],
    smartFieldConfig: { pageId: '300', formName: 'budget', fieldName: 'line' },
  },
  { name: 'save', title: 'Save', type: 'action_button' },
];

export const ENTRY = {
  id: ENTRY_ID, recordId: 7, ownedBy: 'ana.lopez, ghost', createdBy: 'ana.lopez', created: 1798000000000,
  fields: {
    reason: '<p>Family <b>wedding</b></p>', kind: 'a', from: 1798502400000, approver: 'bob.marsh',
    backups: '[{"id":"bob.marsh","label":"Bob Marsh (bob@example.com)"},{"id":"ghost","label":"Ghost"}]',
    related: '[{"id":"200","label":"Office list"},{"id":"300","label":"Budget 2027"}]',
    secret: '4321', contact: 'ana@example.com', proof: '[{"id":"55","fileName":"scan.pdf"}]', office: 'Berlin',
    budget: 'Secret line', hiddenField: 'not in the definition',
  },
};

export const USERS: Record<string, string> = {
  'ana.lopez': 'Ana Lopez', 'bob.marsh': 'Bob Marsh', 'carl.ng': 'Carl Ng',
};

function appAnswer(options: RequestOptions, answers: Record<string, unknown>): unknown {
  if (options.url in answers) return answers[options.url];
  switch (options.url) {
    case DEFINITION: return { formName: options.path?.formName, fields: FIELDS };
    case SEARCH_ENTRIES: case FILTERED: return { list: { entry: [ENTRY, { ...ENTRY, id: 'second' }] }, total: 2 };
    case GET_ENTRY: return { list: { entry: ENTRY }, total: 1 };
    default: throw new Error(`Unexpected request to ${options.url}`);
  }
}

/** Answers as Confluence and the app would, with the app's answers by URL replaced by those given. */
export function routeRequests(answers: Record<string, unknown> = {}) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (options.url === CURRENT) return { username: 'ana.lopez', userKey: ANA_KEY, displayName: 'Ana Lopez' };
    if (options.url === CONTENT) {
      const page = PAGES[String(options.path?.id)];
      if (!page) throw failure(404, 'Not Found');
      return page;
    }
    if (options.url === USER) {
      const name = USERS[String(options.query?.username)];
      if (!name) throw failure(404, 'Not Found');
      return { username: options.query?.username, displayName: name, userKey: 'ff8080817a' };
    }
    if (options.url === SEARCH) return { results: [], totalSize: 0 };
    return appAnswer(options, answers);
  });
}

export const sent = () => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions);
export const sentTo = (url: string) => sent().filter((options) => options.url === url);
export const sentToApp = () => sent().filter((options) => options.url.startsWith(BASE));

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerConfiFormsReadTools(recorder.registrar, {
    instanceType: 'Confluence Data Center edition instance', getPageSize: () => 1,
  });
  return recorder;
}

