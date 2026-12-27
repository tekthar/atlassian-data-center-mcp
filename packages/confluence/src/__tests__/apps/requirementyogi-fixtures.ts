/*
 * A small Requirement Yogi instance for the tool tests: space REQ, which the caller may see, with page 100 and 101
 * they may see and page 200 they may not; space ENG, with page 300 they may see and 301 they may not; and space HR,
 * which they may not see at all.
 */
export interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

export const BASE = '/rest/reqs/1';
export const SEARCH_REQUIREMENTS = `${BASE}/requirement2/{spaceKey}`;
export const READ_REQUIREMENT = `${BASE}/requirement2/{spaceKey}/{key}`;
export const BASELINES = `${BASE}/baseline/{spaceKey}`;
export const SPACE = '/rest/api/space/{spaceKey}';
export const CQL_SEARCH = '/rest/api/search';

export const USER_KEY = 'ff80808199aa77bb0199aa77bb120000';

const failure = (status: number, statusText: string) => Object.assign(new Error(statusText), { status, statusText });

const SPACES = new Set(['REQ', 'ENG']);

const PAGES: Record<string, { title: string; space: string; type?: string }> = {
  100: { title: 'Login requirements', space: 'REQ' },
  101: { title: 'Design notes', space: 'REQ' },
  102: { title: 'requirements.xlsx', space: 'REQ', type: 'attachment' },
  300: { title: 'Engine requirements', space: 'ENG' },
};

const page = (id: number) =>
  ({ type: 'PageRef', pageId: id, title: `Title of ${id}`, url: `/pages/viewpage.action?pageId=${id}` });

export const REQ_001 = {
  id: 501, key: 'REQ-001', spaceKey: 'REQ', status: 'ACTIVE', baseline: 3,
  htmlExcerpt: '<p>The user <b>must</b> sign in &amp; stay signed in</p>',
  storageData: { data: '<ac:structured-macro ac:name="requirement"/>' },
  formattingCss: '.ry { color: red }', genericUrl: '/requirements/REQ/REQ-001', destinationUrl: '/x',
  origin: page(100),
  references: [page(100), page(101), page(200)],
  tests: { manual: [{ ...page(101), result: 'PASSED' }] },
  issues: [
    { applink: 'b7c1a0e2-applink', issueKey: 'PROJ-12', relationship: 'implements', title: 'Secret summary',
      status: 'Done', url: 'https://jira.example.com/browse/PROJ-12' },
    { applink: 'b7c1a0e2-applink', issueKey: 'not an issue key' },
  ],
  properties: [
    { key: 'Category', value: '<span>Security</span>', type: 'INLINE' },
    { key: 'Owner', storageData: { data: '<p>Ana <i>Lopez</i></p>' }, type: 'INLINE' },
  ],
  dependencies: [
    { key: 'ENG-7', spaceKey: 'ENG', relationship: 'refines', url: '/x' },
    { key: 'ENG-8', spaceKey: 'ENG' },
    { key: 'HR-1', spaceKey: 'HR' },
    { key: 'ENG 9 \'x\'', spaceKey: 'ENG' },
    { key: 'X-1', spaceKey: '../admin' },
  ],
  reverseDependencies: [{ key: 'REQ-002', spaceKey: 'REQ', baseline: 2 }],
};

export const SEARCH_ANSWER = {
  count: 4, offset: 0, limit: 25, aoSql: 'kept by the app',
  results: [
    { key: 'REQ-001', spaceKey: 'REQ', status: 'ACTIVE', htmlExcerpt: '<p>Sign <b>in</b></p>', origin: page(100),
      properties: [{ key: 'Category', value: 'Security' }] },
    { key: 'REQ-002', spaceKey: 'REQ', status: 'ACTIVE', htmlExcerpt: 'Hidden one', origin: page(200) },
    { key: 'REQ-003', spaceKey: 'REQ', status: 'ACTIVE',
      origin: { type: 'ImportedRef', descriptorKey: 'excel', documentId: '102', markerInDocument: 'A3' } },
    { key: 'HR-9', spaceKey: 'HR', status: 'ACTIVE', origin: page(100) },
  ],
};

const DEFINED_IN: Record<string, Record<string, number>> = {
  ENG: { 'ENG-7': 300, 'ENG-8': 301 },
  REQ: { 'REQ-001': 100, 'REQ-002': 200 },
};

/** The app's answer to a search for keys, as the dependency lookups send it. */
function keySearch(spaceKey: string, q: string) {
  const keys = [...q.matchAll(/key = '([^']*)'/g)].map((match) => match[1]);
  const defined = DEFINED_IN[spaceKey] ?? {};
  return { count: keys.length, results: keys.filter((key) => key in defined)
    .map((key) => ({ key, spaceKey, origin: page(defined[key]) })) };
}

export const BASELINE_LIST = [
  { baseline: 3, spaceKey: 'REQ', name: 'Release <b>3</b>', status: 'DONE', pageId: 100, count: 42, pageCount: 5,
    freezeDate: Date.UTC(2026, 11, 1, 9), comment: '<p>Signed off</p>', searchQuery: 'key ~ \'REQ-%\'',
    canonicalUrl: '/x', history: [{ authorKey: USER_KEY, date: 1, status: 'DONE', fields: {} }] },
  { baseline: 2, spaceKey: 'REQ', name: 'Release 2', status: 'IN_CREATION', pageId: 200, count: 40,
    parentBaseline: 1, history: [{ authorKey: USER_KEY, date: 1, status: 'DONE' }] },
];

function appAnswer(options: RequestOptions): unknown {
  const spaceKey = String(options.path?.spaceKey);
  switch (options.url) {
    case SEARCH_REQUIREMENTS: {
      const q = String(options.query?.q ?? '');
      return q.includes('key = ') ? keySearch(spaceKey, q) : SEARCH_ANSWER;
    }
    case READ_REQUIREMENT:
      if (options.path?.key === 'REQ-001') return REQ_001;
      if (options.path?.key === 'REQ-002') return { ...REQ_001, key: 'REQ-002', origin: page(200) };
      if (options.path?.key === 'MOVED-1') return { ...REQ_001, key: 'MOVED-1', spaceKey: 'HR' };
      throw failure(404, 'Not Found');
    case BASELINES: return BASELINE_LIST;
    default: throw new Error(`Unexpected request to ${options.url}`);
  }
}

/** Confluence's search for content by id, finding only the pages the caller may see. */
function contentSearch(cql: string) {
  const ids = /^id in \(([\d,]+)\)$/.exec(cql)?.[1].split(',') ?? [];
  return { results: ids.filter((id) => id in PAGES).map((id) => ({
    content: { id, type: PAGES[id].type ?? 'page', title: PAGES[id].title, space: { key: PAGES[id].space } },
  })) };
}

export function answer(options: RequestOptions): unknown {
  if (options.url === SPACE) {
    if (!SPACES.has(String(options.path?.spaceKey))) throw failure(404, 'Not Found');
    return { key: options.path?.spaceKey };
  }
  if (options.url === CQL_SEARCH) return contentSearch(String(options.query?.cql));
  return appAnswer(options);
}

export { failure };
