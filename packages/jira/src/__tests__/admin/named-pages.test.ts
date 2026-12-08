import { listRows, NamedAdmin, nameAndDescription, type NamedItem, type NamedKind } from '../../admin/named-pages.js';
import { optionValue } from '../../admin/pages.js';
import { fakePages, form, hidden, page, paramOf, redirect, type Route, type SentCall } from './fake-pages.js';

const nameFields = (name = '', description = '') =>
  `<input type="text" id="schemeName" name="schemeName" value="${name}"><textarea id="schemeDescription" name="schemeDescription">${description}</textarea>`;
const SCREEN_SELECT = '<select name="fieldScreenId"><option value="1">Default Screen</option><option value="2">Bug Screen</option></select>';

const kindOver = (items: NamedItem[]): NamedKind => ({
  what: 'screen scheme',
  add: ['AddNewScheme.jspa', /AddScheme\.jspa/],
  page: (verb, id) => ({
    copy: [`ViewCopyScheme.jspa?id=${id}`, /CopyScheme\.jspa/],
    edit: [`EditScheme!default.jspa?id=${id}`, /EditScheme\.jspa/],
    remove: [`ViewDeleteScheme.jspa?id=${id}`, /DeleteScheme\.jspa/],
  } as const)[verb] as [string, RegExp],
  fields: { name: 'schemeName', description: 'schemeDescription' },
  list: async () => items.map((item) => ({ ...item })),
});

/** A Jira whose schemes live in a list that its add, copy, edit and delete forms change; its delete deletes whatever it is sent. */
function fakeJira(items: NamedItem[], overrides: Record<string, Route> = {}) {
  let next = 20;
  const idOf = (call: SentCall) => Number(paramOf(call, 'id') ?? call.form?.id);
  const item = (call: SentCall) => items.find((one) => one.id === idOf(call));
  const save: Route = (call) => {
    items.push({ id: next++, name: call.form?.schemeName ?? '', description: call.form?.schemeDescription || undefined });
    return redirect();
  };
  const fake = fakePages({
    'GET AddNewScheme.jspa': () => page(form('AddScheme.jspa', nameFields() + SCREEN_SELECT)),
    'POST AddScheme.jspa': save,
    'GET ViewCopyScheme.jspa': (call) => page(form('CopyScheme.jspa', hidden('id', idOf(call)) + nameFields(`Copy of ${item(call)?.name}`))),
    'POST CopyScheme.jspa': save,
    'GET EditScheme!default.jspa': (call) => page(form('EditScheme.jspa', hidden('id', idOf(call)) + nameFields(item(call)?.name, item(call)?.description))),
    'POST EditScheme.jspa': (call) => {
      Object.assign(item(call) ?? {}, { name: call.form?.schemeName, description: call.form?.schemeDescription });
      return redirect();
    },
    'GET ViewDeleteScheme.jspa': (call) => page(form('DeleteScheme.jspa', hidden('id', idOf(call)) + hidden('confirm', 'true'))),
    'POST DeleteScheme.jspa': (call) => {
      items.splice(items.findIndex((one) => one.id === idOf(call)), 1);
      return redirect();
    },
    ...overrides,
  });
  return { ...fake, items, admin: new NamedAdmin(fake.pages, kindOver(items)) };
}

const schemes = (): NamedItem[] => [
  { id: 1, name: 'Default Screen Scheme', description: 'For every issue type' },
  { id: 2, name: 'Bug Screen Scheme', usedBy: ['issue type screen scheme Support', 'issue type screen scheme QA'] },
  { id: 3, name: 'Old Screen Scheme', usedBy: [] },
];

describe('NamedAdmin finding', () => {
  it('finds one by id or by name without case, and names them all when there is none', async () => {
    const { admin } = fakeJira(schemes());
    expect((await admin.find(2))?.name).toBe('Bug Screen Scheme');
    expect((await admin.find('3'))?.name).toBe('Old Screen Scheme');
    expect((await admin.find('bug SCREEN scheme'))?.id).toBe(2);
    expect(await admin.find('Nope')).toBeUndefined();
    await expect(admin.require('Nope')).rejects.toThrow(
      'Jira has no screen scheme "Nope". Its screen schemes: Default Screen Scheme (1), Bug Screen Scheme (2), Old Screen Scheme (3).',
    );
  });
});

