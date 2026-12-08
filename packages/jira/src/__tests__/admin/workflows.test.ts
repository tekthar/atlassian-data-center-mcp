import type { AdminResponse, RequestOptions } from '../../admin/cookie-client.js';
import type { AdminSession } from '../../admin/session.js';
import { WorkflowAdmin } from '../../admin/workflows.js';
import { WORKFLOW_XML } from './workflow-xml.test.js';

const html = (text: string, status = 200): AdminResponse => ({ status, contentType: 'text/html', location: '', text });
const redirect = (location: string): AdminResponse => ({ status: 302, contentType: 'text/html', location, text: '' });

const ONLY_ASSIGNEE = '<condition type="class"><arg name="class.name">com.atlassian.jira.workflow.condition.AllowOnlyAssignee</arg></condition>';
const TYPE_PAGE = `<form action="AddWorkflowTransitionCondition.jspa" method="post"><input type="hidden" name="atl_token" value="t1"><input type="hidden" name="workflowStep" value="1"><input type="hidden" name="count" value="">
<table><tr><td><input type="radio" name="type" id="a" value="system:onlyassignee-condition"></td><td><label for="a">Only Assignee Condition</label></td><td>Only the assignee.</td></tr>
<tr><td><input type="radio" name="type" id="p" value="system:permission-condition"></td><td><label for="p">Permission Condition</label></td><td>Users with a permission.</td></tr></table></form>`;
const SETTINGS_PAGE = '<form action="AddWorkflowTransitionConditionParams.jspa" method="post"><input type="hidden" name="atl_token" value="t1"><input type="hidden" name="pluginModuleKey" value="system:permission-condition"><label for="perm">Permission</label><select id="perm" name="permission"><option value="10">Browse</option><option value="11">Edit</option></select></form>';

/**
 * A session whose Jira answers the admin pages from a script, and whose workflow gains a condition when one is added.
 * An active workflow is edited in its draft, which exists once Jira's edit link was opened.
 */
function fakeSession(options: { active?: boolean } = {}) {
  let xml = WORKFLOW_XML;
  let hasDraft = false;
  const calls: { method: string; path: string; form?: Record<string, string> }[] = [];
  const addCondition = () => { xml = xml.replace('<conditions type="AND">', `<conditions type="AND">${ONLY_ASSIGNEE}`); };
  const call = async (method: string, path: string, request: RequestOptions = {}): Promise<AdminResponse> => {
    calls.push({ method, path, form: request.form });
    if (path.includes('EditWorkflowDispatcher.jspa')) {
      hasDraft = hasDraft || options.active === true;
      return redirect(`ViewWorkflowSteps.jspa?workflowMode=${options.active ? 'draft' : 'live'}&workflowName=Test`);
    }
    if (path.includes('workflowMode=draft') && !hasDraft) return html('<title>Oops</title>', 404);
    if (path.includes('ViewWorkflowXml.jspa')) return { status: 200, contentType: 'text/xml', location: '', text: xml };
    if (path.includes('AddWorkflowTransitionCondition!default.jspa')) return html(TYPE_PAGE);
    if (path.endsWith('AddWorkflowTransitionCondition.jspa')) {
      if (request.form?.type === 'system:onlyassignee-condition') { addCondition(); return redirect('/secure/admin/workflows/ViewWorkflowTransition.jspa?x'); }
      return redirect('/secure/admin/workflows/AddWorkflowTransitionConditionParams!default.jspa?pluginModuleKey=system:permission-condition');
    }
    if (path.includes('AddWorkflowTransitionConditionParams!default.jspa')) return html(SETTINGS_PAGE);
    if (path.endsWith('AddWorkflowTransitionConditionParams.jspa')) { addCondition(); return redirect('/secure/admin/workflows/ViewWorkflowTransition.jspa?x'); }
    if (path.includes('DeleteWorkflowTransitionCondition.jspa')) { xml = xml.replace(/<condition type="class">\s*<arg name="full.module.key">[\s\S]*?<\/condition>/, ''); return redirect('/secure/admin/workflows/ViewWorkflowTransition.jspa?x'); }
    return html('<title>?</title>', 404);
  };
  return { calls, session: { call, xsrfToken: () => 'x1' } as unknown as AdminSession };
}

const ref = { workflowName: 'Test', transitionId: 21 };

