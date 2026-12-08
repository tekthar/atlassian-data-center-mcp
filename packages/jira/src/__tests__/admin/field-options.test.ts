import { FieldOptionsAdmin, planOptions } from '../../admin/field-options.js';
import { allOptions, contextFor, readContexts } from '../../tools/field-option-operations.js';
import { fakePages, form, hidden, page, paramOf, redirect, type SentCall } from './fake-pages.js';

jest.mock('../../tools/field-option-operations.js', () => ({
  ...jest.requireActual<typeof import('../../tools/field-option-operations.js')>('../../tools/field-option-operations.js'),
  allOptions: jest.fn(),
  contextFor: jest.fn(),
  readContexts: jest.fn(),
}));

interface StoredOption {
  id: number;
  value: string;
  disabled: boolean;
}

const options = (...values: string[]): StoredOption[] =>
  values.map((value, index) => ({ id: 10501 + index, value: value.replace(/ \(disabled\)$/, ''), disabled: value.endsWith(' (disabled)') }));

describe('planOptions renaming', () => {
  it('renames an option found without case, keeping its id', () => {
    expect(planOptions(options('High', 'Low'), { rename: { low: 'Minor' } })).toEqual([{ do: 'rename', option: 'Low', to: 'Minor' }]);
  });

  it('refuses an option that isn\'t there, or a name another option has', () => {
    expect(() => planOptions(options('High', 'Low'), { rename: { Medium: 'Normal' } })).toThrow('There is no option "Medium" to rename. Nothing was changed.');
    expect(() => planOptions(options('High', 'Low'), { rename: { Low: 'high' } })).toThrow('There is already an option "high". Nothing was changed.');
  });

  it('plans the list wanted after the renames', () => {
    expect(planOptions(options('A', 'B'), { rename: { B: 'Bee' }, options: ['Bee', 'A'] })).toEqual([
      { do: 'rename', option: 'B', to: 'Bee' },
      { do: 'order', options: ['Bee', 'A'] },
    ]);
  });
});

describe('planOptions for the list of enabled options', () => {
  it('adds, enables and disables options, then orders them, leaving the ones left out last', () => {
    expect(planOptions(options('High', 'Medium (disabled)', 'Low'), { options: ['low', 'Medium', ' Critical '] })).toEqual([
      { do: 'enable', option: 'Medium' },
      { do: 'add', option: 'Critical' },
      { do: 'disable', option: 'High' },
      { do: 'order', options: ['Low', 'Medium', 'Critical', 'High'] },
    ]);
  });

  it('plans no order where disabling or adding at the end leaves the order wanted', () => {
    expect(planOptions(options('A', 'B', 'C'), { options: ['A', 'B'] })).toEqual([{ do: 'disable', option: 'C' }]);
    expect(planOptions(options('A', 'B'), { options: ['A', 'B', 'C'] })).toEqual([{ do: 'add', option: 'C' }]);
    expect(planOptions(options('A', 'B'), { options: ['a', 'b'] })).toEqual([]);
  });

  it('plans nothing when only disabled options sit between the enabled ones, so asking again changes nothing', () => {
    expect(planOptions(options('A', 'Old (disabled)', 'B'), { options: ['A', 'B'] })).toEqual([]);
    expect(planOptions(options('A', 'Old (disabled)', 'B'), { options: ['B', 'A'] })).toEqual([{ do: 'order', options: ['B', 'A', 'Old'] }]);
  });

  it('refuses lists Jira would refuse, before planning anything', () => {
    expect(() => planOptions(options('A'), { options: ['A', 'a'] })).toThrow('"a" is in the list twice (Jira ignores case). Nothing was changed.');
    expect(() => planOptions(options('A'), { options: ['A', ' '] })).toThrow('An option can\'t be empty. Nothing was changed.');
  });
});

const FIELD = 'customfield_10200';
const CONTEXT = { id: 10300, name: 'Default Configuration Scheme for Severity', description: undefined, projects: 'all' as const, issueTypes: 'all' as const, defaultValue: undefined };

/** The add form of Jira 11's "Edit Options" page for field configuration 10601. */
const ADD_PAGE = form('EditCustomFieldOptions!add.jspa', '<input type="text" name="addValue" />'
  + `${hidden('fieldConfigId', 10601)}<input type="hidden" id="selectedParentOptionId" name="selectedParentOptionId" />${hidden('addSelectValue', 'true')}`);

const defaultsPage = (field: string, chosen: string) => form('EditCustomFieldDefaults.jspa', `${field.replace(`value="${chosen}"`, `value="${chosen}" selected`)}${hidden('fieldConfigId', 10601)}`);
const DEFAULT_SELECT = `<select name="${FIELD}" id="${FIELD}"><option value="-1">None</option><option value="10501">High</option><option value="10502">Low</option></select>`;