describe('NamedAdmin adding and copying', () => {
  it('adds one with the form\'s own values, the name, an empty description and extras worked out from the form', async () => {
    const { admin, writes } = fakeJira(schemes());
    const created = await admin.create({ name: 'Task Screen Scheme' }, (shown) => ({ fieldScreenId: optionValue(shown, 'fieldScreenId', 'Bug Screen', 'screen') }));
    expect(created).toEqual({ id: 20, name: 'Task Screen Scheme' });
    expect(writes()).toEqual([{
      method: 'POST', path: '/secure/admin/AddScheme.jspa',
      form: { schemeName: 'Task Screen Scheme', schemeDescription: '', atl_token: 't1', fieldScreenId: '2' },
    }]);
  });

  it('refuses a name another one has, without case, before opening any page', async () => {
    const { admin, calls } = fakeJira(schemes());
    await expect(admin.create({ name: 'bug screen scheme' })).rejects.toThrow('Jira already has a screen scheme named "Bug Screen Scheme" (2). Nothing was changed.');
    await expect(admin.copy(1, { name: 'OLD screen scheme' })).rejects.toThrow('named "Old Screen Scheme" (3)');
    expect(calls).toEqual([]);
  });

  it('passes on Jira\'s own errors, and a save Jira answers but doesn\'t list', async () => {
    const refusing = fakeJira(schemes(), { 'POST AddScheme.jspa': () => page('<div class="aui-message aui-message-error"><p>The name is too long.</p></div>') });
    await expect(refusing.admin.create({ name: 'New' })).rejects.toThrow('Jira didn\'t add the screen scheme: The name is too long.');
    const losing = fakeJira(schemes(), { 'POST AddScheme.jspa': () => redirect() });
    await expect(losing.admin.create({ name: 'New' })).rejects.toThrow('Jira answered as if it saved the screen scheme "New", but it isn\'t listed.');
  });

  it('copies one under a new name and says what it was copied from', async () => {
    const { admin, writes } = fakeJira(schemes());
    const copy = await admin.copy('default screen scheme', { name: 'Support Screen Scheme' });
    expect(copy).toMatchObject({ id: 20, name: 'Support Screen Scheme', copiedFrom: { id: 1, name: 'Default Screen Scheme' } });
    expect(writes()).toEqual([{
      method: 'POST', path: '/secure/admin/CopyScheme.jspa', form: { id: '1', schemeName: 'Support Screen Scheme', schemeDescription: '', atl_token: 't1' },
    }]);
  });
});

describe('NamedAdmin changing', () => {
  it('changes only the values given, keeping the name the form shows', async () => {
    const { admin, writes } = fakeJira(schemes());
    expect(await admin.update(1, { description: 'Now for bugs too' })).toEqual({ id: 1, name: 'Default Screen Scheme', description: 'Now for bugs too' });
    expect(writes()[0]).toEqual({
      method: 'POST', path: '/secure/admin/EditScheme.jspa', form: { id: '1', schemeName: 'Default Screen Scheme', schemeDescription: 'Now for bugs too', atl_token: 't1' },
    });
  });

  it('renames one to another case of its own name, but not to another one\'s name', async () => {
    const { admin, writes } = fakeJira(schemes());
    expect((await admin.update('Old Screen Scheme', { name: 'OLD Screen Scheme' })).name).toBe('OLD Screen Scheme');
    await expect(admin.update(3, { name: 'Default screen scheme' })).rejects.toThrow('already has a screen scheme named "Default Screen Scheme" (1). Nothing was changed.');
    expect(writes()).toHaveLength(1);
  });
});

