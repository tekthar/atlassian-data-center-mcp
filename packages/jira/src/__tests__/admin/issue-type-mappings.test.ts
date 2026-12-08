import { planMappings, setMappings, type MappingKind, type Mappings } from '../../admin/issue-type-mappings.js';
import { resolveIssueTypes } from '../../tools/field-context-operations.js';
import { fakePages, form, hidden, page, redirect, type Route } from './fake-pages.js';

jest.mock('../../tools/field-context-operations.js', () => ({ resolveIssueTypes: jest.fn() }));

const ISSUE_TYPES = [{ id: '1', name: 'Bug' }, { id: '3', name: 'Task' }, { id: '10101', name: 'Problem' }];

beforeEach(() => {
  jest.mocked(resolveIssueTypes).mockReset().mockImplementation(async (names) => names.map((name) => {
    const found = ISSUE_TYPES.find((type) => type.id === name || type.name.toLowerCase() === name.toLowerCase());
    if (!found) throw new Error(`Jira has no issue type "${name}".`);
    return found;
  }));
});

const CURRENT: Mappings = {
  default: { id: 10000, name: 'Incident Screen Scheme' },
  issueTypes: [
    { issueType: 'Problem', issueTypeId: '10101', target: { id: 10001, name: 'Problem Screen Scheme' } },
    { issueType: 'Bug', issueTypeId: '1', target: { id: 10002, name: 'Bug Screen Scheme' } },
  ],
};

describe('planMappings', () => {
  it('plans the default first, then each issue type as Jira names it', async () => {
    expect(await planMappings(CURRENT, { default: 10003, issueTypes: { problem: null, 1: 'Change Screen Scheme', Task: 10000 } })).toEqual([
      { do: 'change', issueType: 'Default', target: 10003 },
      { do: 'change', issueType: 'Bug', issueTypeId: '1', target: 'Change Screen Scheme' },
      { do: 'remove', issueType: 'Problem', issueTypeId: '10101' },
      { do: 'add', issueType: 'Task', issueTypeId: '3', target: 10000 },
    ]);
    expect(resolveIssueTypes).toHaveBeenCalledWith(['1', 'problem', 'Task']);
  });

  it('plans nothing for mappings that are already so, comparing by id or name without case', async () => {
    expect(await planMappings(CURRENT, { default: 'incident screen scheme', issueTypes: { Problem: '10001', Bug: 'BUG SCREEN SCHEME', Task: null } })).toEqual([]);
  });

  it('refuses an issue type Jira doesn\'t have', async () => {
    await expect(planMappings(CURRENT, { issueTypes: { Epic: 10000 } })).rejects.toThrow('Jira has no issue type "Epic".');
  });
});

const SCREEN_SCHEME_MAPPINGS: MappingKind = {
  targetWhat: 'screen scheme',
  configure: (id) => `ConfigureIssueTypeScreenScheme.jspa?id=${id}`,
  table: 'issue-type-table',
  targetLink: /ConfigureFieldScreenScheme\.jspa/,
  add: (id) => [`AddIssueTypeScreenScreenSchemeAssociation!default.jspa?id=${id}`, /AddIssueTypeScreenScreenSchemeAssociation\.jspa/],
  edit: (id, issueTypeId) => [`ViewEditIssueTypeScreenSchemeEntity.jspa?id=${id}${issueTypeId ? `&issueTypeId=${issueTypeId}` : ''}`, /EditIssueTypeScreenSchemeEntity\.jspa/],
  remove: 'DeleteIssueTypeScreenSchemeEntity.jspa',
  targetField: 'fieldScreenSchemeId',
};