/** A Jira whose options and default change as its "Edit Options" and "Set Default" pages are used; the REST API reads the same options. */
function fakeJira(stored: StoredOption[], defaultField = DEFAULT_SELECT) {
  let next = 10600;
  let chosen = '-1';
  jest.mocked(contextFor).mockResolvedValue(CONTEXT);
  jest.mocked(readContexts).mockResolvedValue([{ id: 10300, fieldConfigIds: [10601] }]);
  jest.mocked(allOptions).mockImplementation(async () => stored.map((item) => ({ id: item.id, value: item.value, disabled: item.disabled || undefined, childrenIds: undefined })));
  const option = (id: string | undefined) => stored.find((item) => String(item.id) === id) ?? { id: 0, value: '', disabled: false };
  const set = (change: (call: SentCall) => void) => (call: SentCall) => { change(call); return redirect(); };
  const fake = fakePages({
    'GET EditCustomFieldOptions!default.jspa': () => page(ADD_PAGE),
    'POST EditCustomFieldOptions!add.jspa': set((call) => stored.push({ id: next++, value: call.form?.addValue ?? '', disabled: false })),
    'GET EditCustomFieldOptions!edit.jspa': (call) => page(form('EditCustomFieldOptions!update.jspa',
      `<input type="text" name="value" value="${option(paramOf(call, 'selectedValue')).value}">${hidden('fieldConfigId', 10601)}${hidden('selectedValue', paramOf(call, 'selectedValue') ?? '')}`)),
    'POST EditCustomFieldOptions!update.jspa': set((call) => { option(call.form?.selectedValue).value = call.form?.value ?? ''; }),
    'GET EditCustomFieldOptions!disable.jspa': set((call) => { option(paramOf(call, 'selectedValue')).disabled = true; }),
    'GET EditCustomFieldOptions!enable.jspa': set((call) => { option(paramOf(call, 'selectedValue')).disabled = false; }),
    'GET EditCustomFieldOptions!moveToLast.jspa': set((call) => { stored.push(...stored.splice(stored.indexOf(option(paramOf(call, 'selectedValue'))), 1)); }),
    'GET EditCustomFieldDefaults!default.jspa': () => page(defaultsPage(defaultField, chosen)),
    'POST EditCustomFieldDefaults.jspa': set((call) => { chosen = call.form?.[FIELD] ?? ''; }),
  });
  return { ...fake, stored };
}

describe('FieldOptionsAdmin.setOptions', () => {
  it('with dryRun, returns the steps from the options Jira lists without opening any admin page', async () => {
    const { pages, calls } = fakeJira(options('High', 'Low (disabled)'));
    expect(await new FieldOptionsAdmin(pages).setOptions('10200', undefined, { options: ['Low', 'High'] }, true)).toEqual({
      dryRun: true, fieldId: FIELD, context: { id: 10300, name: CONTEXT.name }, changes: 2,
      steps: [{ do: 'enable', option: 'Low' }, { do: 'order', options: ['Low', 'High'] }],
      options: [{ id: 10501, value: 'High', disabled: false }, { id: 10502, value: 'Low', disabled: true }],
    });
    expect(calls).toEqual([]);
  });

  it('renames, adds, disables and orders options one by one on the field configuration\'s pages, keeping their ids', async () => {
    const { pages, writes, stored } = fakeJira(options('High', 'Low'));
    const result = await new FieldOptionsAdmin(pages).setOptions(FIELD, 10300, { rename: { Low: 'Minor' }, options: ['Critical', 'High'] });
    expect(result).toMatchObject({ done: true, changes: 4 });
    expect(writes().map((call) => [call.path, call.form])).toEqual([
      ['/secure/admin/EditCustomFieldOptions!update.jspa', { value: 'Minor', fieldConfigId: '10601', selectedValue: '10502', atl_token: 't1' }],
      ['/secure/admin/EditCustomFieldOptions!add.jspa', { addValue: 'Critical', fieldConfigId: '10601', selectedParentOptionId: '', addSelectValue: 'true', atl_token: 't1' }],
      ['/secure/admin/EditCustomFieldOptions!disable.jspa?fieldConfigId=10601&selectedValue=10502&atl_token=tok', undefined],
      ...[10600, 10501, 10502].map((id) => [`/secure/admin/EditCustomFieldOptions!moveToLast.jspa?fieldConfigId=10601&selectedValue=${id}&atl_token=tok`, undefined]),
    ]);
    expect(stored).toEqual([{ id: 10600, value: 'Critical', disabled: false }, { id: 10501, value: 'High', disabled: false }, { id: 10502, value: 'Minor', disabled: true }]);
  });
});

describe('FieldOptionsAdmin.setDefault', () => {
  it('chooses the option on the "Set Default" form, in the select named by the field\'s key, and reads it back', async () => {
    const { pages, writes } = fakeJira(options('High', 'Low'));
    expect(await new FieldOptionsAdmin(pages).setDefault('10200', undefined, 'Low')).toEqual({
      done: true, fieldId: FIELD, context: { id: 10300, name: CONTEXT.name }, default: { id: '10502', value: 'Low' },
    });
    expect(writes()).toEqual([{ method: 'POST', path: '/secure/admin/EditCustomFieldDefaults.jspa', form: { [FIELD]: '10502', fieldConfigId: '10601', atl_token: 't1' } }]);
  });

  it('takes the default away with -1', async () => {
    const { pages, writes } = fakeJira(options('High', 'Low'));
    expect(await new FieldOptionsAdmin(pages).setDefault(FIELD, 10300, null)).toMatchObject({ default: null });
    expect(writes()[0].form).toMatchObject({ [FIELD]: '-1' });
  });

  it('refuses an option the form doesn\'t offer, or a field that isn\'t single choice, sending nothing', async () => {
    const select = fakeJira(options('High', 'Low'));
    await expect(new FieldOptionsAdmin(select.pages).setDefault(FIELD, undefined, 'Medium')).rejects.toThrow('Jira offers no option "Medium" here.');
    const text = fakeJira(options('High'), `<input type="text" name="${FIELD}" value="">`);
    await expect(new FieldOptionsAdmin(text.pages).setDefault(FIELD, undefined, 'High')).rejects.toThrow(`${FIELD} isn't a single-choice field (select or radio buttons)`);
    expect([...select.writes(), ...text.writes()]).toEqual([]);
  });
});
