/* Answers shaped as Comala Publishing 5.0.5's beans and Confluence's own APIs give them, for the tools' tests. */

export interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

export const SPACE_INFO = '/rest/adhocpublishing/1/publishing/space/{spaceKey}';
export const SETTINGS = '/rest/adhocpublishing/1/publishing/publish/space/{spaceKey}';
export const PAGE_INFO = '/rest/adhocpublishing/1/publishing/{pageId}';
export const DRAFT_REPORT = '/rest/publishingreport/1/space/{spaceKey}/draft';
export const PUBLIC_REPORT = '/rest/publishingreport/1/space/{spaceKey}/public';
export const SPACE = '/rest/api/space/{spaceKey}';
export const SEARCH = '/rest/api/search';

/** The spaces Confluence shows the caller. */
export const SHOWN_SPACES = ['DOCS', 'PUB', 'OTHER'];

/** The pages and blog posts Confluence's search finds for the caller. */
export const SHOWN_CONTENT = [
  { id: '100', type: 'page', title: 'Install guide', space: { key: 'DOCS' } },
  { id: '101', type: 'page', title: 'Release "4.2" notes', space: { key: 'DOCS' } },
  { id: '102', type: 'blogpost', title: 'Launch day', space: { key: 'DOCS' } },
  { id: '103', type: 'page', title: 'Pricing?', space: { key: 'DOCS' } },
  { id: '200', type: 'page', title: 'Install guide', space: { key: 'PUB' } },
  { id: '201', type: 'page', title: 'Old FAQ', space: { key: 'PUB' } },
  { id: '300', type: 'page', title: 'Elsewhere', space: { key: 'OTHER' } },
];

export const SETTINGS_ANSWER = {
  publishSpaceData: {
    settings: {
      copyPagesOpt: true, copyBlogPostsOpt: false, copyLabelsOpt: true, deleteTargetPagesOpt: true,
      draftWatermarkOpt: true, copyPageRestrictionsOpt: false,
    },
    targetSpaces: [{ spaceKey: 'PUB', spaceName: 'Product docs' }, { spaceKey: 'ADMIN', spaceName: 'Admins only' }],
    publicSpace: 'PUB',
    lastSync: 1798794000000,
    contentPropertiesToCopy: ['page-status', ''],
    scaffoldingApp: false,
    comalaDocumentManagementApp: true,
    syncLabel: 'publish-me',
  },
};

const PERSON = { userName: 'ana.lopez', displayName: 'Ana Lopez', userPicture: '/download/attachments/9/ana.png' };

export const DRAFT_ANSWER = {
  nextIndex: 200,
  spaceSize: 350,
  results: [
    {
      pageName: 'Install guide', pageLink: '/confluence/display/DOCS/Install+guide', version: 7,
      changes: [
        { type: 'UPDATE', ...PERSON, date: '2027-01-01 09:30' },
        { type: 'ADD', attachmentName: 'setup.pdf', attachmentVersion: 2, ...PERSON, date: '2027-01-01 09:31' },
      ],
    },
    {
      pageName: 'Release "4.2" notes', pageLink: '/confluence/display/DOCS/Release+%224.2%22+notes', version: 3,
      changes: [{ type: 'publishingReportPageChange' }, { type: 'LABELS_UPDATE', ...PERSON, date: '2027-01-01 10:00' }],
    },
    {
      pageName: 'Launch day', pageLink: '/confluence/display/DOCS/2026/12/30/Launch+day', version: 1,
      changes: [{ type: 'ADD', ...PERSON, date: '2026-12-30 08:00' }],
    },
    {
      pageName: 'Pricing?', pageLink: '/confluence/pages/viewpage.action?pageId=103', version: 4,
      changes: [{ type: 'AWP_UNPUBLISHABLE', ...PERSON, date: '2026-12-31 17:00' }],
    },
    {
      pageName: 'Board minutes', pageLink: '/confluence/display/DOCS/Board+minutes', version: 9,
      changes: [{ type: 'UPDATE', userName: 'cfo', displayName: 'Chief Finance', date: '2026-12-29 12:00' }],
    },
    {
      pageName: 'Elsewhere', pageLink: '/confluence/pages/viewpage.action?pageId=300', version: 2,
      changes: [{ type: 'UPDATE', ...PERSON, date: '2026-12-29 12:00' }],
    },
  ],
};

export const PUBLIC_ANSWER = {
  results: [
    { pageName: 'Old FAQ', pageLink: '/confluence/display/PUB/Old+FAQ', version: 5, changes: [{ type: 'DELETE' }] },
    {
      pageName: 'Install guide', pageLink: '/confluence/display/PUB/Install+guide', version: 8,
      changes: [{ type: 'OUT_OF_SYNC' }],
    },
    { pageName: 'Salaries', pageLink: '/confluence/display/PUB/Salaries', version: 2, changes: [{ type: 'DELETE' }] },
  ],
};

export const PAGE_ANSWERS: Record<string, unknown> = {
  100: {
    draftPageInfo: {
      syncState: 'unsynchronised', publishSpace: 'PUB', publishSpaceName: 'Product docs', publishedPageId: 200,
      canPublish: true, watermark: true, displayLozenge: true,
    },
  },
  101: {
    draftPageInfo: { syncState: 'new', publishSpace: 'PUB', publishSpaceName: 'Product docs', canPublish: false },
  },
  103: {
    draftPageInfo: {
      syncState: 'synchronised', publishSpace: 'PUB', publishSpaceName: 'Product docs', publishedPageId: 999,
      canPublish: true,
    },
  },
  200: { publishedPageInfo: { syncState: 'unsynchronised', draftSpace: 'DOCS', draftPageId: 100 } },
  201: {},
  300: {
    draftPageInfo: {
      syncState: 'synchronised', publishSpace: 'SECRET', publishSpaceName: 'Secret space', publishedPageId: 400,
    },
  },
};
