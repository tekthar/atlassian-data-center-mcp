import { tableRows } from '../../admin/pages.js';
import { linkNames, planItems, ScreenAdmin } from '../../admin/screens.js';
import { listScreens } from '../../tools/screen-operations.js';
import { fakePages, form, hidden, page, paramOf, redirect, type SentCall } from './fake-pages.js';

jest.mock('../../tools/screen-operations.js', () => ({ listScreens: jest.fn() }));

const SCHEMES_PAGE = `<table id="field-screen-schemes-table" class="aui aui-table-rowhover">
<thead><tr><th>Name</th><th>Issue type screen schemes</th><th>Actions</th></tr></thead><tbody>
<tr data-field-screen-scheme-id="10002">
  <td><strong class="field-screen-scheme-name">ASSETS: Change Screen Scheme</strong>
    <div class="field-screen-scheme-description description secondary-text">Change screens</div></td>
  <td><ul><li><a id="configure_issuetypescreenscheme" href="ConfigureIssueTypeScreenScheme.jspa?id=10000">ASSETS: Issue Type Screen Scheme</a></li>
    <li><a href="ConfigureIssueTypeScreenScheme.jspa?id=10001"><span>Support</span> Scheme</a></li></ul></td>
  <td><ul class="operations-list"><li><a href="ConfigureFieldScreenScheme.jspa?id=10002">Configure</a></li></ul></td>
</tr></tbody></table>`;

const operationRow = (tag: string, id: number, label: string, screenId: number, screen: string) => `<tr>
  <td><${tag} class="screen-issue-operation" data-id="${id}">${label}</${tag}></td>
  <td><a href="ConfigureFieldScreen.jspa?id=${screenId}">${screen}</a></td>
  <td><ul class="operations-list"><li><a href="EditFieldScreenSchemeItem!default.jspa?id=10002&issueOperationId=${id}">Edit</a></li></ul></td>
</tr>`;

/** Scheme 10002 as Jira 11 shows it: a default screen, and its own screens for create and edit; view falls back to the default. */
const CONFIGURE_PAGE = `<table id="screens-table" class="aui aui-table-rowhover">
<thead><tr><th>Issue Operation</th><th>Screen</th><th>Actions</th></tr></thead><tbody>
${operationRow('i', -1, 'Default', 10020, 'ASSETS: Change View Screen').replace('</i>', '</i><div class="description">Used for all unmapped operations.</div>')}
${operationRow('span', 0, 'Create Issue', 10019, 'ASSETS: Change Create Screen')}
${operationRow('span', 1, 'Edit Issue', 10020, 'ASSETS: Change View Screen')}
</tbody></table>`;

const SCREEN_OPTIONS = `<select name="fieldScreenId" id="fieldScreenId_select"><option value="10019">ASSETS: Change Create Screen</option>
<option value="10020" SELECTED>ASSETS: Change View Screen</option><option value="10030">Bug Screen</option></select>`;
const OPERATION_OPTIONS = '<select name="issueOperationId"><option value="0">Create Issue</option><option value="1">Edit Issue</option><option value="2">View Issue</option></select>';

function editItemPage(call: SentCall) {
  const operation = paramOf(call, 'issueOperationId');
  return page(form('EditFieldScreenSchemeItem.jspa', SCREEN_OPTIONS + (operation === undefined ? '' : hidden('issueOperationId', operation)) + hidden('id', 10002)));
}

function fakeJira() {
  return fakePages({
    'GET ViewFieldScreenSchemes.jspa': () => page(SCHEMES_PAGE),
    'GET ConfigureFieldScreenScheme.jspa': () => page(CONFIGURE_PAGE),
    'GET EditFieldScreenSchemeItem!default.jspa': editItemPage,
    'POST EditFieldScreenSchemeItem.jspa': () => redirect(),
    'GET AddFieldScreenSchemeItem!input.jspa': () => page(form('AddFieldScreenSchemeItem.jspa', OPERATION_OPTIONS + SCREEN_OPTIONS + hidden('id', 10002))),
    'POST AddFieldScreenSchemeItem.jspa': () => redirect(),
    'GET DeleteFieldScreenSchemeItem.jspa': () => redirect(),
  });
}

const CURRENT = {
  default: { id: 10020, name: 'ASSETS: Change View Screen' },
  create: { id: 10019, name: 'ASSETS: Change Create Screen' },
  edit: { id: 10020, name: 'ASSETS: Change View Screen' },
  view: null,
};

describe('linkNames', () => {
  it('reads the names of a cell\'s links, without their markup', () => {
    const [row] = tableRows(SCHEMES_PAGE, 'field-screen-schemes-table');
    expect(linkNames(row, 1)).toEqual(['ASSETS: Issue Type Screen Scheme', 'Support Scheme']);
    expect(linkNames(row, 0)).toEqual([]);
    expect(linkNames(row, 7)).toEqual([]);
  });

  it('decodes entities and drops nested markup and scripts, giving plain text', () => {
    const row = { tag: '<tr>', cells: [], links: [], html: ['<a href="x"><b>R&amp;D</b>\n  scheme</a><a href="y"><script>alert(1)</script>Ops</a>'] };
    expect(linkNames(row, 0)).toEqual(['R&D scheme', 'Ops']);
  });
});