/** Issue type screen scheme 10000 as Jira 11 shows it: a default, and Problem mapped to its own screen scheme. */
const CONFIGURE_PAGE = `<table id="issue-type-table" class="aui aui-table-rowhover"><tr><th>Issue Type</th><th>Screen Scheme</th><th>Actions</th></tr>
<tr data-default-association="true">
  <td><strong data-scheme-field=issue-type>Default</strong><div class="description secondary-text">Used for all unmapped issue types.</div></td>
  <td><a data-scheme-field="screen-scheme" href="ConfigureFieldScreenScheme.jspa?id=10000">ASSETS: Incident Screen Scheme</a></td>
  <td><ul class="operations-list"><li><a href="ViewEditIssueTypeScreenSchemeEntity.jspa?id=10000" title="Edit default mapping">Edit</a></li></ul></td>
</tr>
<tr data-default-association="false">
  <td><img src="/secure/viewavatar?size=xsmall&amp;avatarId=10641&amp;avatarType=issuetype" alt="Problem"><strong data-scheme-field=issue-type>Problem</strong></td>
  <td><a data-scheme-field="screen-scheme" href="ConfigureFieldScreenScheme.jspa?id=10001">ASSETS: Problem Screen Scheme</a></td>
  <td><ul class="operations-list"><li><a href="ViewEditIssueTypeScreenSchemeEntity.jspa?id=10000&issueTypeId=10101">Edit</a></li>
    <li><a href="DeleteIssueTypeScreenSchemeEntity.jspa?atl_token=x&amp;id=10000&amp;issueTypeId=10101">Delete</a></li></ul></td>
</tr></table>`;

const SCHEME_SELECT = '<select name="fieldScreenSchemeId"><option value="10000">ASSETS: Incident Screen Scheme</option><option value="10001">ASSETS: Problem Screen Scheme</option></select>';
const ISSUE_TYPE_SELECT = '<select name="issueTypeId"><option value="1">Bug</option><option value="3">Task</option></select>';

function fakeJira(overrides: Record<string, Route> = {}) {
  return fakePages({
    'GET ConfigureIssueTypeScreenScheme.jspa': () => page(CONFIGURE_PAGE),
    'GET ViewEditIssueTypeScreenSchemeEntity.jspa': () => page(form('EditIssueTypeScreenSchemeEntity.jspa', hidden('id', 10000) + SCHEME_SELECT)),
    'POST EditIssueTypeScreenSchemeEntity.jspa': () => redirect(),
    'GET DeleteIssueTypeScreenSchemeEntity.jspa': () => redirect(),
    'GET AddIssueTypeScreenScreenSchemeAssociation!default.jspa': () =>
      page(form('AddIssueTypeScreenScreenSchemeAssociation.jspa', hidden('id', 10000) + ISSUE_TYPE_SELECT + SCHEME_SELECT)),
    'POST AddIssueTypeScreenScreenSchemeAssociation.jspa': () => redirect(),
    ...overrides,
  });
}

const WANTED = { default: 'ASSETS: Problem Screen Scheme', issueTypes: { Problem: null, Bug: 10000 } };
const STEPS = [
  { do: 'change', issueType: 'Default', target: 'ASSETS: Problem Screen Scheme' },
  { do: 'remove', issueType: 'Problem', issueTypeId: '10101' },
  { do: 'add', issueType: 'Bug', issueTypeId: '1', target: 10000 },
];

describe('setMappings', () => {
  it('with dryRun, reads the mappings from the scheme\'s page and returns the steps without changing anything', async () => {
    const { pages, writes } = fakeJira();
    expect(await setMappings(pages, SCREEN_SCHEME_MAPPINGS, 10000, WANTED, true)).toEqual({
      dryRun: true, changes: 3, steps: STEPS,
      mappings: {
        default: { id: 10000, name: 'ASSETS: Incident Screen Scheme' },
        issueTypes: [{ issueType: 'Problem', issueTypeId: '10101', target: { id: 10001, name: 'ASSETS: Problem Screen Scheme' } }],
      },
    });
    expect(writes()).toEqual([]);
  });

  it('changes, deletes and adds mappings on the pages Jira uses for them', async () => {
    const { pages, writes } = fakeJira();
    expect(await setMappings(pages, SCREEN_SCHEME_MAPPINGS, 10000, WANTED)).toMatchObject({ done: true, changes: 3, steps: STEPS });
    expect(writes()).toEqual([
      { method: 'POST', path: '/secure/admin/EditIssueTypeScreenSchemeEntity.jspa', form: { id: '10000', fieldScreenSchemeId: '10001', atl_token: 't1' } },
      { method: 'GET', path: '/secure/admin/DeleteIssueTypeScreenSchemeEntity.jspa?id=10000&issueTypeId=10101&atl_token=tok', form: undefined },
      { method: 'POST', path: '/secure/admin/AddIssueTypeScreenScreenSchemeAssociation.jspa', form: { id: '10000', issueTypeId: '1', fieldScreenSchemeId: '10000', atl_token: 't1' } },
    ]);
  });
});

