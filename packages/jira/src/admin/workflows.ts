import type { AdminResponse } from './cookie-client.js';
import { findForm, textOf, type FormField, type HtmlForm } from './html.js';
import { pathIn, query, refused } from './pages.js';
import { AdminSession } from './session.js';
import { findInlineScripts, parseXml, scriptedRuleReason, stepsOf, transitionsOf, type TransitionRules } from './workflow-xml.js';

const SCRIPTS_OFF = 'Workflow rules that run scripts are off: an administrator can allow them with JIRA_ADMIN_ALLOW_SCRIPTED_RULES=true.';

/*
 * Workflow administration through Jira's own admin pages, with an approved administrator session. Each change
 * opens the page a person would use, submits its form, and reads the workflow back to confirm it.
 */

const WF = '/secure/admin/workflows/';

export type RuleKind = 'condition' | 'validator' | 'postFunction';

/** The admin page actions for each kind of rule, and the transition page tab that lists them. */
const RULE_PAGES: Record<RuleKind, { add: string; params: RegExp; remove: string; tab: string; list: keyof Pick<TransitionRules, 'conditions' | 'validators' | 'postFunctions'> }> = {
  condition: { add: 'AddWorkflowTransitionCondition', params: /AddWorkflowTransitionConditionParams/i, remove: 'DeleteWorkflowTransitionCondition', tab: 'conditions', list: 'conditions' },
  validator: { add: 'AddWorkflowTransitionValidator', params: /AddWorkflowTransitionValidatorParams/i, remove: 'DeleteWorkflowTransitionValidator', tab: 'validators', list: 'validators' },
  postFunction: { add: 'AddWorkflowTransitionPostFunction', params: /AddWorkflowTransitionFunctionParams/i, remove: 'DeleteWorkflowTransitionPostFunction', tab: 'postfunctions', list: 'postFunctions' },
};

export interface TransitionRef {
  workflowName: string;
  transitionId: number;
  /** The active workflow's draft rather than the published workflow. */
  draft?: boolean;
}

const DRAFT_NOTE = 'The workflow is active, so the change is in its draft: projects keep the published workflow until jira_publishWorkflowDraft '
  + 'publishes the draft. jira_discardWorkflowDraft throws it away.';

const modeOf = (draft?: boolean) => (draft ? 'draft' : 'live');
const pathOf = (action: string) => pathIn(WF, action);

export class WorkflowAdmin {
  constructor(private readonly session: AdminSession, private readonly options: { allowScriptedRules?: boolean } = {}) {}

  /** The workflow's OSWorkflow XML, or its draft's. */
  async exportXml(workflowName: string, draft = false): Promise<string> {
    const response = await this.session.call('GET', `${WF}ViewWorkflowXml.jspa?${query({ workflowMode: modeOf(draft), workflowName })}`);
    if (response.status === 200 && /xml/i.test(response.contentType)) return response.text;
    throw new Error(`Jira has no ${draft ? 'draft of the ' : ''}workflow "${workflowName}" to export (HTTP ${response.status}).`);
  }

  /** The workflow's steps and transitions; with `draft`, its draft's when it has one. */
  async describe(workflowName: string, draft = false) {
    const fromDraft = draft && await this.exportXml(workflowName, true).then(() => true, () => false);
    const xml = await this.exportXml(workflowName, fromDraft);
    const workflow = parseXml(xml);
    const note = draft && !fromDraft ? 'The workflow has no draft, so this is the published workflow.' : undefined;
    return { workflowName, draft: fromDraft, note, steps: stepsOf(workflow), transitions: transitionsOf(workflow), xml };
  }

  async transition(ref: TransitionRef): Promise<TransitionRules> {
    const found = transitionsOf(parseXml(await this.exportXml(ref.workflowName, ref.draft))).find((item) => item.id === ref.transitionId);
    if (!found) throw new Error(`The ${ref.draft ? 'draft of the ' : ''}workflow "${ref.workflowName}" has no transition ${ref.transitionId}.`);
    return found;
  }

  private async transitionQuery(ref: TransitionRef, kind: RuleKind) {
    const transition = await this.transition(ref);
    const step = transition.stepId;
    return { transition, query: query({ workflowMode: modeOf(ref.draft), workflowName: ref.workflowName, workflowStep: step, workflowTransition: ref.transitionId, descriptorTab: RULE_PAGES[kind].tab }) };
  }

