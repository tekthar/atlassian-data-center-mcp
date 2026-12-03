import { asArray, asRecord } from '../../tools/context.js';

/*
 * Issue Templates answers with Jackson. The template tree (NavigatorResource) is { groups: [{ id, name, icon, items,
 * notGrouped }] }, each item a template issue as { id, name, icon, disabled, tooltipMsg }. The create dialog's options
 * (TemplateOptionsResource) are { results: [{ text, children: [{ id, text, epic, hasSubtask }] }], pagination:
 * { more } }, grouped by category, where `id` is the app's own template id. Default templates are DefaultTemplateDTOs:
 * the project, issue type or service desk request type, the template's id and its issue's id, and the transitions it
 * runs after creating the issue.
 */

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

const yes = (value: unknown) => (value === true ? true : undefined);

export function shapeTreeGroup(value: unknown) {
  const group = asRecord(value);
  const templates = asArray(group.items).map(asRecord).map((item) => defined({
    id: item.id,
    name: item.name,
    disabled: yes(item.disabled ?? item.isDisabled),
    note: item.tooltipMsg,
  }));
  return defined({ group: group.notGrouped === true ? 'Not grouped' : group.name, templates });
}

export function shapeOptionGroup(value: unknown) {
  const group = asRecord(value);
  const templates = asArray(group.children).map(asRecord).map((option) => defined({
    id: option.id,
    name: option.text,
    epic: yes(option.epic),
    hasSubTasks: yes(option.hasSubtask),
  }));
  return defined({ category: group.text, templates });
}

function shapeTransition(value: unknown) {
  const transition = asRecord(value);
  return defined({ workflow: transition.workflowName, transition: transition.actionName, transitionId: transition.actionId });
}

export function shapeDefault(value: unknown) {
  const entry = asRecord(value);
  const transitions = asArray(entry.transitions).map(shapeTransition);
  return defined({
    issueTypeId: entry.issueTypeId,
    requestTypeId: entry.requestTypeId,
    serviceDesk: yes(entry.serviceDesk),
    templateId: entry.templateId,
    templateIssueId: entry.templateIssueId,
    transitionsAfterCreate: transitions.length ? transitions : undefined,
  });
}
