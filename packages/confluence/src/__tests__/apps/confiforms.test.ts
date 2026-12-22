import { CONFIFORMS_CATALOG } from '../../apps/confiforms/catalog.js';
import {
  ANA_KEY, CONTENT, CURRENT, DEFINITION, ENTRY, ENTRY_ID, failure, FIELDS, FILTERED, GET_ENTRY, LEAVE, macro,
  mockedRequest, PAGES, routeRequests, SEARCH, SEARCH_ENTRIES, sentTo, sentToApp, setup, USER, type RequestOptions,
} from './confiforms-fixtures.js';

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

describe('ConfiForms tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(CONFIFORMS_CATALOG.tools).sort());
    expect(Object.values(CONFIFORMS_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(CONFIFORMS_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('finds the pages that define a form with Confluence\'s search, escaping the title', async () => {
    routeRequests();

    const result = await setup().callJson('confiforms_findPages', { spaceKey: 'HR', title: 'Leave "2027"' });

    const cql = 'macro = "confiform" AND type in (page, blogpost) AND space = "HR" AND title ~ "Leave \\"2027\\""'
      + ' order by lastmodified desc';
    expect(sentTo(SEARCH)[0]).toMatchObject({ method: 'GET', query: { cql, limit: '1', start: '0' } });
    expect(result.data).toEqual({ cql, start: 0, total: 0 });
  });

  it('lists the forms the page defines with their settings, without views or the people a form names', async () => {
    routeRequests();

    const result = await setup().callJson('confiforms_listPageForms', { pageId: '100' });

    expect(sentTo(CONTENT)[0]).toMatchObject({ path: { id: '100' }, query: { expand: 'body.storage,space' } });
    expect(result.data).toEqual({
      pageId: '100', title: 'Leave', type: 'page', space: 'HR',
      forms: [
        {
          formName: 'leave', title: 'Request leave', ownEntriesOnly: true, exportAllowed: true, extraFormAdmins: true,
        },
        { formName: 'feedback', exportAllowed: false, locked: true, maxEntries: 20 },
      ],
    });
    expect(JSON.stringify(result.data)).not.toMatch(/hr-team|ana\.lopez|salaries/);
    expect(sentToApp()).toEqual([]);
  });

  it('asks the app nothing about a hidden page, content that isn\'t a page, or a form the page lacks', async () => {
    routeRequests();

    const hidden = await setup().callJson('confiforms_searchEntries', { pageId: '999', formName: 'leave' });
    const comment = await setup().callJson('confiforms_getFormFields', { pageId: '900', formName: 'leave' });
    const view = await setup().callJson('confiforms_searchEntries', { pageId: '100', formName: 'salaries' });

    expect(hidden.error).toContain('Page 999 was not found (404), or you may not see it.');
    expect(comment.error).toContain('Page 900 is not a page or blog post.');
    expect(view.error).toContain('Page 100 defines no form named "salaries". Its forms are: leave, feedback.');
    expect(sentToApp()).toEqual([]);
  });

  it('reads a form\'s fields and which the entry tools leave out, without SQL, URLs or restricted names', async () => {
    routeRequests();

    const result = await setup().callJson('confiforms_getFormFields', { pageId: '100', formName: 'leave' });

    expect(sentTo(DEFINITION)[0]).toMatchObject({ method: 'GET', path: { pageId: '100', formName: 'leave' } });
    expect(sentTo(CONTENT).map((options) => options.path?.id)).toEqual(['100', '200', '300']);
    const fields = result.data.fields as Array<Record<string, unknown>>;
    expect(result.data.form).toMatchObject({ formName: 'leave', ownEntriesOnly: true });
    expect(fields[0]).toEqual({
      name: 'reason', label: 'Reason', type: 'textarea', description: 'Why you need it', required: true,
    });
    expect(fields[1]).toEqual({
      name: 'kind', label: 'Kind', type: 'select', options: ['Annual', 'Sick'], viewRestricted: true,
    });
    expect(fields.find((field) => field.name === 'secret'))
      .toMatchObject({ leftOutOfEntries: 'it holds credentials or files' });
    expect(fields.find((field) => field.name === 'contact'))
      .toMatchObject({ leftOutOfEntries: 'it looks like it holds email addresses' });
    expect(fields.find((field) => field.name === 'office')).toMatchObject({ options: ['Berlin'] });
    expect(fields.find((field) => field.name === 'budget')).toEqual({
      name: 'budget', label: 'Budget line', type: 'select',
      leftOutOfEntries: 'its options come from a form on a page you may not see',
    });
    expect(fields.find((field) => field.name === 'save')).toMatchObject({ leftOutOfEntries: 'it holds no data' });
    expect(JSON.stringify(result.data)).not.toMatch(/select 1|https:\/\/x|hr-team|bob|Secret line/);
  });

  it('searches entries as the app shows them, naming people by display name and pages the caller may see', async () => {
    routeRequests();

    const result = await setup().callJson('confiforms_searchEntries', {
      pageId: '100', formName: 'leave', sort: 'created DESC', startAt: 5,
    });

    expect(sentTo(SEARCH_ENTRIES)[0]).toMatchObject({
      method: 'GET', path: { pageId: '100', formName: 'leave' }, query: { limit: 2, startAt: 5, sort: 'created DESC' },
    });
    expect(sentTo(USER).map((options) => options.query?.username).sort()).toEqual(['ana.lopez', 'bob.marsh', 'ghost']);
    expect(result.data).toMatchObject({ pageId: '100', formName: 'leave', startAt: 5, more: true, pagesHidden: 1 });
    expect(result.data.entries).toEqual([{
      id: ENTRY_ID, recordId: 7, created: new Date(1798000000000).toISOString(), createdBy: 'Ana Lopez',
      ownedBy: ['Ana Lopez'],
      values: {
        reason: 'Family wedding', kind: 'Annual', from: new Date(1798502400000).toISOString(), approver: ['Bob Marsh'],
        backups: ['Bob Marsh'], related: ['Office list'], office: 'Berlin',
      },
    }]);
    expect(result.data.peopleNotNamed).toBe(2);
    expect(result.data.fieldsLeftOut.map((field: { field: string }) => field.field))
      .toEqual(['secret', 'contact', 'proof', 'budget']);
    const text = JSON.stringify(result.data);
    for (const secret of ['ana.lopez', 'bob.marsh', 'example.com', '4321', 'scan.pdf', 'Secret line', 'Budget 2027',
      'not in the definition', 'ff8080817a']) {
      expect(text).not.toContain(secret);
    }
  });

  it('sends a filter on fields the tools read in the path, and refuses others, paths or placeholders', async () => {
    routeRequests();

    const ok = await setup().callJson('confiforms_searchEntries', {
      pageId: '100', formName: 'leave', filter: 'kind:a AND (ownedBy:ana.lopez OR NOT reason:"to do")',
    });
    const search = (filter: string) => setup().callJson('confiforms_searchEntries', { ...LEAVE, filter });
    const secret = await search('secret:4*');
    const path = await search('office.name:x');
    const placeholder = await setup().callJson('confiforms_searchEntries', {
      pageId: '100', formName: 'leave', filter: 'kind:[entry.budget]',
    });
    const slash = await search('kind:a/b');

    expect(ok.data.filter).toBe('kind:a AND (ownedBy:ana.lopez OR NOT reason:"to do")');
    expect(sentTo(FILTERED)).toHaveLength(1);
    expect(sentTo(FILTERED)[0].path).toMatchObject({ filter: 'kind:a AND (ownedBy:ana.lopez OR NOT reason:"to do")' });
    expect(secret.error).toContain('The filter tests fields you can\'t filter on here: secret.');
    for (const refused of [path, placeholder, slash]) expect(refused.error).toContain('The filter can\'t be read from');
    expect(sentTo(SEARCH_ENTRIES)).toHaveLength(0);
  });

  it('reads one entry by its id from the form on the page', async () => {
    routeRequests();

    const result = await setup().callJson('confiforms_getEntry', { ...LEAVE, entryId: ENTRY_ID });
    await expect(setup().callJson('confiforms_getEntry', { pageId: '100', formName: 'leave', entryId: '../x' }))
      .rejects.toThrow('Expected an entry id');

    expect(sentTo(GET_ENTRY)[0]).toMatchObject({ method: 'GET', path: { ...LEAVE, id: ENTRY_ID } });
    expect(result.data.entry)
      .toMatchObject({ id: ENTRY_ID, createdBy: 'Ana Lopez', values: { reason: 'Family wedding' } });
    expect(sentTo(GET_ENTRY)).toHaveLength(1);
    expect(sentToApp().every((options) => options.method === 'GET')).toBe(true);
  });

  it('explains a missing entry and a refusal from the app', async () => {
    routeRequests();
    mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
      if (options.url === CURRENT) return { username: 'ana.lopez' };
      if (options.url === CONTENT) return PAGES[100];
      if (options.url === DEFINITION) return { fields: FIELDS };
      if (options.url === GET_ENTRY) throw failure(404, 'Not Found');
      throw failure(403, 'Forbidden');
    });

    const missing = await setup().callJson('confiforms_getEntry', { ...LEAVE, entryId: ENTRY_ID });
    const refused = await setup().callJson('confiforms_searchEntries', { pageId: '100', formName: 'feedback' });

    expect(missing.error)
      .toContain(`Entry ${ENTRY_ID} was not found in form "leave" on page 100, or you may not see it.`);
    expect(refused.error).toContain('ConfiForms refused this (403)');
    expect(refused.error).toContain('when the form allows exports');
  });

  it('keeps only the caller\'s own entries, by username or key, when the form shows only their own', async () => {
    const theirs = { ...ENTRY, id: 'theirs', ownedBy: 'carl.ng', createdBy: 'carl.ng', fields: { reason: 'Carl' } };
    const byKey = { ...ENTRY, id: 'by-key', ownedBy: ANA_KEY };
    const created = { ...ENTRY, id: 'created', ownedBy: '', fields: { reason: 'No owner' } };
    routeRequests({ [SEARCH_ENTRIES]: { list: { entry: [ENTRY, theirs, byKey, created] }, total: 4 } });

    const result = await setup().callJson('confiforms_searchEntries', { ...LEAVE, limit: 4 });

    expect(sentTo(CURRENT)).toHaveLength(1);
    expect(result.data.entries.map((entry: { id: string }) => entry.id)).toEqual([ENTRY_ID, 'by-key']);
    expect(result.data).toMatchObject({ entriesHidden: 2 });
    expect(result.data.more).toBeUndefined();
    expect(sentTo(USER).map((options) => options.query?.username)).not.toContain('carl.ng');
    expect(JSON.stringify(result.data)).not.toMatch(/Carl|carl\.ng|theirs|No owner/);
  });

  it('reads another person\'s entry as not found when the form shows people only their own', async () => {
    routeRequests({ [GET_ENTRY]: { list: { entry: { ...ENTRY, ownedBy: 'carl.ng' } }, total: 1 } });

    const result = await setup().callJson('confiforms_getEntry', { ...LEAVE, entryId: ENTRY_ID });

    expect(result.error).toContain(`Entry ${ENTRY_ID} was not found in form "leave", or you may not see it.`);
    expect(JSON.stringify(result)).not.toMatch(/Carl|carl\.ng|wedding/);
  });

  it('doesn\'t ask who the caller is for a form that shows everyone\'s entries', async () => {
    routeRequests({ [SEARCH_ENTRIES]: { list: { entry: [{ ...ENTRY, ownedBy: 'carl.ng' }] }, total: 1 } });

    const result = await setup().callJson('confiforms_searchEntries', { pageId: '100', formName: 'feedback' });

    expect(sentTo(CURRENT)).toHaveLength(0);
    expect(result.data.entries).toHaveLength(1);
    expect(result.data.entriesHidden).toBeUndefined();
  });

  it('sorts only by fields the tools read, refusing others before asking for entries', async () => {
    routeRequests();
    const search = (sort: string) => setup().callJson('confiforms_searchEntries', { ...LEAVE, sort });

    const secret = await search('created DESC, secret ASC');
    const contact = await search('contact');
    const hidden = await search('salary DESC');

    expect(secret.error).toContain('The sort uses fields you can\'t sort on here: secret.');
    expect(contact.error).toContain('The sort uses fields you can\'t sort on here: contact.');
    expect(hidden.error).toContain('The sort uses fields you can\'t sort on here: salary.');
    expect(sentTo(SEARCH_ENTRIES)).toHaveLength(0);
  });
});
