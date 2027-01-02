import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { COMALA_PUBLISHING_CATALOG } from '../../apps/comalapublishing/catalog.js';
import { registerComalaPublishingReadTools } from '../../apps/comalapublishing/read-tools.js';
import {
  DRAFT_ANSWER, DRAFT_REPORT, PAGE_ANSWERS, PAGE_INFO, PUBLIC_ANSWER, PUBLIC_REPORT, SEARCH, SETTINGS, SETTINGS_ANSWER,
  SHOWN_CONTENT, SHOWN_SPACES, SPACE, SPACE_INFO, type RequestOptions,
} from './comalapublishing-fixtures.js';

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

const failure = (status: number, body?: unknown) => Object.assign(new Error('Failed'), { status, body });
const TITLES_CQL = /^space = "([^"]+)" AND type in \(page, blogpost\) AND title in \((.+)\)$/;

function titlesIn(list: string): string[] {
  return [...list.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((match) => match[1].replace(/\\(.)/g, '$1'));
}

function search(cql: string) {
  const byId = /^id in \(([\d,]+)\)$/.exec(cql);
  const byTitle = TITLES_CQL.exec(cql);
  let found: typeof SHOWN_CONTENT = [];
  if (byId) found = SHOWN_CONTENT.filter((content) => byId[1].split(',').includes(content.id));
  if (byTitle) {
    const titles = titlesIn(byTitle[2]).map((title) => title.toLowerCase());
    found = SHOWN_CONTENT.filter((content) => content.space.key === byTitle[1]
      && titles.includes(content.title.toLowerCase()));
  }
  if (!byId && !byTitle) throw new Error(`Unexpected CQL ${cql}`);
  return { results: found.map((content) => ({ content })), totalSize: found.length };
}

function appAnswer(options: RequestOptions): unknown {
  const key = String(options.path?.spaceKey);
  switch (options.url) {
    case SPACE_INFO: return { draft: key !== 'PUB', watermark: key === 'DOCS' };
    case SETTINGS: return key === 'DOCS' ? SETTINGS_ANSWER : { publishSpaceData: { publicSpace: 'SECRET' } };
    case PAGE_INFO: return PAGE_ANSWERS[String(options.path?.pageId)];
    case DRAFT_REPORT: return DRAFT_ANSWER;
    case PUBLIC_REPORT: return PUBLIC_ANSWER;
    default: throw new Error(`Unexpected request to ${options.url}`);
  }
}

function routeRequests() {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (options.url === SPACE) {
      if (!SHOWN_SPACES.includes(String(options.path?.spaceKey))) throw failure(404);
      return { key: options.path?.spaceKey };
    }
    if (options.url === SEARCH) return search(String(options.query?.cql));
    return appAnswer(options);
  });
}

/** Answers the next request to `url` with `outcome`, and the rest as usual. */
function answerOnce(url: string, outcome: () => unknown) {
  const usual = mockedRequest.getMockImplementation();
  let used = false;
  mockedRequest.mockImplementation(async (config: unknown, options: RequestOptions) => {
    if (options.url === url && !used) {
      used = true;
      return outcome();
    }
    return usual?.(config, options);
  });
}

const sent = () => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions);
const sentTo = (url: string) => sent().filter((options) => options.url === url);
const sentToApp = () => sent().filter((options) => options.url.startsWith('/rest/adhocpublishing')
  || options.url.startsWith('/rest/publishingreport'));
const titleSearches = () => sentTo(SEARCH).map((options) => String(options.query?.cql))
  .filter((cql) => TITLES_CQL.test(cql));

