import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import {
  BASELINE, BASELINES, JIRA_ROUTES, SEARCH, USER, calls, routeRequests, setup,
} from './easerequirements-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

/*
 * REQ has two baselines, Release 1, taken and signed by Jane Doe, and one ghost took that failed. The app also gives
 * one of another project. Release 1 froze REQ-1, SEC-4, which Jira doesn't show the caller now, and an issue since
 * deleted, which has no id.
 */
const CREATED = Date.UTC(2026, 11, 1, 9, 30);
const LIST = [
  {
    id: 17, name: 'Release 1', description: '<p>Frozen for <i>audit</i></p>', prjKey: 'REQ', prjName: 'Requirements',
    created: CREATED, createdDate: '01/Dec/26', userId: 'jdoe', status: 'CREATED', isBaselineSigned: true,
    url: 'https://jira.example.com/baseline/17',
  },
  {
    id: 15, name: 'via rest', description: '', prjKey: 'REQ', created: CREATED, userId: 'ghost',
    status: 'CREATION_FAILED',
  },
  { id: 9, name: 'Other project', prjKey: 'OTHER', created: CREATED, userId: 'jdoe', status: 'CREATED' },
];
const field = (id: string, name: string, values: string[]) => ({ id, name, values, valueString: values.join(', ') });
const CONTENT = {
  id: 17, name: 'Release 1',
  issues: [
    {
      id: 20001, key: 'REQ-1', summary: 'Sign in (then)', issueTypeName: 'Requirement', revision: '3', valid: true,
      url: 'https://jira.example.com/browse/REQ-1',
      fields: [
        field('summary', 'Summary', ['Sign in (then)']), field('issuetype', 'Issue Type', ['Requirement']),
        field('status', 'Status', ['Open']), field('reporter', 'Reporter', ['jdoe']),
        field('assignee', 'Assignee', ['jdoe']), field('customfield_10100', 'Approver', ['jdoe']),
        field('description', 'Description', ['<p>Users <b>sign in</b> with SSO</p>']),
        field('path', 'Path', ['Sign-in']), field('labels', 'Labels', ['auth', 'web']),
        field('issuekey', 'Key', ['REQ-1']),
      ],
    },
    {
      id: 40004, key: 'SEC-4', summary: 'Secret', issueTypeName: 'Requirement',
      fields: [field('summary', 'Summary', ['Secret']), field('customfield_10200', 'Clearance code', ['X1'])],
    },
    { key: 'GONE-1', summary: 'Deleted since', fields: [] },
  ],
};

const ROUTES = { ...JIRA_ROUTES, [BASELINES]: LIST, [BASELINE]: CONTENT };

describe('easeRequirements baseline tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('lists a project\'s baselines with who took each by display name, leaving out another project\'s', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('easereq_listBaselines', { projectKey: 'req' });

    expect(data).toEqual({
      projectKey: 'REQ', baselinesHidden: 1,
      baselines: [
        {
          baselineId: '17', name: 'Release 1', description: 'Frozen for audit', created: '2026-12-01T09:30:00.000Z',
          createdBy: 'Jane Doe', status: 'CREATED', signed: true,
        },
        { baselineId: '15', name: 'via rest', created: '2026-12-01T09:30:00.000Z', status: 'CREATION_FAILED' },
      ],
    });
    expect(calls(BASELINES)[0][1].path).toEqual({ prjKey: 'REQ' });
    expect(JSON.stringify(data)).not.toMatch(/jdoe|ghost|jane@|Other project|example\.com/);
  });

  it('reads a baseline\'s issues Jira shows the caller now, with fields that name no person', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('easereq_getBaseline', { projectKey: 'REQ', baselineId: '17' });

    expect(data).toEqual({
      projectKey: 'REQ', baselineId: '17', name: 'Release 1', description: 'Frozen for audit',
      created: '2026-12-01T09:30:00.000Z', createdBy: 'Jane Doe', status: 'CREATED', signed: true,
      total: 3, startAt: 0, issuesHidden: 2, fieldsLeftOut: ['Reporter', 'Assignee', 'Approver'],
      issues: [{
        issueKey: 'REQ-1', summary: 'Sign in (then)', issueType: 'Requirement', revision: '3',
        fields: {
          Summary: 'Sign in (then)', 'Issue Type': 'Requirement', Status: 'Open',
          Description: 'Users sign in with SSO', Path: 'Sign-in', Labels: ['auth', 'web'],
        },
      }],
    });
    expect(calls(BASELINE)[0][1].path).toEqual({ id: '17' });
    expect(calls(SEARCH)[0][1].body).toMatchObject({ jql: 'id in (20001, 40004)' });
    expect(JSON.stringify(data)).not.toMatch(/jdoe|SEC-4|Secret|Clearance|GONE-1|Deleted|example\.com/);
  });

  it('reads a baseline a page at a time', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('easereq_getBaseline', {
      projectKey: 'REQ', baselineId: '17', startAt: 1, maxResults: 1,
    });

    expect(data).toMatchObject({ total: 3, startAt: 1, issues: [], issuesHidden: 1, nextStartAt: 2 });
    expect(data).not.toHaveProperty('fieldsLeftOut');
  });

  it('reads only a baseline the project\'s own list gives the caller', async () => {
    routeRequests(ROUTES);

    expect((await setup().callJson('easereq_getBaseline', { projectKey: 'REQ', baselineId: '9' })).error)
      .toContain('Project REQ has no baseline 9 you may see');
    expect((await setup().callJson('easereq_getBaseline', { projectKey: 'ADM', baselineId: '17' })).error)
      .toContain('Project ADM was not found, or you may not browse it.');
    expect(calls(BASELINE)).toHaveLength(0);
    expect(calls(USER)).toHaveLength(0);
  });
});
