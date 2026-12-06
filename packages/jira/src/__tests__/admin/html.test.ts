import { errorsOf, findForm, isLoginRedirect, isWebSudoPage, titleOf } from '../../admin/html.js';
import { typeOptions } from '../../admin/workflows.js';

const ADD_CONDITION_PAGE = `<html><head><title>Add Condition To Transition - Jira</title></head><body>
<form action="AddWorkflowTransitionCondition.jspa" method="post" name="jiraform">
  <input type="hidden" name="atl_token" value="tok&amp;en">
  <input type="hidden" name="workflowName" value="Support &quot;A&quot;">
  <input type="hidden" name="workflowStep" value="1">
  <input type="hidden" name="count" value="">
  <table>
    <tr><td><input type="radio" name="type" id="t1" value="com.atlassian.jira.plugin.system.workflow:onlyassignee-condition"></td>
      <td><label for="t1">Only Assignee Condition</label></td><td>Condition to allow only the assignee to execute a transition.</td></tr>
    <tr><td><input type="radio" name="type" id="t2" value="com.onresolve.jira.groovy.groovyrunner:scriptrunner-workflow-function-x"></td>
      <td><label for="t2">Linked issues condition</label></td><td>Control the transition based on linked issues.</td></tr>
  </table>
  <select name="screen" id="screen"><option value="0">None</option><option value="7" selected>Resolve</option></select>
  <textarea name="note">a &lt;b&gt;</textarea>
  <input type="checkbox" name="flag" value="yes">
  <input type="submit" name="Add" value="Add">
</form></body></html>`;

describe('admin page forms', () => {
  it('reads what a form would submit, with entities decoded and buttons left out', () => {
    const form = findForm(ADD_CONDITION_PAGE, /AddWorkflowTransitionCondition\.jspa/)!;
    expect(form.action).toBe('AddWorkflowTransitionCondition.jspa');
    expect(form.method).toBe('post');
    expect(form.values).toEqual({ atl_token: 'tok&en', workflowName: 'Support "A"', workflowStep: '1', count: '', screen: '7', note: 'a <b>' });
  });

  it('describes the fields a person fills in, with labels and options', () => {
    const fields = findForm(ADD_CONDITION_PAGE, /AddWorkflowTransitionCondition/)!.fields;
    expect(fields.find((field) => field.name === 'type')?.options?.[0]).toEqual({
      value: 'com.atlassian.jira.plugin.system.workflow:onlyassignee-condition', label: 'Only Assignee Condition',
    });
    expect(fields.find((field) => field.name === 'screen')).toMatchObject({ type: 'select', value: '7', options: [{ value: '0', label: 'None' }, { value: '7', label: 'Resolve' }] });
    expect(fields.map((field) => field.name)).toEqual(['type', 'flag', 'screen', 'note']);
  });

  it('lists rule types with their names and descriptions', () => {
    const form = findForm(ADD_CONDITION_PAGE, /AddWorkflowTransitionCondition/)!;
    expect(typeOptions(ADD_CONDITION_PAGE, form)).toEqual([
      { type: 'com.atlassian.jira.plugin.system.workflow:onlyassignee-condition', name: 'Only Assignee Condition', description: 'Condition to allow only the assignee to execute a transition.' },
      { type: 'com.onresolve.jira.groovy.groovyrunner:scriptrunner-workflow-function-x', name: 'Linked issues condition', description: 'Control the transition based on linked issues.' },
    ]);
  });

  it('finds no form when the action doesn\'t match', () => {
    expect(findForm(ADD_CONDITION_PAGE, /DeleteWorkflow/)).toBeUndefined();
  });

  it('reads errors and the title', () => {
    const page = '<title>Edit - Jira</title><div class="aui-message aui-message-error"><p>A workflow with this name already exists.</p></div><span class="errMsg">Name is required</span>';
    expect(titleOf(page)).toBe('Edit - Jira');
    expect(errorsOf(page)).toEqual(['A workflow with this name already exists.', 'Name is required']);
  });

  it('recognises Jira\'s password page and sign-in redirects', () => {
    expect(isWebSudoPage('<title>Administrator Access - Jira</title>')).toBe(true);
    expect(isWebSudoPage('<form><input type="password" name="webSudoPassword"></form>')).toBe(true);
    expect(isWebSudoPage('', '/secure/admin/WebSudoAuthenticate!default.jspa')).toBe(true);
    expect(isWebSudoPage('<title>Workflows - Jira</title>')).toBe(false);
    expect(isLoginRedirect('/login.jsp?permissionViolation=true&os_destination=x')).toBe(true);
    expect(isLoginRedirect('/secure/admin/workflows/ViewWorkflowSteps.jspa')).toBe(false);
  });
});