describe('setMappings refusals', () => {
  it('stops at a step Jira refuses and says the steps before it were made', async () => {
    const refusal = page('<div class="aui-message aui-message-error"><p>This scheme is locked.</p></div>');
    const { pages, writes } = fakeJira({ 'GET DeleteIssueTypeScreenSchemeEntity.jspa': () => refusal });
    await expect(setMappings(pages, SCREEN_SCHEME_MAPPINGS, 10000, WANTED)).rejects.toThrow(
      'Jira didn\'t take Problem off the scheme: This scheme is locked. Stopped at step 2 of 3; the steps before it were made.',
    );
    expect(writes().some((call) => call.path.includes('AddIssueTypeScreenScreenSchemeAssociation'))).toBe(false);
  });

  it('refuses a scheme page without a default row', async () => {
    const { pages } = fakeJira({ 'GET ConfigureIssueTypeScreenScheme.jspa': () => page('<table id="issue-type-table"></table>') });
    await expect(setMappings(pages, SCREEN_SCHEME_MAPPINGS, 10000, WANTED, true)).rejects.toThrow('Jira didn\'t show the default screen scheme of scheme 10000.');
  });
});

describe('setMappings for a kind with a fallback target', () => {
  const FIELD_MAPPINGS: MappingKind = {
    ...SCREEN_SCHEME_MAPPINGS,
    targetWhat: 'field configuration',
    configure: (id) => `ConfigureFieldLayoutScheme.jspa?id=${id}`,
    table: 'scheme_entries',
    targetLink: /ConfigureFieldLayout\.jspa/,
    targetFallbackId: -1,
    edit: (id, issueTypeId) => [`ViewEditFieldLayoutSchemeEntity.jspa?id=${id}&issueTypeId=${issueTypeId}`, /EditFieldLayoutSchemeEntity\.jspa/],
    targetField: 'fieldConfigurationId',
    optionOf: (wanted) => (String(wanted) === '-1' ? '' : wanted),
  };
  const row = (issueType: string, target: string, edit: string) =>
    `<tr><td><strong data-scheme-field="issue-type">${issueType}</strong></td><td>${target}</td><td><ul><li><a href="${edit}">Edit</a></li></ul></td></tr>`;
  const ENTRIES = `<table id="scheme_entries">
${row('Default', '<a href="/secure/admin/ViewIssueFields.jspa?fieldId=10000">Default Field Configuration</a>', '/secure/admin/ViewEditFieldLayoutSchemeEntity.jspa?atl_token=x&amp;id=10000')}
${row('Bug', '<a href="ConfigureFieldLayout.jspa?id=10100">Support Field Configuration</a>', '/secure/admin/ViewEditFieldLayoutSchemeEntity.jspa?id=10000&amp;issueTypeId=1')}
</table>`;
  const OPTIONS = '<select name="fieldConfigurationId"><option value="">Default Field Configuration</option><option value="10100" selected>Support Field Configuration</option></select>';

  it('reads the fallback id for a target without a link, and sends the option the kind gives for it', async () => {
    const { pages, writes } = fakePages({
      'GET ConfigureFieldLayoutScheme.jspa': () => page(ENTRIES),
      'GET ViewEditFieldLayoutSchemeEntity.jspa': () => page(form('EditFieldLayoutSchemeEntity.jspa', hidden('id', 10000) + hidden('issueTypeId', 1) + OPTIONS)),
      'POST EditFieldLayoutSchemeEntity.jspa': () => redirect(),
    });
    const result = await setMappings(pages, FIELD_MAPPINGS, 10000, { default: -1, issueTypes: { Bug: -1 } });
    expect(result).toMatchObject({ steps: [{ do: 'change', issueType: 'Bug', issueTypeId: '1', target: -1 }], mappings: { default: { id: -1, name: 'Default Field Configuration' } } });
    expect(writes()).toEqual([
      { method: 'POST', path: '/secure/admin/EditFieldLayoutSchemeEntity.jspa', form: { id: '10000', issueTypeId: '1', fieldConfigurationId: '', atl_token: 't1' } },
    ]);
  });
});
