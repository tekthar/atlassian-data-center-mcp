import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { asRecord } from '../../tools/context.js';
import { planLayout, type ScreenTab } from '../../tools/screen-operations.js';
import { registerScreenTools } from '../../tools/screens.js';
import { apiError, requests, routeRequests, type RequestOptions } from './request-routes.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

function setup() {
  const recorder = createRecordingRegistrar();
  registerScreenTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const FIELD_NAMES: Record<string, string> = {
  summary: 'Summary', description: 'Description', duedate: 'Due Date', priority: 'Priority', assignee: 'Assignee', customfield_10001: 'Team',
};

interface FakeTab {
  id: number;
  name: string;
  fields: string[];
}

type Handler = (match: string[], body: Record<string, unknown>) => unknown;

function moveField(fields: string[], field: string, body: Record<string, unknown>): void {
  fields.splice(fields.indexOf(field), 1);
  fields.splice(body.position === 'First' ? 0 : fields.indexOf(String(body.after)) + 1, 0, field);
}

function moveTab(tabs: FakeTab[], tab: FakeTab, to: number): void {
  tabs.splice(tabs.indexOf(tab), 1);
  tabs.splice(to, 0, tab);
}

/** Screen 1's REST resources as Jira answers them; new tabs and fields go at the end. */
function screenHandlers(tabs: FakeTab[], ignoreFieldMoves: boolean): [RegExp, Handler][] {
  let nextId = 100;
  const tabOf = (id: string): FakeTab => {
    const found = tabs.find((tab) => tab.id === Number(id));
    if (!found) throw apiError(404, 'Not Found');
    return found;
  };
  const onScreen = () => new Set(tabs.flatMap((tab) => tab.fields));
  return [
    [/^GET \/tabs$/, () => tabs.map(({ id, name }) => ({ id, name }))],
    [/^GET \/tabs\/(\d+)\/fields$/, ([, id]) => tabOf(id).fields.map((field) => ({ id: field, name: FIELD_NAMES[field], type: 'string' }))],
    [/^GET \/availableFields$/, () => Object.keys(FIELD_NAMES).filter((id) => !onScreen().has(id)).map((id) => ({ id, name: FIELD_NAMES[id] }))],
    [/^POST \/tabs$/, (_, body) => tabs.push({ id: nextId++, name: String(body.name), fields: [] })],
    [/^PUT \/tabs\/(\d+)$/, ([, id], body) => { tabOf(id).name = String(body.name); }],
    [/^DELETE \/tabs\/(\d+)$/, ([, id]) => tabs.splice(tabs.indexOf(tabOf(id)), 1)],
    [/^POST \/tabs\/(\d+)\/move\/(\d+)$/, ([, id, to]) => moveTab(tabs, tabOf(id), Number(to))],
    [/^POST \/tabs\/(\d+)\/fields$/, ([, id], body) => tabOf(id).fields.push(String(body.fieldId))],
    [/^DELETE \/tabs\/(\d+)\/fields\/(\w+)$/, ([, id, field]) => tabOf(id).fields.splice(tabOf(id).fields.indexOf(field), 1)],
    [/^POST \/tabs\/(\d+)\/fields\/(\w+)\/move$/, ([, id, field], body) => (ignoreFieldMoves ? undefined : moveField(tabOf(id).fields, field, body))],
  ];
}

/** Holds screen 1 in memory and changes it as the requests ask; returns its tabs, to check the end state. */
function fakeScreen(tabs: FakeTab[], options: { ignoreFieldMoves?: boolean } = {}): FakeTab[] {
  const handlers = screenHandlers(tabs, options.ignoreFieldMoves ?? false);
  (request as jest.Mock).mockImplementation(async (_config: unknown, call: RequestOptions) => {
    const key = `${call.method} ${call.url.replace(/^\/api\/2\/screens\/1(?=\/)/, '')}`;
    for (const [pattern, handle] of handlers) {
      const match = pattern.exec(key);
      if (match) {
        const answer = handle([...match], asRecord(call.body));
        return call.method === 'GET' ? answer : undefined;
      }
    }
    throw new Error(`Unexpected request: ${key}`);
  });
  return tabs;
}

const writes = () => requests().filter((options) => options.method !== 'GET').map(({ method, url, body }) => ({ method, url, body }));
const layoutOf = (tabs: FakeTab[]) => tabs.map(({ name, fields }) => ({ name, fields }));
const screenTab = (id: number, name: string, ...fields: string[]): ScreenTab => ({ id, name, fields: fields.map((field) => ({ id: field, name: FIELD_NAMES[field] })) });

const oneTab = () => [{ id: 10, name: 'Field Tab', fields: ['summary', 'description', 'duedate'] }];
const MAIN_AND_DATES = [{ name: 'Main', fields: ['summary', 'priority', 'description'] }, { name: 'Dates', fields: ['duedate'] }];
const MAIN_AND_DATES_STEPS = [
  { do: 'renameTab', tab: 'Field Tab', to: 'Main' },
  { do: 'addTab', tab: 'Dates' },
  { do: 'removeField', field: 'duedate', from: 'Main' },
  { do: 'addField', field: 'priority', to: 'Main' },
  { do: 'orderFields', tab: 'Main', fields: ['summary', 'priority', 'description'] },
  { do: 'addField', field: 'duedate', to: 'Dates' },
];

describe('jira screen tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('lists screens with the schemes and workflows that use them', async () => {
    routeRequests({
      'GET /api/2/screens': {
        startAt: 0, maxResults: 2, total: 5,
        screens: [
          { id: 1, name: 'Default Screen', description: 'Allows to update all system fields.', fieldScreenSchemes: [{ id: 1, name: 'Default Screen Scheme', self: '/x' }],
            fieldScreenWorkflows: [{ workflowName: 'jira' }], deletable: false },
          { id: 2, name: 'Unused', description: '', fieldScreenSchemes: [], fieldScreenWorkflows: [], deletable: true },
        ],
      },
    });

    const result = await setup().callJson('jira_getScreens', { search: 'Default', maxResults: 2 });

    expect(requests()[0].query).toEqual({ startAt: 0, maxResults: 2, search: 'Default', expand: 'fieldScreenSchemes,fieldScreenWorkflows,deletable' });
    expect(result.data).toEqual({
      total: 5, startAt: 0,
      screens: [
        { id: 1, name: 'Default Screen', description: 'Allows to update all system fields.', screenSchemes: [{ id: 1, name: 'Default Screen Scheme' }], workflows: ['jira'], deletable: false },
        { id: 2, name: 'Unused', screenSchemes: [], workflows: [], deletable: true },
      ],
    });
  });

  it('reads a screen\'s tabs, each with its fields in order', async () => {
    fakeScreen([...oneTab(), { id: 11, name: 'More', fields: ['customfield_10001'] }]);

    const result = await setup().callJson('jira_getScreen', { screenId: 1 });

    expect(result.data).toEqual({ screenId: 1, tabs: [
      screenTab(10, 'Field Tab', 'summary', 'description', 'duedate'), screenTab(11, 'More', 'customfield_10001'),
    ] });
  });

  describe('adding and removing a field', () => {
    it('adds a field to the named tab right after another field', async () => {
      const tabs = fakeScreen([{ id: 10, name: 'Field Tab', fields: ['summary', 'description'] }, { id: 11, name: 'More', fields: ['duedate'] }]);

      const result = await setup().callJson('jira_addScreenField', { screenId: 1, fieldId: 'priority', tab: 'Field Tab', after: 'summary' });

      expect(writes()).toEqual([
        { method: 'POST', url: '/api/2/screens/1/tabs/10/fields', body: { fieldId: 'priority' } },
        { method: 'POST', url: '/api/2/screens/1/tabs/10/fields/priority/move', body: { after: 'summary' } },
      ]);
      expect(tabs[0].fields).toEqual(['summary', 'priority', 'description']);
      expect(result.data).toEqual({ done: true, screenId: 1, tab: screenTab(10, 'Field Tab', 'summary', 'priority', 'description') });
    });

    it('adds to the end of the first tab by default, or of a tab given by id', async () => {
      const tabs = fakeScreen([{ id: 10, name: 'Field Tab', fields: ['summary'] }, { id: 11, name: 'More', fields: ['duedate'] }]);
      const recorder = setup();

      await recorder.callJson('jira_addScreenField', { screenId: 1, fieldId: 'priority' });
      await recorder.callJson('jira_addScreenField', { screenId: 1, fieldId: 'assignee', tab: 11 });

      expect(layoutOf(tabs)).toEqual([{ name: 'Field Tab', fields: ['summary', 'priority'] }, { name: 'More', fields: ['duedate', 'assignee'] }]);
    });

    it('refuses a field already on the screen and an unknown tab, before changing anything', async () => {
      fakeScreen([{ id: 10, name: 'Field Tab', fields: ['summary'] }, { id: 11, name: 'More', fields: ['duedate'] }]);
      const recorder = setup();

      const twice = await recorder.callJson('jira_addScreenField', { screenId: 1, fieldId: 'duedate' });
      expect(twice.error).toContain('duedate is already on screen 1, on the tab "More". A field can be on one tab of a screen.');
      const noTab = await recorder.callJson('jira_addScreenField', { screenId: 1, fieldId: 'priority', tab: 'Dates' });
      expect(noTab.error).toContain('Screen 1 has no tab "Dates". Its tabs: Field Tab (10), More (11).');
      expect(writes()).toEqual([]);
    });

    it('removes a field from whichever tab holds it, and says when the screen doesn\'t show it', async () => {
      const tabs = fakeScreen([{ id: 10, name: 'Field Tab', fields: ['summary'] }, { id: 11, name: 'More', fields: ['duedate', 'priority'] }]);
      const recorder = setup();

      const result = await recorder.callJson('jira_removeScreenField', { screenId: 1, fieldId: 'duedate' });
      expect(writes()).toEqual([{ method: 'DELETE', url: '/api/2/screens/1/tabs/11/fields/duedate', body: undefined }]);
      expect(result.data).toEqual({ done: true, screenId: 1, removedFrom: 'More' });
      expect(tabs[1].fields).toEqual(['priority']);

      const missing = await recorder.callJson('jira_removeScreenField', { screenId: 1, fieldId: 'assignee' });
      expect(missing.error).toContain('assignee isn\'t on screen 1.');
    });
  });

  describe('jira_setScreenLayout', () => {
    it('returns the plan on a dry run and changes nothing', async () => {
      const tabs = fakeScreen(oneTab());

      const result = await setup().callJson('jira_setScreenLayout', { screenId: 1, tabs: MAIN_AND_DATES, dryRun: true });

      expect(result.data).toEqual({
        dryRun: true, screenId: 1, changes: 6, steps: MAIN_AND_DATES_STEPS, layout: [screenTab(10, 'Field Tab', 'summary', 'description', 'duedate')],
      });
      expect(writes()).toEqual([]);
      expect(layoutOf(tabs)).toEqual(layoutOf(oneTab()));
    });

    it('renames and adds tabs, moves and orders fields, then reads the screen back', async () => {
      const tabs = fakeScreen(oneTab());

      const result = await setup().callJson('jira_setScreenLayout', { screenId: 1, tabs: MAIN_AND_DATES });

      expect(writes()).toEqual([
        { method: 'PUT', url: '/api/2/screens/1/tabs/10', body: { name: 'Main' } },
        { method: 'POST', url: '/api/2/screens/1/tabs', body: { name: 'Dates' } },
        { method: 'DELETE', url: '/api/2/screens/1/tabs/10/fields/duedate', body: undefined },
        { method: 'POST', url: '/api/2/screens/1/tabs/10/fields', body: { fieldId: 'priority' } },
        { method: 'POST', url: '/api/2/screens/1/tabs/10/fields/summary/move', body: { position: 'First' } },
        { method: 'POST', url: '/api/2/screens/1/tabs/10/fields/priority/move', body: { after: 'summary' } },
        { method: 'POST', url: '/api/2/screens/1/tabs/10/fields/description/move', body: { after: 'priority' } },
        { method: 'POST', url: '/api/2/screens/1/tabs/100/fields', body: { fieldId: 'duedate' } },
      ]);
      expect(layoutOf(tabs)).toEqual(MAIN_AND_DATES);
      expect(result.data).toEqual({
        done: true, screenId: 1, changes: 6, steps: MAIN_AND_DATES_STEPS,
        layout: [screenTab(10, 'Main', 'summary', 'priority', 'description'), screenTab(100, 'Dates', 'duedate')],
      });
    });

    it('moves fields off a tab it deletes, and puts the tabs in the order given', async () => {
      const tabs = fakeScreen([
        { id: 10, name: 'Field Tab', fields: ['summary'] }, { id: 11, name: 'Old', fields: ['assignee', 'priority'] }, { id: 12, name: 'Extra', fields: ['duedate'] },
      ]);
      const wanted = [{ name: 'Extra', fields: ['duedate'] }, { name: 'Field Tab', fields: ['summary', 'assignee'] }];

      const result = await setup().callJson('jira_setScreenLayout', { screenId: 1, tabs: wanted });

      expect(layoutOf(tabs)).toEqual(wanted);
      expect(result.data).toMatchObject({ done: true, changes: 5 });
      expect(result.data.notMatched).toBeUndefined();
    });

    it('reports what didn\'t match when reading back differs from the layout asked for', async () => {
      fakeScreen(oneTab(), { ignoreFieldMoves: true });

      const result = await setup().callJson('jira_setScreenLayout', { screenId: 1, tabs: MAIN_AND_DATES });

      expect(result.data).toMatchObject({ done: false, changes: 6 });
      expect(result.data.notMatched).toEqual([{ do: 'orderFields', tab: 'Main', fields: ['summary', 'priority', 'description'] }]);
    });

    it('refuses a field the screen can\'t take before changing anything', async () => {
      fakeScreen(oneTab());

      const result = await setup().callJson('jira_setScreenLayout', { screenId: 1, tabs: [{ name: 'Field Tab', fields: ['summary', 'customfield_99999', 'priority'] }] });

      expect(result.error).toContain('Screen 1 can\'t take customfield_99999: Jira has no such field, or it can\'t be on a screen.');
      expect(result.error).toContain('Nothing was changed.');
      expect(writes()).toEqual([]);
    });

    it('says at which step it stopped when Jira refuses one', async () => {
      routeRequests({
        'GET /api/2/screens/1/tabs': [{ id: 10, name: 'Field Tab' }],
        'GET /api/2/screens/1/tabs/10/fields': [{ id: 'summary', name: 'Summary' }],
        'GET /api/2/screens/1/availableFields': [{ id: 'priority', name: 'Priority' }, { id: 'duedate', name: 'Due Date' }],
        'POST /api/2/screens/1/tabs/10/fields': apiError(400, 'Bad Request', { errorMessages: ['The field priority is not valid.'] }),
      });

      const result = await setup().callJson('jira_setScreenLayout', { screenId: 1, tabs: [{ name: 'Field Tab', fields: ['summary', 'priority', 'duedate'] }] });

      expect(result.error).toContain('Jira didn\'t add priority: The field priority is not valid. Stopped at step 1 of 2; the steps before it were made.');
    });
  });

  describe('planLayout', () => {
    it('plans nothing for the layout the screen already has', () => {
      expect(planLayout([screenTab(10, 'Field Tab', 'summary', 'duedate')], [{ name: 'Field Tab', fields: ['summary', 'duedate'] }])).toEqual([]);
    });

    it('removes before it adds, deletes unwanted tabs, then moves tabs into place', () => {
      const current = [screenTab(10, 'Field Tab', 'summary'), screenTab(11, 'Old', 'assignee'), screenTab(12, 'Extra', 'duedate')];

      expect(planLayout(current, [{ name: 'Extra', fields: ['duedate'] }, { name: 'Field Tab', fields: ['summary', 'assignee'] }])).toEqual([
        { do: 'removeField', field: 'assignee', from: 'Old' },
        { do: 'addField', field: 'assignee', to: 'Field Tab' },
        { do: 'deleteTab', tab: 'Old' },
        { do: 'moveTab', tab: 'Extra', to: 0 },
      ]);
    });

    it('adds a new tab rather than renaming one the layout keeps', () => {
      const current = [screenTab(10, 'Field Tab', 'summary'), screenTab(11, 'More', 'duedate')];

      expect(planLayout(current, [{ name: 'Field Tab', fields: ['summary'] }, { name: 'Dates', fields: ['duedate'] }, { name: 'More', fields: [] }])).toEqual([
        { do: 'addTab', tab: 'Dates' },
        { do: 'removeField', field: 'duedate', from: 'More' },
        { do: 'addField', field: 'duedate', to: 'Dates' },
        { do: 'moveTab', tab: 'Dates', to: 1 },
      ]);
    });

    it('refuses a tab or a field listed twice, and no tabs at all', () => {
      const current = [screenTab(10, 'Field Tab', 'summary')];

      expect(() => planLayout(current, [{ name: 'A', fields: [] }, { name: 'A', fields: [] }])).toThrow('The tab "A" is listed twice.');
      expect(() => planLayout(current, [{ name: 'A', fields: ['summary'] }, { name: 'B', fields: ['summary'] }]))
        .toThrow('summary is listed on "A" and "B"; a field can be on one tab.');
      expect(() => planLayout(current, [])).toThrow('A screen needs at least one tab.');
    });
  });
});