describe('NamedAdmin deleting', () => {
  it('refuses to delete one in use and sends nothing, since Jira 11 deletes an in-use screen while showing an error', async () => {
    const { admin, calls, items } = fakeJira(schemes());
    await expect(admin.remove('Bug Screen Scheme')).rejects.toThrow(
      'The screen scheme "Bug Screen Scheme" is in use by: issue type screen scheme Support, issue type screen scheme QA. Take it off those first. Nothing was changed.',
    );
    expect(calls).toEqual([]);
    expect(items.map((item) => item.id)).toEqual([1, 2, 3]);
  });

  it('deletes one nothing uses on its confirm form and checks it is gone', async () => {
    const { admin, calls, items } = fakeJira(schemes());
    expect(await admin.remove(3)).toEqual({ deleted: { id: 3, name: 'Old Screen Scheme', usedBy: [] } });
    expect(calls).toEqual([
      { method: 'GET', path: '/secure/admin/ViewDeleteScheme.jspa?id=3', form: undefined },
      { method: 'POST', path: '/secure/admin/DeleteScheme.jspa', form: { id: '3', confirm: 'true', atl_token: 't1' } },
    ]);
    expect(items.map((item) => item.id)).toEqual([1, 2]);
  });

  it('reports a delete Jira answered but still lists', async () => {
    const { admin } = fakeJira(schemes(), { 'POST DeleteScheme.jspa': () => redirect() });
    await expect(admin.remove('Old Screen Scheme')).rejects.toThrow('Jira answered as if it deleted the screen scheme "Old Screen Scheme", but it is still listed.');
  });
});

const SCREEN_SCHEMES_PAGE = `<table id="field-screen-schemes-table" class="aui aui-table-rowhover">
<tr><th>Name</th><th>Issue type screen schemes</th><th>Actions</th></tr>
<tr data-field-screen-scheme-id="10002"><td><strong class="field-screen-scheme-name">ASSETS: Change Screen Scheme</strong>
  <div class="field-screen-scheme-description description secondary-text">Change &amp; release</div></td>
  <td><ul><li><a id="configure_issuetypescreenscheme" href="ConfigureIssueTypeScreenScheme.jspa?id=10000">ASSETS: Issue Type Screen Scheme</a></li></ul></td>
  <td><ul class="operations-list"><li><a href="EditFieldScreenScheme!default.jspa?id=10002">Edit</a></li></ul></td></tr>
<tr data-field-screen-scheme-id="10200"><td><strong class="field-screen-scheme-name">QA: Default Screen Scheme</strong></td><td></td><td></td></tr>
</table>`;
const FIELD_CONFIGURATIONS_PAGE = `<table id="field-configurations-table"><tr><td>
  <span data-scheme-field="name" class="field-name"><a href="/secure/admin/ViewIssueFields.jspa?fieldId=10000">Default Field Configuration</a></span>
  <div data-scheme-field="description" class="description secondary-text">The default field configuration</div>
</td><td></td></tr><tr><td>Plain Configuration</td></tr></table>`;

describe('listRows and nameAndDescription', () => {
  it('reads the rows of a list page\'s table, without its header', async () => {
    const { pages } = fakePages({ 'GET ViewFieldScreenSchemes.jspa': () => page(SCREEN_SCHEMES_PAGE) });
    const rows = await listRows(pages, 'ViewFieldScreenSchemes.jspa', 'field-screen-schemes-table');
    expect(rows.map((row) => row.tag)).toEqual(['<tr data-field-screen-scheme-id="10002">', '<tr data-field-screen-scheme-id="10200">']);
    expect(rows.map(nameAndDescription)).toEqual([
      { name: 'ASSETS: Change Screen Scheme', description: 'Change & release' },
      { name: 'QA: Default Screen Scheme', description: undefined },
    ]);
  });

  it('reads names and descriptions marked with data-scheme-field, or else the first cell', async () => {
    const { pages } = fakePages({ 'GET ViewFieldLayouts.jspa': () => page(FIELD_CONFIGURATIONS_PAGE) });
    expect((await listRows(pages, 'ViewFieldLayouts.jspa', 'field-configurations-table')).map(nameAndDescription)).toEqual([
      { name: 'Default Field Configuration', description: 'The default field configuration' },
      { name: 'Plain Configuration', description: undefined },
    ]);
  });

  it('refuses a list page Jira doesn\'t show', async () => {
    const { pages } = fakePages({});
    await expect(listRows(pages, 'ViewFieldScreenSchemes.jspa', 'field-screen-schemes-table')).rejects.toThrow('Jira didn\'t show ViewFieldScreenSchemes.jspa: Jira answered HTTP 404.');
  });
});