function setup() {
  const recorder = createRecordingRegistrar();
  registerComalaPublishingReadTools(recorder.registrar, {
    instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

const BY_ANA = { by: 'Ana Lopez' };

describe('Comala Publishing tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(COMALA_PUBLISHING_CATALOG.tools).sort());
    expect(Object.values(COMALA_PUBLISHING_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(COMALA_PUBLISHING_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('reads a draft space\'s public space and settings by name, once Confluence shows both spaces', async () => {
    routeRequests();

    const result = await setup().callJson('comalapublishing_getSpacePublishing', { spaceKey: 'DOCS' });

    expect(result.data).toEqual({
      spaceKey: 'DOCS', draft: true, watermark: true, publicSpace: 'PUB', lastPublished: '2027-01-01T09:00:00.000Z',
      syncLabel: 'publish-me', copiedProperties: ['page-status'],
      settings: {
        on: [
          'Copy pages', 'Copy labels', 'Delete public space content that is not in the draft space', 'Draft watermark',
        ],
        off: ['Copy blog posts', 'Copy page restrictions'],
      },
    });
    expect(sentTo(SPACE).map((options) => options.path?.spaceKey)).toEqual(['DOCS', 'PUB']);
    expect(JSON.stringify(result.data)).not.toContain('Admins only');
    expect(sentToApp().every((options) => options.method === 'GET')).toBe(true);
  });

  it('leaves out a public space Confluence doesn\'t show, and explains settings it refuses', async () => {
    routeRequests();
    const hidden = await setup().callJson('comalapublishing_getSpacePublishing', { spaceKey: 'OTHER' });
    answerOnce(SETTINGS, () => { throw failure(403, 'publishing.space-publishing.not-allowed'); });
    const refused = await setup().callJson('comalapublishing_getSpacePublishing', { spaceKey: 'DOCS' });

    expect(hidden.data).toEqual({
      spaceKey: 'OTHER', draft: true, watermark: false, note: 'It publishes to a space you may not see.',
    });
    expect(JSON.stringify(hidden.data)).not.toContain('SECRET');
    expect(refused.data).toEqual({
      spaceKey: 'DOCS', draft: true, watermark: true,
      note: expect.stringContaining('Its publishing settings aren\'t shown: They need space administrator permission'),
    });
    expect(JSON.stringify(refused.data)).not.toContain('not-allowed');
  });

  it('says a space that doesn\'t publish isn\'t a draft space, and asks nothing about a hidden space', async () => {
    routeRequests();

    const plain = await setup().callJson('comalapublishing_getSpacePublishing', { spaceKey: 'PUB' });
    const hidden = await setup().callJson('comalapublishing_getSpacePublishing', { spaceKey: 'HIDDEN' });

    expect(plain.data).toEqual({ spaceKey: 'PUB', draft: false, note: expect.stringContaining('doesn\'t publish') });
    expect(sentTo(SETTINGS)).toEqual([]);
    expect(hidden.error).toContain('Space HIDDEN was not found (404), or you may not see it.');
    expect(sentToApp().map((options) => options.path?.spaceKey)).toEqual(['PUB']);
  });

  it('reads a draft page and its published copy, each with the other side of the link', async () => {
    routeRequests();

    const draft = await setup().callJson('comalapublishing_getPagePublishing', { pageId: '100' });
    const published = await setup().callJson('comalapublishing_getPagePublishing', { pageId: '200' });
    const unpublished = await setup().callJson('comalapublishing_getPagePublishing', { pageId: '101' });
    const neither = await setup().callJson('comalapublishing_getPagePublishing', { pageId: '201' });

    expect(draft.data).toEqual({
      pageId: '100', title: 'Install guide', type: 'page', space: 'DOCS', role: 'draft',
      draft: {
        syncState: 'out of sync', publicSpace: 'PUB', publicSpaceName: 'Product docs', publishedPageId: '200',
        canPublish: true, watermark: true,
      },
    });
    expect(published.data).toEqual({
      pageId: '200', title: 'Install guide', type: 'page', space: 'PUB', role: 'published',
      published: { syncState: 'out of sync', draftSpace: 'DOCS', draftPageId: '100' },
    });
    expect(unpublished.data).toMatchObject({
      role: 'draft', draft: { syncState: 'never published', publicSpace: 'PUB', canPublish: false, watermark: false },
    });
    expect(neither.data).toEqual({
      pageId: '201', title: 'Old FAQ', type: 'page', space: 'PUB', role: 'neither',
      note: expect.stringContaining('gives no publishing details'),
    });
  });

  it('leaves out the other side of a link in a hidden page or space, and refuses a hidden page', async () => {
    routeRequests();

    const hiddenCopy = await setup().callJson('comalapublishing_getPagePublishing', { pageId: '103' });
    const hiddenSpace = await setup().callJson('comalapublishing_getPagePublishing', { pageId: '300' });
    const hiddenPage = await setup().callJson('comalapublishing_getPagePublishing', { pageId: '999' });

    const note = 'The other side of this page\'s link is in a space or page you may not see, so it is left out.';
    expect(hiddenCopy.data).toMatchObject({ pageId: '103', role: 'draft', draft: { note } });
    expect(hiddenSpace.data).toMatchObject({ pageId: '300', role: 'draft', draft: { note } });
    expect(JSON.stringify([hiddenCopy.data, hiddenSpace.data])).not.toMatch(/999|SECRET|Secret space|400/);
    expect(hiddenPage.error).toContain('Page 999 was not found (404), or you may not see it.');
    expect(sentTo(PAGE_INFO).map((options) => options.path?.pageId)).toEqual(['103', '300']);
  });

  it('lists the draft changes the caller may see, by the id a link gives or the title, counting the rest', async () => {
    routeRequests();

    const result = await setup().callJson('comalapublishing_listDraftChanges', { spaceKey: 'DOCS', limit: 10 });

    expect(sentTo(DRAFT_REPORT)[0]).toMatchObject({
      method: 'GET', path: { spaceKey: 'DOCS' }, query: { index: 0, limit: 10 },
    });
    expect(titleSearches()).toEqual(['space = "DOCS" AND type in (page, blogpost) AND title in ("Install guide", '
      + '"Release \\"4.2\\" notes", "Launch day", "Board minutes")']);
    expect(result.data).toEqual({
      spaceKey: 'DOCS', publicSpace: 'PUB', start: 0, pagesInSpace: 350, nextStart: 200, done: false,
      pages: [
        {
          pageId: '100', title: 'Install guide', version: 7, changes: [
            { change: 'content changed', ...BY_ANA, at: '2027-01-01 09:30' },
            { attachment: 'setup.pdf', attachmentVersion: 2, change: 'added', ...BY_ANA, at: '2027-01-01 09:31' },
          ],
        },
        {
          pageId: '101', title: 'Release "4.2" notes', version: 3,
          changes: [{ change: 'labels changed', ...BY_ANA, at: '2027-01-01 10:00' }],
        },
        {
          pageId: '102', title: 'Launch day', type: 'blogpost', version: 1,
          changes: [{ change: 'new, never published', ...BY_ANA, at: '2026-12-30 08:00' }],
        },
        {
          pageId: '103', title: 'Pricing?', version: 4,
          changes: [{
            change: 'no Comala Document Management final state version to publish', ...BY_ANA, at: '2026-12-31 17:00',
          }],
        },
      ],
      hidden: 2,
      note: expect.stringContaining('counted, not named'),
    });
    expect(JSON.stringify(result.data))
      .not.toMatch(/ana\.lopez|userPicture|\/download\/|Board minutes|Chief Finance|Elsewhere/);
  });

  it('says when the draft report has checked the whole space, and asks with the server page size', async () => {
    routeRequests();
    answerOnce(DRAFT_REPORT, () => ({ nextIndex: 350, spaceSize: 350, results: [] }));

    const result = await setup().callJson('comalapublishing_listDraftChanges', { spaceKey: 'DOCS', start: 200 });

    expect(sentTo(DRAFT_REPORT)[0].query).toEqual({ index: 200, limit: 25 });
    expect(result.data).toEqual({
      spaceKey: 'DOCS', publicSpace: 'PUB', start: 200, pagesInSpace: 350, done: true, pages: [],
    });
    expect(sentTo(SEARCH)).toEqual([]);
  });

  it('asks for no report when the public space is one the caller may not see', async () => {
    routeRequests();

    const result = await setup().callJson('comalapublishing_listDraftChanges', { spaceKey: 'OTHER' });

    expect(result.error).toContain('Space OTHER publishes to a space you may not see, so its changes aren\'t listed.');
    expect(sentTo(DRAFT_REPORT)).toEqual([]);
  });

  it('lists the public space\'s pages out of sync or to be deleted, a page at a time, counting others', async () => {
    routeRequests();

    const first = await setup().callJson('comalapublishing_listPublicSpaceChanges', { spaceKey: 'DOCS', limit: 2 });
    const second = await setup().callJson('comalapublishing_listPublicSpaceChanges', { spaceKey: 'DOCS', start: 2 });

    expect(first.data).toEqual({
      spaceKey: 'DOCS', publicSpace: 'PUB', total: 3, start: 0, nextStart: 2,
      pages: [
        { pageId: '201', title: 'Old FAQ', version: 5, changes: [{ change: 'to be deleted' }] },
        {
          pageId: '200', title: 'Install guide', version: 8, changes: [{ change: 'out of sync with the draft space' }],
        },
      ],
    });
    expect(second.data).toEqual({
      spaceKey: 'DOCS', publicSpace: 'PUB', total: 3, start: 2, pages: [], hidden: 1,
      note: expect.stringContaining('counted, not named'),
    });
    expect(titleSearches()).toEqual([
      'space = "PUB" AND type in (page, blogpost) AND title in ("Old FAQ", "Install guide")',
      'space = "PUB" AND type in (page, blogpost) AND title in ("Salaries")',
    ]);
    expect(JSON.stringify(second.data)).not.toContain('Salaries');
  });

  it('finds long titles with several searches, each short enough for a request line', async () => {
    routeRequests();
    const long = (index: number) => `${'Chapter '.repeat(20)}${index}`;
    const results = Array.from({ length: 40 }, (_, index) => ({
      pageName: long(index), pageLink: `/display/PUB/Chapter-${index}`, version: 1, changes: [{ type: 'DELETE' }],
    }));
    answerOnce(PUBLIC_REPORT, () => ({ results }));

    const result = await setup().callJson('comalapublishing_listPublicSpaceChanges', { spaceKey: 'DOCS', limit: 40 });

    const searches = titleSearches();
    expect(searches.length).toBeGreaterThan(1);
    expect(searches.every((cql) => cql.length < 1700)).toBe(true);
    expect(searches.flatMap((cql) => titlesIn(TITLES_CQL.exec(cql)?.[2] ?? '')))
      .toEqual(results.map((page) => page.pageName));
    expect(result.data).toMatchObject({ total: 40, pages: [], hidden: 40 });
  });

  it('reads an empty public space report, which the app answers with no content', async () => {
    routeRequests();
    answerOnce(PUBLIC_REPORT, () => undefined);

    const result = await setup().callJson('comalapublishing_listPublicSpaceChanges', { spaceKey: 'DOCS' });

    expect(result.data).toEqual({ spaceKey: 'DOCS', publicSpace: 'PUB', total: 0, start: 0, pages: [] });
  });

  it('explains the app\'s failures plainly, without its error bodies', async () => {
    routeRequests();
    answerOnce(DRAFT_REPORT, () => {
      throw failure(400, { message: 'The DOCS Space is being published by another user' });
    });
    const busy = await setup().callJson('comalapublishing_listDraftChanges', { spaceKey: 'DOCS' });
    answerOnce(PUBLIC_REPORT, () => { throw failure(500, { message: 'Internal Server Error. Check Logs.' }); });
    const broken = await setup().callJson('comalapublishing_listPublicSpaceChanges', { spaceKey: 'DOCS' });

    expect(busy.error).toContain('Comala Publishing couldn\'t answer about space DOCS\'s changes (400)');
    expect(broken.error)
      .toContain('Comala Publishing failed while answering about space DOCS\'s public space changes (500).');
    expect(JSON.stringify([busy, broken])).not.toMatch(/another user|Check Logs/);
  });
});
