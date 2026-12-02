import { asArray, asRecord } from '../../tools/context.js';
import { callJwtAutomation } from './client.js';
import { readRuleTable } from './rule-table.js';
import { defined, settings, text } from './shape.js';
import type { TRIGGER_TYPES } from './schemas.js';

/*
 * Automation rules, from RuleResource under /rest/toolbox-automation/1.0/rule. GET /rule/table needs `start` (0 or
 * more; a page is 20 rules) and filters by STATUS ("true" or "false"), TRIGGER_TYPE (the trigger names) and NAME. One
 * rule is GET /rule/export/{id}, the RuleExportBean the app's own export writes: name, description, creator, status,
 * triggerType, triggerData, configuration and children, each child a RuleEntityExportBean (sequence, type,
 * ruleEntityType SELECTOR, CONDITION or ACTION, configuration, children). Both only read the app's tables;
 * GET /rule/runRuleNow/{id}, which runs a rule, is never called.
 */

export interface RuleSearch {
  name?: string;
  active?: boolean;
  triggerTypes?: Array<typeof TRIGGER_TYPES[number]>;
  start?: number;
}

/** One page of Jira Workflow Toolbox's automation rules. */
export async function getAutomationRules({ name, active, triggerTypes, start = 0 }: RuleSearch) {
  const answer = asRecord(await callJwtAutomation({
    method: 'GET',
    url: '/rule/table',
    query: defined({ start, NAME: name, STATUS: active === undefined ? undefined : String(active), TRIGGER_TYPE: triggerTypes }),
  }, 'Jira Workflow Toolbox\'s automation rules'));
  return { start, ...readRuleTable(typeof answer.html === 'string' ? answer.html : '') };
}

interface RuleStep {
  sequence?: unknown;
  kind?: unknown;
  type?: unknown;
  settings?: unknown;
  steps?: RuleStep[];
}

function describeStep(value: unknown): RuleStep {
  const step = asRecord(value);
  const children = asArray(step.children).map(describeStep);
  return defined({
    sequence: step.sequence,
    kind: step.ruleEntityType,
    type: step.type,
    settings: settings(step.configuration),
    steps: children.length ? children : undefined,
  });
}

/** One automation rule as the app exports it: its trigger and its selectors, conditions and actions in order. */
export async function getAutomationRule(ruleId: number) {
  const rule = asRecord(await callJwtAutomation({
    method: 'GET', url: '/rule/export/{id}', path: { id: ruleId },
  }, `Automation rule ${ruleId}`));
  const steps = asArray(rule.children).map(describeStep);
  return defined({
    id: ruleId,
    name: rule.name,
    description: text(rule.description),
    active: rule.status,
    creator: rule.creator,
    triggerType: rule.triggerType,
    triggerData: rule.triggerData,
    trigger: settings(rule.configuration),
    steps: steps.length ? steps : undefined,
  });
}
