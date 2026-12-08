import { createRecordingRegistrar } from '@mcp-dc/common';
import { registerIssueConstantTools } from '../../tools/issue-constants.js';
import { routeRequests } from './request-routes.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

function setup() {
  const recorder = createRecordingRegistrar();
  registerIssueConstantTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

describe('jira_getIssueConstants', () => {
  beforeEach(() => jest.resetAllMocks());

  it('lists statuses with their category', async () => {
    routeRequests({
      'GET /api/2/status': [
        { self: '/x', id: '1', name: 'Open', description: 'Ready to start', iconUrl: '/open.png', statusCategory: { id: 2, key: 'new', name: 'To Do' } },
        { self: '/x', id: '10001', name: 'Done', description: '', statusCategory: { id: 3, key: 'done', name: 'Done' } },
      ],
    });

    const result = await setup().callJson('jira_getIssueConstants', { kind: 'status' });

    expect(result.data).toEqual({ kind: 'status', items: [
      { id: '1', name: 'Open', description: 'Ready to start', category: 'To Do' },
      { id: '10001', name: 'Done', category: 'Done' },
    ] });
  });

  it('lists resolutions', async () => {
    routeRequests({ 'GET /api/2/resolution': [{ self: '/x', id: '10000', name: 'Done', description: 'Work has been completed.' }, { id: '10001', name: 'Won\'t Do' }] });

    const result = await setup().callJson('jira_getIssueConstants', { kind: 'resolution' });

    expect(result.data).toEqual({ kind: 'resolution', items: [
      { id: '10000', name: 'Done', description: 'Work has been completed.' }, { id: '10001', name: 'Won\'t Do' },
    ] });
  });

  it('lists priorities with their icon and colour', async () => {
    routeRequests({
      'GET /api/2/priority': [{ self: '/x', id: '1', name: 'Highest', description: 'Blocks work', iconUrl: 'https://jira/images/icons/priorities/highest.svg', statusColor: '#d04437' }],
    });

    const result = await setup().callJson('jira_getIssueConstants', { kind: 'priority' });

    expect(result.data).toEqual({ kind: 'priority', items: [
      { id: '1', name: 'Highest', description: 'Blocks work', iconUrl: 'https://jira/images/icons/priorities/highest.svg', color: '#d04437' },
    ] });
  });
});