  /**
   * Where a change goes, as Jira's own edit link decides: an inactive workflow is changed directly, and an active one
   * in its draft, which Jira creates when it has none.
   */
  private async editTarget(ref: TransitionRef): Promise<TransitionRef> {
    const response = await this.session.call('GET', `${WF}EditWorkflowDispatcher.jspa?${query({ atl_token: this.xsrf(), wfName: ref.workflowName })}`);
    const mode = new URLSearchParams(response.location.split('?')[1] ?? '').get('workflowMode');
    if (response.status !== 302 || !mode) throw refused(response, `Jira didn't open the workflow "${ref.workflowName}" for editing`);
    return { ...ref, draft: mode === 'draft' };
  }

  /** The rule types Jira offers for a transition: its own and every app's, by plugin module key. */
  async ruleTypes(kind: RuleKind, ref: TransitionRef) {
    const { query: params } = await this.transitionQuery(ref, kind);
    const page = await this.session.call('GET', `${WF}${RULE_PAGES[kind].add}!default.jspa?${params}`);
    const form = findForm(page.text, new RegExp(`${RULE_PAGES[kind].add}\\.jspa`, 'i'));
    if (!form) throw refused(page, `Jira didn't show the ${kind} types`);
    return typeOptions(page.text, form);
  }

  /**
   * Adds a rule. A type without settings is added at once; for a type with settings, without `params` this returns
   * the settings form and adds nothing, and with `params` it fills the form in and submits it.
   */
  async addRule(kind: RuleKind, ref: TransitionRef, type: string, params?: Record<string, string>) {
    const scripted = this.options.allowScriptedRules ? undefined : scriptedRuleReason(type, params);
    if (scripted) throw new Error(`Refused: ${scripted}. ${SCRIPTS_OFF}`);
    const pages = RULE_PAGES[kind];
    const target = await this.editTarget(ref);
    const { transition, query: params0 } = await this.transitionQuery(target, kind);
    const before = transition[pages.list].length;
    const page = await this.session.call('GET', `${WF}${pages.add}!default.jspa?${params0}`);
    const form = findForm(page.text, new RegExp(`${pages.add}\\.jspa`, 'i'));
    if (!form) throw refused(page, `Jira didn't show the ${kind} types`);
    if (!typeOptions(page.text, form).some((option) => option.type === type)) throw new Error(`Jira offers no ${kind} type "${type}" here. List them with the rule types tool.`);
    const chosen = await this.session.call('POST', pathOf(form.action), { form: { ...form.values, type } });
    const settings = await this.settingsForm(chosen, pages.params);
    if (settings) {
      if (!params) return { done: false, needsSettings: true, type, fields: settings.fields, next: 'Nothing was added. Call again with params naming each field.' };
      const submitted = await this.session.call('POST', pathOf(settings.action), { form: { ...settings.values, ...params } });
      if (submitted.status !== 302) throw refused(submitted, `Jira refused the ${kind} settings`);
    } else if (chosen.status !== 302) throw refused(chosen, `Jira didn't add the ${kind}`);
    return this.confirmCount(target, kind, before + 1, `added a ${kind}`);
  }

  /** The settings form Jira shows after a type is chosen, when the type has settings. */
  private async settingsForm(chosen: AdminResponse, params: RegExp): Promise<HtmlForm | undefined> {
    const page = chosen.status === 302 && params.test(chosen.location) ? await this.session.call('GET', pathOf(chosen.location)) : chosen;
    return page.status === 200 ? findForm(page.text, params) : undefined;
  }

  async deleteRule(kind: RuleKind, ref: TransitionRef, index: string) {
    const target = await this.editTarget(ref);
    const { transition, query: params } = await this.transitionQuery(target, kind);
    const rules = transition[RULE_PAGES[kind].list];
    if (!rules.some((rule) => rule.index === index)) throw new Error(`Transition ${ref.transitionId} has no ${kind} ${index}. Read its rules first.`);
    const response = await this.session.call('GET', `${WF}${RULE_PAGES[kind].remove}.jspa?${params}&${query({ count: index, atl_token: this.xsrf() })}`);
    if (response.status !== 302) throw refused(response, `Jira didn't delete the ${kind}`);
    return this.confirmCount(target, kind, rules.length - 1, `deleted ${kind} ${index}`);
  }

  private async confirmCount(ref: TransitionRef, kind: RuleKind, expected: number, done: string) {
    const after = await this.transition(ref);
    const count = after[RULE_PAGES[kind].list].length;
    if (count !== expected) throw new Error(`Jira answered as if it ${done}, but the transition now has ${count} ${kind} rules, not ${expected}.`);
    const draft = ref.draft ? { draft: true, next: DRAFT_NOTE } : {};
    return { done: true, transition: { id: after.id, name: after.name }, [RULE_PAGES[kind].list]: after[RULE_PAGES[kind].list], ...draft };
  }