describe('WorkflowAdmin', () => {
  it('lists the rule types Jira offers', async () => {
    const { session, calls } = fakeSession();
    expect(await new WorkflowAdmin(session).ruleTypes('condition', ref)).toEqual([
      { type: 'system:onlyassignee-condition', name: 'Only Assignee Condition', description: 'Only the assignee.' },
      { type: 'system:permission-condition', name: 'Permission Condition', description: 'Users with a permission.' },
    ]);
    expect(calls[1].path).toContain('workflowStep=1');
    expect(calls[1].path).toContain('workflowTransition=21');
  });

  it('adds a rule without settings at once and confirms it from the workflow', async () => {
    const { session, calls } = fakeSession();
    const result = await new WorkflowAdmin(session).addRule('condition', ref, 'system:onlyassignee-condition');
    expect(result).toMatchObject({ done: true, transition: { id: 21, name: 'Start work' } });
    expect((result as unknown as { conditions: unknown[] }).conditions).toHaveLength(4);
    expect(calls.find((call) => call.method === 'POST')?.form).toMatchObject({ atl_token: 't1', workflowStep: '1', count: '', type: 'system:onlyassignee-condition' });
  });

  it('returns the settings form for a type with settings, adding nothing, then submits the settings given', async () => {
    const { session, calls } = fakeSession();
    const admin = new WorkflowAdmin(session);
    const first = await admin.addRule('condition', ref, 'system:permission-condition');
    expect(first).toMatchObject({ done: false, needsSettings: true, fields: [{ name: 'permission', label: 'Permission', options: [{ value: '10', label: 'Browse' }, { value: '11', label: 'Edit' }] }] });
    expect(calls.some((call) => call.path.endsWith('ConditionParams.jspa'))).toBe(false);

    const second = await admin.addRule('condition', ref, 'system:permission-condition', { permission: '11' });
    expect(second).toMatchObject({ done: true });
    expect(calls.find((call) => call.path.endsWith('ConditionParams.jspa'))?.form).toEqual({ atl_token: 't1', pluginModuleKey: 'system:permission-condition', permission: '11' });
  });

  it('refuses a type Jira doesn\'t offer', async () => {
    const { session } = fakeSession();
    await expect(new WorkflowAdmin(session).addRule('condition', ref, 'made:up')).rejects.toThrow('no condition type "made:up"');
  });

  it('deletes a rule by its index and confirms it', async () => {
    const { session, calls } = fakeSession();
    const result = await new WorkflowAdmin(session).deleteRule('condition', ref, '1');
    expect((result as unknown as { conditions: unknown[] }).conditions).toHaveLength(2);
    expect(calls.find((call) => call.path.includes('Delete'))?.path).toMatch(/count=1&atl_token=x1$/);
    await expect(new WorkflowAdmin(session).deleteRule('condition', ref, '9')).rejects.toThrow('has no condition 9');
  });

  it('refuses XML with inline scripts before sending anything', async () => {
    const { session, calls } = fakeSession();
    const scripted = WORKFLOW_XML.replace('<condition type="class">', '<condition type="beanshell"><arg name="script">true</arg></condition><condition type="class">');
    await expect(new WorkflowAdmin(session).importXml('Copy', scripted)).rejects.toThrow('runs script text');
    expect(calls).toEqual([]);
  });

  it('refuses rules that run scripts before opening any page, unless scripted rules are allowed', async () => {
    const { session, calls } = fakeSession();
    const admin = new WorkflowAdmin(session);
    await expect(admin.addRule('condition', ref, 'com.innovalog.jmwe.jira-misc-workflow-extensions:groovy-condition')).rejects.toThrow('runs a script');
    await expect(admin.addRule('condition', ref, 'system:permission-condition', { expression: 'issue.get("x") == 1' })).rejects.toThrow('"expression" setting holds code');
    await expect(admin.addRule('condition', ref, 'system:permission-condition', { scriptFile: 'checks/assignee.groovy' })).resolves.toMatchObject({ done: true });
    expect(calls.some((call) => call.path.includes('groovy'))).toBe(false);

    const allowed = fakeSession();
    await expect(new WorkflowAdmin(allowed.session, { allowScriptedRules: true }).addRule('condition', ref, 'system:permission-condition', { expression: 'issue.get("x") == 1' }))
      .resolves.toMatchObject({ done: true });
  });

  it('changes an active workflow in its draft, which Jira\'s edit link creates, and reads the draft back', async () => {
    const { session, calls } = fakeSession({ active: true });
    const admin = new WorkflowAdmin(session);
    expect(await admin.describe('Test', true)).toMatchObject({ draft: false, note: expect.stringContaining('no draft') });

    const result = await admin.addRule('condition', ref, 'system:onlyassignee-condition');
    expect(result).toMatchObject({ done: true, draft: true, next: expect.stringContaining('jira_publishWorkflowDraft') });
    const afterDispatch = calls.slice(calls.findIndex((call) => call.path.includes('EditWorkflowDispatcher')) + 1);
    expect(afterDispatch.filter((call) => call.path.includes('workflowMode=live'))).toEqual([]);
    expect(calls.find((call) => call.method === 'POST')?.path).toContain('AddWorkflowTransitionCondition');
    expect(await admin.describe('Test', true)).toMatchObject({ draft: true });
  });

  it('reports a transition the workflow doesn\'t have', async () => {
    const { session } = fakeSession();
    await expect(new WorkflowAdmin(session).ruleTypes('condition', { workflowName: 'Test', transitionId: 99 })).rejects.toThrow('has no transition 99');
  });
});
