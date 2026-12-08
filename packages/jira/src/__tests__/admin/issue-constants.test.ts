import { IssueConstantsAdmin, statusesIn } from '../../admin/issue-constants.js';
import { getIssueConstants, type IssueConstant } from '../../tools/issue-constant-operations.js';
import { fakePages, form, hidden, page, paramOf, redirect, type SentCall } from './fake-pages.js';

jest.mock('../../tools/issue-constant-operations.js', () => ({
  ...jest.requireActual<typeof import('../../tools/issue-constant-operations.js')>('../../tools/issue-constant-operations.js'),
  getIssueConstants: jest.fn(),
}));

const lozenge = (category: string) => `<span class=" jira-issue-status-lozenge aui-lozenge jira-issue-status-lozenge-compact" `
  + `data-tooltip="&lt;span class=&quot;jira-issue-status-tooltip-title&quot;&gt;${category}&lt;/span&gt;" `
  + `title="&lt;span class=&quot;jira-issue-status-tooltip-title&quot;&gt;${category}&lt;/span&gt;" tabindex="0">${category}</span> ${category}`;

const actions = (id: string, unused: boolean) => `<td class="action"><ul class="menu"><li><a id="edit_${id}" class="trigger-dialog" href="EditStatus!default.jspa?id=${id}">Edit</a></li>`
  + `${unused ? `<li><a id="delete_${id}" class="trigger-dialog" href="DeleteStatus!default.jspa?id=${id}">Delete</a></li>` : ''}</ul></td>`;

/** Jira 11's ViewStatuses.jspa: two statuses workflows use, and one no workflow uses yet, which alone has a delete link. */
const STATUSES_PAGE = `<table class="aui"><tr><td><b>Note</b></td><td>Statuses are shared by every project.</td></tr></table>
<table class="aui aui-table-rowhover"><thead><tr><th>Name</th><th>Category</th><th>Workflows</th><th>Order</th><th>Actions</th></tr></thead><tbody>
<tr><td><b>Open</b><p class="description">The issue is open and ready for the assignee to start work on it.</p></td><td class="overflow-ellipsis">${lozenge('To Do')}</td>
  <td><a id="viewwfs_1" class="trigger-dialog" href="ViewWorkflowsForStatus.jspa?id=1">8 associated workflows</a></td>
  <td><a href="StatusDown.jspa?down=1&atl_token=x"><span class="aui-icon aui-icon-small aui-iconfont-down">Move this status down</span></a></td>${actions('1', false)}</tr>
<tr><td><b>Hardware Failure</b></td><td class="overflow-ellipsis">${lozenge('In Progress')}</td>
  <td><a id="viewwfs_10000" class="trigger-dialog" href="ViewWorkflowsForStatus.jspa?id=10000">1 associated workflow</a></td><td></td>${actions('10000', false)}</tr>
<tr><td><b>R&amp;D Review</b><p class="description">Waiting on the R&amp;D team.</p></td><td class="overflow-ellipsis">${lozenge('Done')}</td><td></td><td></td>${actions('10300', true)}</tr>
</tbody></table>`;

describe('statusesIn', () => {
  it('reads each status row: its id, name, description and the category on its lozenge, used or not', () => {
    expect(statusesIn(STATUSES_PAGE)).toEqual([
      { id: '1', name: 'Open', description: 'The issue is open and ready for the assignee to start work on it.', category: 'To Do' },
      { id: '10000', name: 'Hardware Failure', description: undefined, category: 'In Progress' },
      { id: '10300', name: 'R&D Review', description: 'Waiting on the R&D team.', category: 'Done' },
    ]);
  });

  it('finds no statuses on a page without status rows', () => {
    expect(statusesIn('<table><tr><td><b>Open</b></td></tr></table>')).toEqual([]);
  });
});

const statusRow = (status: IssueConstant) => `<tr><td><b>${status.name}</b></td><td class="overflow-ellipsis">${lozenge(status.category ?? '')}</td><td></td><td></td>${actions(status.id, true)}</tr>`;
const CATEGORY_SELECT = '<select name="statusCategory"><option value="2">To Do</option><option value="4">In Progress</option><option value="3">Done</option></select>';
const CATEGORIES: Record<string, string> = { 2: 'To Do', 4: 'In Progress', 3: 'Done' };
const nameFields = (item?: IssueConstant) => `<input type="text" name="name" value="${item?.name ?? ''}"><input type="text" name="description" value="${item?.description ?? ''}">`;
const iconField = (item?: IssueConstant) => `<input type="text" name="iconurl" value="${item?.iconUrl ?? ''}">`;

