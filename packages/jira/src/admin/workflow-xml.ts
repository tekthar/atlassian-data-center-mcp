import { decodeEntities } from './html.js';

/*
 * Jira workflows are OSWorkflow XML. The export (ViewWorkflowXml.jspa) is the one complete description of a
 * workflow, rules included, so the admin tools read transitions and their conditions, validators and post functions
 * from it, and check XML for inline scripts before it is imported.
 */

export interface XmlElement {
  name: string;
  attributes: Record<string, string>;
  children: XmlElement[];
  text: string;
}

const TOKENS = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<\/([\w:.-]+)\s*>|<([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;

function attributesOf(raw: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const match of raw.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attributes[match[1]] = decodeEntities(match[2] ?? match[3] ?? '');
  return attributes;
}

/** A small, strict-enough XML reader for workflow exports. Throws on XML it can't read. */
export function parseXml(xml: string): XmlElement {
  const root: XmlElement = { name: '#document', attributes: {}, children: [], text: '' };
  const stack = [root];
  for (const match of xml.matchAll(TOKENS)) {
    const top = stack[stack.length - 1];
    const [, cdata, close, open, attrs, selfClose, text] = match;
    if (cdata !== undefined) top.text += cdata;
    else if (text !== undefined) top.text += decodeEntities(text);
    else if (close !== undefined) {
      if (top.name !== close || stack.length === 1) throw new Error(`Unexpected </${close}> in the workflow XML.`);
      stack.pop();
    } else if (open !== undefined) {
      const element: XmlElement = { name: open, attributes: attributesOf(attrs ?? ''), children: [], text: '' };
      top.children.push(element);
      if (!selfClose) stack.push(element);
    }
  }
  if (stack.length !== 1) throw new Error(`The workflow XML ends inside <${stack[stack.length - 1].name}>.`);
  const workflow = root.children.find((child) => child.name === 'workflow');
  if (!workflow) throw new Error('Not a workflow: there is no <workflow> element.');
  return workflow;
}

const childrenNamed = (element: XmlElement | undefined, name: string) => element?.children.filter((child) => child.name === name) ?? [];
const child = (element: XmlElement | undefined, name: string) => element?.children.find((item) => item.name === name);

export interface Rule {
  /** Jira's position for the rule: 1, 2, … and for conditions inside a group, 1.1, 1.2, … */
  index: string;
  /** The plugin module key Jira stores for the rule's type, when it has one. */
  type?: string;
  className?: string;
  args: Record<string, string>;
}

export interface TransitionRules {
  id: number;
  name: string;
  /** Where the transition lives: the step it leaves, or global/common/initial. */
  scope: 'step' | 'global' | 'common' | 'initial';
  /**
   * The step id Jira's admin pages need: the step a transition leaves, or for a common transition, which several steps
   * share, the first of them (the pages answer 404 without one).
   */
  stepId?: number;
  targetStepId?: number;
  conditionOperator?: string;
  conditions: Rule[];
  validators: Rule[];
  postFunctions: Rule[];
}

const NOISY_ARGS = new Set(['class.name', 'full.module.key']);

function ruleOf(element: XmlElement, index: string): Rule {
  const args: Record<string, string> = {};
  for (const arg of childrenNamed(element, 'arg')) args[arg.attributes.name ?? ''] = arg.text.trim();
  const shown = Object.fromEntries(Object.entries(args).filter(([name]) => !NOISY_ARGS.has(name)));
  return { index, type: args['full.module.key'] || undefined, className: args['class.name'] || undefined, args: shown };
}

function conditionsOf(group: XmlElement | undefined, prefix = ''): Rule[] {
  let position = 0;
  return (group?.children ?? []).flatMap((item) => {
    if (item.name !== 'condition' && item.name !== 'conditions') return [];
    position += 1;
    const index = `${prefix}${position}`;
    return item.name === 'condition' ? [ruleOf(item, index)] : conditionsOf(item, `${index}.`);
  });
}

function rulesOf(action: XmlElement): Pick<TransitionRules, 'conditionOperator' | 'conditions' | 'validators' | 'postFunctions' | 'targetStepId'> {
  const conditions = child(child(action, 'restrict-to'), 'conditions');
  const result = child(child(action, 'results'), 'unconditional-result');
  return {
    conditionOperator: conditions?.attributes.type,
    conditions: conditionsOf(conditions),
    validators: childrenNamed(child(action, 'validators'), 'validator').map((item, i) => ruleOf(item, String(i + 1))),
    postFunctions: childrenNamed(child(result, 'post-functions'), 'function').map((item, i) => ruleOf(item, String(i + 1))),
    targetStepId: result?.attributes.step ? Number(result.attributes.step) : undefined,
  };
}

/** Every transition in a workflow, with its rules. */
export function transitionsOf(workflow: XmlElement): TransitionRules[] {
  const describe = (action: XmlElement, scope: TransitionRules['scope'], stepId?: number): TransitionRules => ({
    id: Number(action.attributes.id), name: action.attributes.name ?? '', scope, stepId, ...rulesOf(action),
  });
  const sharedBy = new Map<string, number>();
  for (const step of childrenNamed(child(workflow, 'steps'), 'step')) {
    for (const shared of childrenNamed(child(step, 'actions'), 'common-action')) {
      if (!sharedBy.has(shared.attributes.id ?? '')) sharedBy.set(shared.attributes.id ?? '', Number(step.attributes.id));
    }
  }
  return [
    ...childrenNamed(child(workflow, 'initial-actions'), 'action').map((action) => describe(action, 'initial')),
    ...childrenNamed(child(workflow, 'global-actions'), 'action').map((action) => describe(action, 'global')),
    ...childrenNamed(child(workflow, 'common-actions'), 'action').map((action) => describe(action, 'common', sharedBy.get(action.attributes.id ?? ''))),
    ...childrenNamed(child(workflow, 'steps'), 'step').flatMap((step) =>
      childrenNamed(child(step, 'actions'), 'action').map((action) => describe(action, 'step', Number(step.attributes.id)))),
  ];
}

export interface StepSummary {
  id: number;
  name: string;
  statusId?: string;
  transitions: number[];
}

export function stepsOf(workflow: XmlElement): StepSummary[] {
  return childrenNamed(child(workflow, 'steps'), 'step').map((step) => ({
    id: Number(step.attributes.id),
    name: step.attributes.name ?? '',
    statusId: childrenNamed(step, 'meta').find((meta) => meta.attributes.name === 'jira.status.id')?.text.trim(),
    transitions: [
      ...childrenNamed(child(step, 'actions'), 'action').map((action) => Number(action.attributes.id)),
      ...childrenNamed(child(step, 'actions'), 'common-action').map((action) => Number(action.attributes.id)),
    ],
  }));
}

export interface ScriptFinding {
  transition: string;
  rule: 'condition' | 'validator' | 'post function';
  reason: string;
}

const SCRIPT_ARG = /script|groovy|expression|code|beanshell|jython/i;
const CODE_LIKE = /[\n;{}()=]/;
const SCRIPT_CLASS = /beanshell|jython|javascript|nashorn/i;

function scriptReason(element: XmlElement): string | undefined {
  const type = element.attributes.type ?? 'class';
  if (type !== 'class') return `its type is "${type}", which runs script text`;
  const args = childrenNamed(element, 'arg');
  const className = args.find((arg) => arg.attributes.name === 'class.name')?.text ?? '';
  if (SCRIPT_CLASS.test(className)) return `its class ${className} runs scripts`;
  const code = args.find((arg) => SCRIPT_ARG.test(arg.attributes.name ?? '') && CODE_LIKE.test(arg.text.trim()));
  return code ? `its "${code.attributes.name}" argument holds code` : undefined;
}

const SCRIPT_MODULE = /groovy|script|jython|beanshell|nashorn|javascript/i;

/**
 * Why adding this rule would run code, or undefined: a type whose module is a script type (such as JMWE's
 * "Build-your-own" Groovy types or ScriptRunner's script types), or a setting named like a script that holds code.
 */
export function scriptedRuleReason(type: string, params: Record<string, string> = {}): string | undefined {
  const module = type.slice(type.lastIndexOf(':') + 1);
  if (SCRIPT_MODULE.test(module)) return `the type ${type} runs a script`;
  const code = Object.entries(params).find(([name, value]) => SCRIPT_ARG.test(name) && CODE_LIKE.test(value.trim()));
  return code ? `its "${code[0]}" setting holds code` : undefined;
}

function walk(element: XmlElement, visit: (item: XmlElement) => void): void {
  visit(element);
  element.children.forEach((item) => walk(item, visit));
}

/**
 * Rules that would run code from the XML itself: a non-class type, a script-language class, or an argument named
 * like a script that holds code. Importing XML with any of these is refused; scripts belong in files the
 * administrators manage, not in requests. A rule that only names a script file passes.
 */
export function findInlineScripts(workflow: XmlElement): ScriptFinding[] {
  const findings: ScriptFinding[] = [];
  const kinds: Record<string, ScriptFinding['rule']> = { condition: 'condition', validator: 'validator', function: 'post function' };
  for (const action of transitionsElements(workflow)) {
    walk(action, (item) => {
      const reason = kinds[item.name] ? scriptReason(item) : undefined;
      if (reason) findings.push({ transition: `${action.attributes.name ?? '?'} (${action.attributes.id ?? '?'})`, rule: kinds[item.name], reason });
    });
  }
  return findings;
}

function transitionsElements(workflow: XmlElement): XmlElement[] {
  const actions: XmlElement[] = [];
  walk(workflow, (item) => { if (item.name === 'action') actions.push(item); });
  return actions;
}