describe('planItems', () => {
  it('plans only what differs, in operation order, comparing screens by id or name without case', () => {
    expect(planItems(CURRENT, { view: 'Bug Screen', edit: null, create: 10030, default: 'assets: change view screen' })).toEqual([
      { do: 'change', operation: 'create', screen: 10030 },
      { do: 'remove', operation: 'edit' },
      { do: 'add', operation: 'view', screen: 'Bug Screen' },
    ]);
    expect(planItems(CURRENT, { default: '10020', create: 'ASSETS: Change Create Screen', view: null })).toEqual([]);
    expect(planItems(CURRENT, { default: 10030 })).toEqual([{ do: 'change', operation: 'default', screen: 10030 }]);
  });

  it('refuses to take the default screen away', () => {
    expect(() => planItems(CURRENT, { default: null })).toThrow('A screen scheme always has a default screen; give another one instead of null.');
  });
});

const wanted = { default: 'Bug Screen', create: null, edit: 'Bug Screen', view: 10019 };
const steps = [
  { do: 'change', operation: 'default', screen: 'Bug Screen' },
  { do: 'remove', operation: 'create' },
  { do: 'change', operation: 'edit', screen: 'Bug Screen' },
  { do: 'add', operation: 'view', screen: 10019 },
];

describe('ScreenAdmin.setItems', () => {
  it('with dryRun, reads the scheme and returns the steps without changing anything', async () => {
    const { pages, writes } = fakeJira();
    expect(await new ScreenAdmin(pages).setItems('assets: change screen scheme', wanted, true)).toEqual({
      dryRun: true, changes: 4, steps, id: 10002, name: 'ASSETS: Change Screen Scheme', description: 'Change screens',
      usedBy: ['ASSETS: Issue Type Screen Scheme', 'Support Scheme'], screens: CURRENT,
    });
    expect(writes()).toEqual([]);
  });

  it('picks each screen on the page Jira uses for it', async () => {
    const { pages, writes } = fakeJira();
    expect(await new ScreenAdmin(pages).setItems(10002, wanted)).toMatchObject({ done: true, changes: 4, steps });
    expect(writes()).toEqual([
      { method: 'POST', path: '/secure/admin/EditFieldScreenSchemeItem.jspa', form: { id: '10002', atl_token: 't1', fieldScreenId: '10030' } },
      { method: 'GET', path: '/secure/admin/DeleteFieldScreenSchemeItem.jspa?id=10002&issueOperationId=0&atl_token=tok', form: undefined },
      { method: 'POST', path: '/secure/admin/EditFieldScreenSchemeItem.jspa', form: { issueOperationId: '1', id: '10002', atl_token: 't1', fieldScreenId: '10030' } },
      { method: 'POST', path: '/secure/admin/AddFieldScreenSchemeItem.jspa', form: { id: '10002', atl_token: 't1', issueOperationId: '2', fieldScreenId: '10019' } },
    ]);
  });

  it('opens the default item\'s edit page without an operation, and the others\' with theirs', async () => {
    const { pages, calls } = fakeJira();
    await new ScreenAdmin(pages).setItems(10002, wanted);
    expect(calls.filter((call) => /ScreenSchemeItem!/.test(call.path)).map((call) => call.path)).toEqual([
      '/secure/admin/EditFieldScreenSchemeItem!default.jspa?id=10002',
      '/secure/admin/EditFieldScreenSchemeItem!default.jspa?id=10002&issueOperationId=1',
      '/secure/admin/AddFieldScreenSchemeItem!input.jspa?id=10002',
    ]);
  });
});

describe('ScreenAdmin.screens.remove', () => {
  const screen = (id: number, name: string, schemes: string[], workflows: string[]) => ({
    id, name, description: undefined, screenSchemes: schemes.map((scheme, index) => ({ id: index, name: scheme })), workflows, deletable: undefined,
  });
  const listed = (...screens: ReturnType<typeof screen>[]) => ({ total: screens.length, startAt: 0, screens });
  const BUG = screen(10030, 'Bug Screen', ['ASSETS: Change Screen Scheme'], ['Support Workflow']);
  const OLD = screen(10031, 'Old Screen', [], []);

  it('refuses a screen that a screen scheme or workflow uses, before opening any page', async () => {
    jest.mocked(listScreens).mockResolvedValue(listed(BUG, OLD));
    const { pages, calls } = fakeJira();
    await expect(new ScreenAdmin(pages).screens.remove('bug screen')).rejects.toThrow(
      'The screen "Bug Screen" is in use by: screen scheme ASSETS: Change Screen Scheme, workflow Support Workflow. Take it off those first. Nothing was changed.',
    );
    expect(calls).toEqual([]);
  });

  it('deletes a screen nothing uses on its confirm form', async () => {
    jest.mocked(listScreens).mockResolvedValueOnce(listed(BUG, OLD)).mockResolvedValueOnce(listed(BUG));
    const { pages, writes } = fakePages({
      'GET ViewDeleteFieldScreen.jspa': (call) => page(form('DeleteFieldScreen.jspa', hidden('id', paramOf(call, 'id') ?? '') + hidden('confirm', 'true'))),
      'POST DeleteFieldScreen.jspa': () => redirect(),
    });
    expect(await new ScreenAdmin(pages).screens.remove(10031)).toEqual({ deleted: { id: 10031, name: 'Old Screen', usedBy: [] } });
    expect(writes()).toEqual([{ method: 'POST', path: '/secure/admin/DeleteFieldScreen.jspa', form: { id: '10031', confirm: 'true', atl_token: 't1' } }]);
  });
});