  async create(name: string, description = '') {
    const page = await this.session.call('GET', `${WF}AddNewWorkflow.jspa?inline=true&decorator=dialog`);
    const form = findForm(page.text, /AddWorkflow\.jspa/i);
    if (!form) throw refused(page, 'Jira didn\'t show the new workflow form');
    const response = await this.session.call('POST', pathOf(form.action), { form: { ...form.values, newWorkflowName: name, description } });
    return this.confirmExists(name, response, 'create the workflow');
  }

  async copy(workflowName: string, newName: string, description = '') {
    const form = await this.formFrom(`${WF}CloneWorkflow!default.jspa?${query({ workflowMode: 'live', workflowName })}`, /CloneWorkflow\.jspa/i, 'copy');
    const response = await this.session.call('POST', pathOf(form.action), { form: { ...form.values, newWorkflowName: newName, description } });
    return this.confirmExists(newName, response, 'copy the workflow');
  }

  async update(workflowName: string, changes: { newName?: string; description?: string }) {
    const form = await this.formFrom(`${WF}EditWorkflow!default.jspa?${query({ workflowMode: 'live', workflowName })}`, /EditWorkflow\.jspa/i, 'edit');
    const values = { ...form.values, ...(changes.newName ? { newWorkflowName: changes.newName } : {}), ...(changes.description !== undefined ? { description: changes.description } : {}) };
    const response = await this.session.call('POST', pathOf(form.action), { form: values });
    return this.confirmExists(changes.newName ?? workflowName, response, 'update the workflow');
  }

  async importXml(name: string, xml: string, description = '') {
    const findings = this.options.allowScriptedRules ? [] : findInlineScripts(parseXml(xml));
    if (findings.length) {
      throw new Error(`Refused: the XML holds rules that run inline code: ${findings.map((item) => `${item.rule} on ${item.transition}: ${item.reason}`).join('; ')}. ${SCRIPTS_OFF}`);
    }
    const form = await this.formFrom(`${WF}ImportWorkflowFromXml!default.jspa`, /ImportWorkflowFromXml\.jspa/i, 'import');
    const response = await this.session.call('POST', pathOf(form.action), { form: { ...form.values, name, description, definition: 'inline', workflowXML: xml } });
    return this.confirmExists(name, response, 'import the workflow');
  }

  async remove(workflowName: string) {
    const list = await this.session.call('GET', `${WF}ListWorkflows.jspa`);
    const link = [...list.text.matchAll(/href="([^"]*DeleteWorkflow[^"]*)"/gi)].map((match) => textOf(match[1]))
      .find((href) => new URLSearchParams(href.split('?')[1] ?? '').get('workflowName') === workflowName);
    if (!link) throw new Error(`Jira offers no delete for "${workflowName}": only an inactive workflow that no scheme uses can be deleted.`);
    const confirm = await this.session.call('GET', pathOf(link));
    const form = findForm(confirm.text, /DeleteWorkflow/i);
    const response = form ? await this.session.call('POST', pathOf(form.action), { form: form.values }) : confirm;
    const gone = await this.exportXml(workflowName).then(() => false, () => true);
    if (!gone) throw refused(response, 'Jira didn\'t delete the workflow');
    return { done: true, deleted: workflowName };
  }

  private async formFrom(path: string, action: RegExp, what: string): Promise<HtmlForm> {
    const page = await this.session.call('GET', path);
    const form = findForm(page.text, action);
    if (!form) throw refused(page, `Jira didn't show the ${what} form`);
    return form;
  }

  private async confirmExists(name: string, response: AdminResponse, what: string) {
    const exists = await this.exportXml(name).then(() => true, () => false);
    if (!exists) throw refused(response, `Jira didn't ${what}`);
    return { done: true, workflowName: name };
  }

  private xsrf(): string {
    return this.session.xsrfToken() ?? '';
  }
}

export interface RuleTypeOption {
  type: string;
  name: string;
  description?: string;
}

/** The type radio buttons on an add-rule page, with each row's name and description. */
export function typeOptions(html: string, form: HtmlForm): RuleTypeOption[] {
  const field = form.fields.find((item: FormField) => item.name === 'type');
  const rows = [...html.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)].map((row) => row[0]);
  return (field?.options ?? []).map((option) => {
    const row = rows.find((item) => item.includes(`value="${option.value}"`));
    const cells = row ? [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) => textOf(cell[1])).filter(Boolean) : [];
    return { type: option.value, name: option.label !== option.value ? option.label : cells[0] ?? option.value, description: cells[cells.length - 1] };
  });
}
