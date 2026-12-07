import { WORKFLOW_EDITOR_CATALOG } from '../../tools/workflow-editor.js';
import {
  apiError, at, BASE_STATUSES, DESIGNER, designerReads, formOf, inTurn, layoutOf, node, requestTo, routeRequests, sent, setup, STATUSES, WORKFLOW,
} from './workflow-designer-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const withStatus = (extra: ReturnType<typeof node>, isDraft = true) => layoutOf({ isDraft, statuses: [...BASE_STATUSES, extra] });

describe('jira workflow designer tools: statuses and drafts', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, off by default, offered through the tool search and gated to Jira administrators', () => {
    const toolset = WORKFLOW_EDITOR_CATALOG.toolsets.jira_admin_workflow_designer;
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(WORKFLOW_EDITOR_CATALOG.tools).sort());
    expect(toolset.default).toBe(false);
    expect(toolset.gateway).not.toBe(false);
    expect(toolset.description).toContain('Conditions, validators and post functions are in jira_admin_workflows');
    expect(Object.values(WORKFLOW_EDITOR_CATALOG.tools).every((entry) => entry.anyOfPermissions?.join() === 'ADMINISTER,SYSTEM_ADMIN')).toBe(true);
  });

  describe('jira_addWorkflowStatus', () => {
    it('adds an existing status by name to the draft Jira creates, and confirms it by reading the draft back', async () => {
      const added = withStatus(node(7, '5', 'Resolved', 3));
      routeRequests({
        [at('GET')]: inTurn(layoutOf(), added),
        [STATUSES]: [{ id: '1', name: 'Open' }, { id: '5', name: 'Resolved' }],
        [at('POST', '/statuses')]: added.layout,
        [at('POST', '/validation')]: { nodeProblems: { 7: [{ message: 'No transition goes to it.', severity: 'MAJOR' }] }, edgeProblems: {} },
      });

      const result = await setup().callJson('jira_addWorkflowStatus', { workflowName: WORKFLOW, status: 'resolved' });

      expect(requestTo('POST', '/statuses')).toMatchObject({
        mediaType: 'application/x-www-form-urlencoded', headers: { 'X-Atlassian-Token': 'no-check' },
      });
      expect(formOf('POST', '/statuses')).toEqual({ statusId: '5', workflowName: WORKFLOW, createGlobalTransition: 'false' });
      expect(designerReads()).toEqual([{ name: WORKFLOW, preferDraft: true }, { name: WORKFLOW, preferDraft: true }]);
      expect(requestTo('POST', '/validation')).toMatchObject({ body: { workflowName: WORKFLOW }, mediaType: 'application/json' });
      expect(result.data).toEqual({
        workflowName: WORKFLOW,
        draft: true,
        added: { id: '5', name: 'Resolved' },
        problems: [{ status: 'Resolved', severity: 'MAJOR', message: 'No transition goes to it.' }],
        next: expect.stringContaining('until jira_publishWorkflowDraft publishes the draft'),
      });
    });

    it('creates a status in the category named, with a global transition to it, in an inactive workflow', async () => {
      const added = withStatus(node(7, '10100', 'Waiting', 4), false);
      routeRequests({ [at('GET')]: inTurn(layoutOf(), added), [at('POST', '/statuses/create')]: added.layout });

      const result = await setup().callJson('jira_addWorkflowStatus', {
        workflowName: WORKFLOW, newStatus: { name: 'Waiting', category: 'In Progress' }, globalTransition: true,
      });

      expect(formOf('POST', '/statuses/create')).toEqual({
        name: 'Waiting', description: '', statusCategoryId: '4', workflowName: WORKFLOW, createGlobalTransition: 'true',
      });
      expect(result.data).toEqual({ workflowName: WORKFLOW, draft: false, added: { id: '10100', name: 'Waiting' } });
    });

    it('sends nothing for both or neither of status and newStatus, or for a status the workflow has', async () => {
      routeRequests({ [at('GET')]: layoutOf(), [STATUSES]: [{ id: '3', name: 'In Progress' }] });
      const tools = setup();

      const both = await tools.callJson('jira_addWorkflowStatus', { workflowName: WORKFLOW, status: '3', newStatus: { name: 'X', category: 'Done' } });
      const neither = await tools.callJson('jira_addWorkflowStatus', { workflowName: WORKFLOW });
      const present = await tools.callJson('jira_addWorkflowStatus', { workflowName: WORKFLOW, status: 'In Progress' });

      expect(both.error).toContain('Give either status, to add an existing status, or newStatus');
      expect(neither.error).toContain('Give either status');
      expect(present.error).toContain(`Workflow "${WORKFLOW}" already has status "In Progress". Nothing was changed.`);
      expect(sent()).toEqual([]);
    });

    it('says so when Jira accepts the change but the workflow read back does not show it', async () => {
      routeRequests({ [at('GET')]: layoutOf(), [STATUSES]: [{ id: '5', name: 'Resolved' }], [at('POST', '/statuses')]: {} });

      const result = await setup().callJson('jira_addWorkflowStatus', { workflowName: WORKFLOW, status: 'Resolved' });

      expect(result.success).toBe(false);
      expect(result.error).toContain(`Jira accepted the change (add status Resolved) to workflow "${WORKFLOW}", but reading the workflow back doesn't show it`);
    });

    it('says a Jira administrator is needed when Jira refuses the change', async () => {
      routeRequests({ [at('GET')]: layoutOf(), [STATUSES]: [{ id: '5', name: 'Resolved' }], [at('POST', '/statuses')]: apiError(403, 'Forbidden') });

      const result = await setup().callJson('jira_addWorkflowStatus', { workflowName: WORKFLOW, status: '5' });

      expect(result.error).toContain(`Jira refused to change workflow "${WORKFLOW}" (403). Changing a workflow needs a Jira administrator`);
    });
  });

  describe('jira_removeWorkflowStatus', () => {
    it('removes a status once Jira\'s own check allows it, and confirms it is gone', async () => {
      const without = layoutOf({ isDraft: true, statuses: BASE_STATUSES.filter((status) => status.statusId !== '3') });
      routeRequests({ [at('GET')]: inTurn(layoutOf(), without), [at('POST', '/statuses/validateRemove')]: '', [at('DELETE', '/statuses')]: without.layout });

      const result = await setup().callJson('jira_removeWorkflowStatus', { workflowName: WORKFLOW, status: 'In Progress' });

      expect(sent()).toEqual([`POST ${DESIGNER}/statuses/validateRemove`, `DELETE ${DESIGNER}/statuses`]);
      expect(formOf('POST', '/statuses/validateRemove')).toEqual({ statusId: '3', workflowName: WORKFLOW });
      expect(formOf('DELETE', '/statuses')).toEqual({ statusId: '3', workflowName: WORKFLOW });
      expect(result.data).toMatchObject({ draft: true, removed: { id: '3', name: 'In Progress', description: 'Work' } });
    });

    it('passes on Jira\'s reason when its check refuses, and removes nothing', async () => {
      routeRequests({ [at('GET')]: layoutOf(), [at('POST', '/statuses/validateRemove')]: apiError(400, 'Bad Request', 'There are issues in this status.') });

      const result = await setup().callJson('jira_removeWorkflowStatus', { workflowName: WORKFLOW, status: '3' });

      expect(result.error).toContain(`Jira didn't change workflow "${WORKFLOW}": There are issues in this status.`);
      expect(sent()).toEqual([`POST ${DESIGNER}/statuses/validateRemove`]);
    });

    it('lists the workflow\'s statuses when the one named is not among them', async () => {
      routeRequests({ [at('GET')]: layoutOf() });

      const result = await setup().callJson('jira_removeWorkflowStatus', { workflowName: WORKFLOW, status: 'Waiting' });

      expect(result.error).toContain(`Workflow "${WORKFLOW}" has no status "Waiting". Its statuses: Open, In Progress, Closed.`);
      expect(sent()).toEqual([]);
    });
  });

  describe('jira_updateStatus', () => {
    it('renames a status, keeping its description and category, and says statuses are shared', async () => {
      const renamed = layoutOf({ statuses: [BASE_STATUSES[0], node(3, '3', 'Doing', 4, 'Work'), BASE_STATUSES[2]] });
      routeRequests({ [at('GET')]: inTurn(layoutOf(), renamed), [at('PUT', '/statuses')]: '' });

      const result = await setup().callJson('jira_updateStatus', { workflowName: WORKFLOW, status: 'In Progress', name: 'Doing' });

      expect(formOf('PUT', '/statuses')).toEqual({ statusId: '3', name: 'Doing', description: 'Work', statusCategoryId: '4', workflowName: WORKFLOW });
      expect(result.data).toMatchObject({ updated: { id: '3', name: 'Doing', description: 'Work' }, note: expect.stringContaining('every workflow') });
    });

    it('changes the category by its name', async () => {
      routeRequests({ [at('GET')]: layoutOf(), [at('PUT', '/statuses')]: '' });

      await setup().callJson('jira_updateStatus', { workflowName: WORKFLOW, status: '1', category: 'Done' });

      expect(formOf('PUT', '/statuses')).toEqual({ statusId: '1', name: 'Open', description: '', statusCategoryId: '3', workflowName: WORKFLOW });
    });

    it('asks for a change and sends nothing without one', async () => {
      routeRequests({ [at('GET')]: layoutOf() });

      const result = await setup().callJson('jira_updateStatus', { workflowName: WORKFLOW, status: '1' });

      expect(result.error).toContain('Give a new name, description or category. Nothing was changed.');
      expect(sent()).toEqual([]);
    });
  });

  describe('jira_publishWorkflowDraft', () => {
    const critical = { nodeProblems: {}, edgeProblems: { 'A<4:S<1>:S<3>>': [{ message: 'It goes nowhere.', severity: 'CRITICAL' }] } };

    it('refuses a workflow without a draft, sending nothing', async () => {
      routeRequests({ [at('GET')]: layoutOf() });

      const result = await setup().callJson('jira_publishWorkflowDraft', { workflowName: WORKFLOW });

      expect(result.error).toContain(`Workflow "${WORKFLOW}" has no draft. Nothing was changed.`);
      expect(requestTo('POST', '/validation')).toBeUndefined();
      expect(sent()).toEqual([]);
    });

    it('keeps the draft when the designer finds a critical problem', async () => {
      routeRequests({ [at('GET')]: layoutOf({ isDraft: true }), [at('POST', '/validation')]: critical });

      const result = await setup().callJson('jira_publishWorkflowDraft', { workflowName: WORKFLOW });

      expect(result.data).toMatchObject({ published: false, problems: [{ transition: 'Start Progress', severity: 'CRITICAL', message: 'It goes nowhere.' }] });
      expect(sent()).toEqual([]);
    });

    it('saves the draft\'s layout as the designer\'s page does, publishes it, and checks the draft is gone', async () => {
      routeRequests({ [at('GET')]: inTurn(layoutOf({ isDraft: true }), layoutOf()), [at('POST', '/validation')]: critical, [at('POST', '/publishDraft')]: '' });

      const result = await setup().callJson('jira_publishWorkflowDraft', { workflowName: WORKFLOW, ignoreProblems: true });

      const angles = { sourceAngle: 90, targetAngle: 270 };
      expect(requestTo('POST', '/publishDraft')).toMatchObject({ mediaType: 'application/json', headers: { 'X-Atlassian-Token': 'no-check' } });
      expect(requestTo('POST', '/publishDraft')?.body).toEqual({
        name: WORKFLOW,
        draft: true,
        layout: {
          statuses: [{ id: 'I<1>', x: 0, y: 0 }, { id: 'S<1>', x: 100, y: 50 }, { id: 'S<3>', x: 300, y: 50 }, { id: 'S<6>', x: 600, y: 50 }],
          transitions: [
            { id: 'IA<1:I<1>:S<1>>', ...angles, sourceId: 'I<1>', targetId: 'S<1>' },
            { id: 'A<4:S<1>:S<3>>', ...angles, sourceId: 'S<1>', targetId: 'S<3>' },
            { id: 'A<2:S<1>:S<6>>', ...angles, sourceId: 'S<1>', targetId: 'S<6>' },
            { id: 'A<2:S<3>:S<6>>', ...angles, sourceId: 'S<3>', targetId: 'S<6>' },
            { id: 'A<11:S<1>:S<1>>', ...angles, sourceId: 'S<1>', targetId: 'S<1>' },
            { id: 'A<21:S<-1>:S<-1>>', ...angles },
          ],
          loopedTransitionContainer: { x: 400, y: 20 },
        },
      });
      expect(result.data).toMatchObject({ workflowName: WORKFLOW, published: true, problems: [{ severity: 'CRITICAL' }] });
    });
  });

  describe('jira_discardWorkflowDraft', () => {
    it('sends the bare workflow name, as the designer\'s page does, and checks the draft is gone', async () => {
      routeRequests({ [at('GET')]: inTurn(layoutOf({ isDraft: true }), layoutOf()), [at('POST', '/discardDraft')]: '' });

      const result = await setup().callJson('jira_discardWorkflowDraft', { workflowName: WORKFLOW });

      const body = requestTo('POST', '/discardDraft')?.body as Blob;
      expect(body).toBeInstanceOf(Blob);
      expect(body.type).toBe('application/json');
      expect(await body.text()).toBe(WORKFLOW);
      expect(result.data).toEqual({ workflowName: WORKFLOW, discarded: true });
    });

    it('reports a draft still there after Jira accepted the discard', async () => {
      routeRequests({ [at('GET')]: layoutOf({ isDraft: true }), [at('POST', '/discardDraft')]: '' });

      const result = await setup().callJson('jira_discardWorkflowDraft', { workflowName: WORKFLOW });

      expect(result.error).toContain(`Jira accepted discarding the draft of workflow "${WORKFLOW}", but it still has a draft.`);
    });
  });
});
