import {
  at, BASE_TRANSITIONS, changeTransition, DESIGNER, edge, formOf, inTurn, layoutOf, requestTo, routeRequests, sent, setup, WORKFLOW,
} from './workflow-designer-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const withTransition = (extra: ReturnType<typeof edge>) => layoutOf({ isDraft: true, transitions: [...BASE_TRANSITIONS, extra] });

describe('jira workflow designer tools: transitions', () => {
  beforeEach(() => jest.resetAllMocks());

  describe('jira_addWorkflowTransition', () => {
    it('adds a normal transition between the step ids of two statuses and answers its new id', async () => {
      const added = withTransition(edge(31, 'Escalate', 'S<3>', 'S<1>'));
      routeRequests({ [at('GET')]: inTurn(layoutOf(), added), [at('POST', '/transitions')]: {} });

      const result = await setup().callJson('jira_addWorkflowTransition', {
        workflowName: WORKFLOW, kind: 'normal', name: 'Escalate', from: 'In Progress', to: 'open',
      });

      expect(requestTo('POST', '/transitions')).toMatchObject({
        mediaType: 'application/x-www-form-urlencoded', headers: { 'X-Atlassian-Token': 'no-check' },
      });
      expect(formOf('POST', '/transitions')).toEqual({ name: 'Escalate', description: '', workflowName: WORKFLOW, sourceStepId: '3', targetStepId: '1' });
      expect(result.data).toMatchObject({
        draft: true, added: { id: 31, name: 'Escalate', kind: 'normal', from: ['In Progress'], to: 'Open' }, next: expect.stringContaining('draft'),
      });
    });

    it('adds a global transition, with its screen, through the route the designer\'s page uses', async () => {
      const added = withTransition(edge(41, 'Close', 'S<6>', 'S<6>', { globalTransition: true, screenId: 10001, screenName: 'Resolve Issue Screen' }));
      routeRequests({ [at('GET')]: inTurn(layoutOf(), added), [at('POST', '/globalTransitions/simple')]: {} });

      const result = await setup().callJson('jira_addWorkflowTransition', {
        workflowName: WORKFLOW, kind: 'global', name: 'Close', to: '6', screenId: 10001,
      });

      expect(formOf('POST', '/globalTransitions/simple')).toEqual({ name: 'Close', description: '', screenId: '10001', workflowName: WORKFLOW, statusId: '6' });
      expect(result.data.added).toEqual({ id: 41, name: 'Close', kind: 'global', to: 'Closed', screen: 'Resolve Issue Screen' });
    });

    it('adds a looped transition, which names no status', async () => {
      const added = withTransition(edge(51, 'Comment', 'S<-1>', 'S<-1>', { globalTransition: true, loopedTransition: true, description: 'A note' }));
      routeRequests({ [at('GET')]: inTurn(layoutOf(), added), [at('POST', '/loopedTransitions')]: {} });

      const result = await setup().callJson('jira_addWorkflowTransition', { workflowName: WORKFLOW, kind: 'looped', name: 'Comment', description: 'A note' });

      expect(formOf('POST', '/loopedTransitions')).toEqual({ name: 'Comment', description: 'A note', workflowName: WORKFLOW });
      expect(result.data.added).toEqual({ id: 51, name: 'Comment', description: 'A note', kind: 'looped' });
    });

    it('sends nothing for a normal transition without the status it leaves from', async () => {
      routeRequests({ [at('GET')]: layoutOf() });

      const result = await setup().callJson('jira_addWorkflowTransition', { workflowName: WORKFLOW, kind: 'normal', name: 'Escalate', to: 'Open' });

      expect(result.error).toContain('A normal transition needs the status it leaves from. Nothing was changed.');
      expect(sent()).toEqual([]);
    });
  });

  describe('jira_updateWorkflowTransition', () => {
    it('renames a transition, keeping its description and screen, for the step it leaves from', async () => {
      const renamed = layoutOf({ isDraft: true, transitions: changeTransition(2, (current) => [{ ...current, name: 'Resolve' }]) });
      routeRequests({ [at('GET')]: inTurn(layoutOf(), renamed), [at('PUT', '/transitions')]: '' });

      const result = await setup().callJson('jira_updateWorkflowTransition', { workflowName: WORKFLOW, transitionId: 2, name: 'Resolve' });

      expect(formOf('PUT', '/transitions')).toEqual({
        transitionId: '2', name: 'Resolve', description: '', screenId: '10001', sourceStepId: '1', workflowName: WORKFLOW,
      });
      expect(result.data.updated).toEqual({
        id: 2, name: 'Resolve', kind: 'normal', from: ['Open', 'In Progress'], to: 'Closed', screen: 'Resolve Issue Screen',
      });
    });

    it('takes the screen off a global transition when screenId is null', async () => {
      routeRequests({ [at('GET')]: layoutOf(), [at('PUT', '/globalTransitions')]: '' });

      await setup().callJson('jira_updateWorkflowTransition', { workflowName: WORKFLOW, transitionId: 11, screenId: null });

      expect(formOf('PUT', '/globalTransitions')).toEqual({ transitionId: '11', name: 'Reopen', description: '', workflowName: WORKFLOW });
    });

    it('moves where a normal transition goes and adds a status it leaves from, by status id', async () => {
      const moved = layoutOf({ transitions: changeTransition(4, (current) => [
        { ...current, targetId: 'S<6>' }, { ...current, id: 'A<4:S<3>:S<6>>', sourceId: 'S<3>', targetId: 'S<6>' },
      ]) });
      routeRequests({ [at('GET')]: inTurn(layoutOf(), moved), [at('POST', '/transitions/target')]: '', [at('POST', '/transitions/common')]: '' });

      const result = await setup().callJson('jira_updateWorkflowTransition', { workflowName: WORKFLOW, transitionId: 4, to: 'Closed', addFrom: 'In Progress' });

      expect(sent()).toEqual([`POST ${DESIGNER}/transitions/target`, `POST ${DESIGNER}/transitions/common`]);
      expect(formOf('POST', '/transitions/target')).toEqual({ transitionId: '4', targetStatusId: '6', workflowName: WORKFLOW });
      expect(formOf('POST', '/transitions/common')).toEqual({ sourceStatusId: '3', transitionId: '4', workflowName: WORKFLOW });
      expect(result.data.updated).toEqual({ id: 4, name: 'Start Progress', kind: 'normal', from: ['Open', 'In Progress'], to: 'Closed' });
    });

    it('swaps a status a normal transition leaves from for another', async () => {
      const moved = layoutOf({ transitions: changeTransition(4, (current) => [{ ...current, sourceId: 'S<6>' }]) });
      routeRequests({ [at('GET')]: inTurn(layoutOf(), moved), [at('POST', '/transitions/source')]: '' });

      const result = await setup().callJson('jira_updateWorkflowTransition', {
        workflowName: WORKFLOW, transitionId: 4, moveFrom: { from: 'Open', to: 'Closed' },
      });

      expect(formOf('POST', '/transitions/source')).toEqual({
        transitionId: '4', originalSourceStatusId: '1', newSourceStatusId: '6', workflowName: WORKFLOW,
      });
      expect(result.data.updated.from).toEqual(['Closed']);
    });

    it('sends nothing for what only a normal transition has, the initial transition, an unknown one or no change', async () => {
      routeRequests({ [at('GET')]: layoutOf() });
      const tools = setup();
      const update = (args: Record<string, unknown>) => tools.callJson('jira_updateWorkflowTransition', { workflowName: WORKFLOW, ...args });

      expect((await update({ transitionId: 11, to: 'Closed' })).error)
        .toContain('Only a normal transition can change the status it goes to; this one is global. Nothing was changed.');
      expect((await update({ transitionId: 1, name: 'Begin' })).error).toContain('The initial transition, which creates the issue, can\'t be changed here.');
      expect((await update({ transitionId: 99, name: 'Begin' })).error).toContain(`Workflow "${WORKFLOW}" has no transition 99.`);
      expect((await update({ transitionId: 4 })).error).toContain('Give something to change. Nothing was changed.');
      expect(sent()).toEqual([]);
    });
  });

  describe('jira_deleteWorkflowTransition', () => {
    it('asks which status to remove a shared transition from, sending nothing', async () => {
      routeRequests({ [at('GET')]: layoutOf() });

      const result = await setup().callJson('jira_deleteWorkflowTransition', { workflowName: WORKFLOW, transitionId: 2 });

      expect(result.error).toContain('Transition 2 leaves from several statuses (Open, In Progress). Give from to remove it from one of them.');
      expect(sent()).toEqual([]);
    });

    it('removes a shared transition from one status, by its step id', async () => {
      const left = layoutOf({ isDraft: true, transitions: changeTransition(2, (current) => (current.sourceId === 'S<3>' ? [] : [current])) });
      routeRequests({ [at('GET')]: inTurn(layoutOf(), left), [at('DELETE', '/transitions')]: '' });

      const result = await setup().callJson('jira_deleteWorkflowTransition', { workflowName: WORKFLOW, transitionId: 2, from: 'In Progress' });

      expect(formOf('DELETE', '/transitions')).toEqual({ transitionId: '2', sourceStepId: '3', workflowName: WORKFLOW });
      expect(result.data).toMatchObject({
        draft: true, deleted: { id: 2, name: 'Close Issue', kind: 'normal', from: ['In Progress'], to: 'Closed', screen: 'Resolve Issue Screen' },
      });
    });

    it('deletes a global transition without a step id', async () => {
      const left = layoutOf({ transitions: changeTransition(11, () => []) });
      routeRequests({ [at('GET')]: inTurn(layoutOf(), left), [at('DELETE', '/globalTransitions')]: '' });

      const result = await setup().callJson('jira_deleteWorkflowTransition', { workflowName: WORKFLOW, transitionId: 11 });

      expect(formOf('DELETE', '/globalTransitions')).toEqual({ transitionId: '11', workflowName: WORKFLOW });
      expect(result.data.deleted).toEqual({ id: 11, name: 'Reopen', kind: 'global', to: 'Open' });
    });

    it('says when the transition doesn\'t leave from the status given', async () => {
      routeRequests({ [at('GET')]: layoutOf() });

      const result = await setup().callJson('jira_deleteWorkflowTransition', { workflowName: WORKFLOW, transitionId: 2, from: 'Closed' });

      expect(result.error).toContain('Transition 2 doesn\'t leave from "Closed". Nothing was changed.');
      expect(sent()).toEqual([]);
    });
  });
});