/** A Jira whose admin pages add statuses and add or change priorities; the REST API lists the same priorities. */
function fakeJira(priorities: IssueConstant[]) {
  const added: IssueConstant[] = [];
  jest.mocked(getIssueConstants).mockImplementation(async () => priorities.map((item) => ({ ...item })));
  const priority = (call: SentCall) => priorities.find((item) => item.id === (paramOf(call, 'id') ?? call.form?.id));
  const values = (call: SentCall) => ({ name: call.form?.name ?? '', description: call.form?.description || undefined, iconUrl: call.form?.iconurl, color: call.form?.statusColor });
  const fake = fakePages({
    'GET ViewStatuses.jspa': () => page(STATUSES_PAGE.replace('</tbody>', `${added.map(statusRow).join('')}</tbody>`)),
    'GET AddStatus!default.jspa': () => page(form('AddStatus.jspa', nameFields() + CATEGORY_SELECT)),
    'POST AddStatus.jspa': (call) => {
      added.push({ id: String(10301 + added.length), name: call.form?.name ?? '', category: CATEGORIES[call.form?.statusCategory ?? ''] });
      return redirect();
    },
    'GET AddNewPriority.jspa': () => page(form('AddPriority.jspa', nameFields() + iconField())),
    'POST AddPriority.jspa': (call) => { priorities.push({ id: String(10000 + priorities.length), ...values(call) }); return redirect(); },
    'GET EditPriority!default.jspa': (call) => page(form('EditPriority.jspa', hidden('id', priority(call)?.id ?? '') + nameFields(priority(call)) + iconField(priority(call)))),
    'POST EditPriority.jspa': (call) => { Object.assign(priority(call) ?? {}, values(call)); return redirect(); },
  });
  return { ...fake, admin: new IssueConstantsAdmin(fake.pages) };
}

const MEDIUM: IssueConstant = { id: '3', name: 'Medium', iconUrl: '/images/icons/priorities/medium.svg', color: '#ffab00' };

describe('IssueConstantsAdmin statuses', () => {
  it('adds a status in the category named, and finds it on the admin page, which lists statuses no workflow uses', async () => {
    const { admin, writes } = fakeJira([]);
    expect(await admin.create('status', { name: 'Parked', category: 'Done' })).toEqual({ id: '10301', name: 'Parked', category: 'Done' });
    expect(writes()).toEqual([{ method: 'POST', path: '/secure/admin/AddStatus.jspa', form: { name: 'Parked', description: '', statusCategory: '3', atl_token: 't1' } }]);
  });

  it('refuses a status name Jira has, and values only other kinds have, before opening a form', async () => {
    const { admin, calls } = fakeJira([MEDIUM]);
    await expect(admin.create('status', { name: 'open' })).rejects.toThrow('Jira already has a status "open".');
    await expect(admin.create('status', { name: 'Blocked', color: '#ff0000' })).rejects.toThrow('Only a priority has an icon and a colour; a status doesn\'t.');
    await expect(admin.update('priority', 'Medium', { category: 'Done' })).rejects.toThrow('Only a status has a category; a priority doesn\'t.');
    expect(calls.map((call) => call.path)).toEqual(['/secure/admin/ViewStatuses.jspa']);
  });
});

describe('IssueConstantsAdmin priorities', () => {
  it('adds a priority with the default icon and colour, which Jira 11 takes by name outside its form', async () => {
    const { admin, writes } = fakeJira([{ ...MEDIUM }]);
    expect(await admin.create('priority', { name: 'Urgent' })).toMatchObject({ id: '10001', name: 'Urgent', color: '#999999' });
    await admin.create('priority', { name: 'Blocker', color: '#ff7452', iconUrl: '/images/icons/priorities/blocker.svg' });
    expect(writes().map((call) => call.form)).toEqual([
      { name: 'Urgent', description: '', iconurl: '/images/icons/priorities/medium.svg', statusColor: '#999999', atl_token: 't1' },
      { name: 'Blocker', description: '', iconurl: '/images/icons/priorities/blocker.svg', statusColor: '#ff7452', atl_token: 't1' },
    ]);
  });

  it('keeps a priority\'s colour when changing it unless a colour is given', async () => {
    const { admin, writes } = fakeJira([{ ...MEDIUM }, { id: '4', name: 'Low' }]);
    await admin.update('priority', 'medium', { description: 'Normal' });
    expect(await admin.update('priority', '3', { color: '#000000' })).toMatchObject({ id: '3', name: 'Medium', description: 'Normal', color: '#000000' });
    await admin.update('priority', 'Low', { name: 'Minor' });
    expect(writes().map((call) => call.form)).toEqual([
      { id: '3', name: 'Medium', description: 'Normal', iconurl: '/images/icons/priorities/medium.svg', statusColor: '#ffab00', atl_token: 't1' },
      { id: '3', name: 'Medium', description: 'Normal', iconurl: '/images/icons/priorities/medium.svg', statusColor: '#000000', atl_token: 't1' },
      { id: '4', name: 'Minor', description: '', iconurl: '', statusColor: '#999999', atl_token: 't1' },
    ]);
  });
});
