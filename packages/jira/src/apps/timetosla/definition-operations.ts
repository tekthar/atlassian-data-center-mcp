import { ProjectService, StatusService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callTimeToSla, NEEDS } from './client.js';
import { defined, listOrNothing } from './operations.js';

/*
 * SLA definitions are the app's SlaRepresentation, written from its fields, so absent values are left out. The clock
 * starts and stops on statuses (originStatusId, targetStatusId), date fields (custom field ids in slaStartDateField and
 * slaEndDateField, system fields in slaStartIssueField and slaEndIssueField) or comments, as slaOriginType and
 * slaTargetType say. pauseSlaArray lists the status ids that pause it and projectIds the project ids. The goal is
 * slaValueAsTimeString, or a date or text field, as slaValueType says. The calendar is calendarId (workingTimeId in
 * Appfire's older examples), left out for 7x24, which saving calls -1. notMuchTime is the percentage of the goal after
 * which an SLA is critical.
 */

const SIDES = {
  start: { type: 'slaOriginType', statuses: 'originStatusId', dateField: 'slaStartDateField', issueField: 'slaStartIssueField', commentType: 'originCommentType', commentUsers: 'originCommentUsers' },
  stop: { type: 'slaTargetType', statuses: 'targetStatusId', dateField: 'slaEndDateField', issueField: 'slaEndIssueField', commentType: 'targetCommentType', commentUsers: 'targetCommentUsers' },
} as const;

interface JiraNames {
  statuses: Map<string, string>;
  projects: Map<string, string>;
}

/** Ids to names, or none when Jira won't list them, in which case definitions keep the ids. */
async function namesOf(list: () => Promise<unknown>, label: 'name' | 'key'): Promise<Map<string, string>> {
  try {
    return new Map(asArray(await list()).map(asRecord).map((item) => [String(item.id), String(item[label])]));
  } catch {
    return new Map();
  }
}

/** Status names, and project keys when some definition is limited to projects. */
async function jiraNames(definitions: Record<string, unknown>[]): Promise<JiraNames> {
  const anyProjects = definitions.some((sla) => asArray(sla.projectIds).length > 0);
  const [statuses, projects] = await Promise.all([
    namesOf(() => StatusService.getStatuses(), 'name'),
    anyProjects ? namesOf(() => ProjectService.getAllProjects(), 'key') : new Map<string, string>(),
  ]);
  return { statuses, projects };
}

const named = (ids: unknown, names: Map<string, string>) => listOrNothing(asArray(ids).map((id) => names.get(String(id)) ?? id));
const customField = (id: unknown) => (typeof id === 'number' && id > 0 ? `customfield_${id}` : undefined);

function conditionOf(sla: Record<string, unknown>, side: keyof typeof SIDES, statuses: Map<string, string>) {
  const keys = SIDES[side];
  if (sla[keys.type] === 'COMMENT') return defined({ comment: sla[keys.commentType] ?? 'ANY', by: sla[keys.commentUsers] });
  const condition = defined({ statuses: named(sla[keys.statuses], statuses), dateField: sla[keys.issueField] ?? customField(sla[keys.dateField]) });
  return Object.keys(condition).length ? condition : undefined;
}

function calendarOf(sla: Record<string, unknown>) {
  const id = Number(sla.calendarId ?? sla.workingTimeId ?? -1);
  return id > 0 ? { calendarId: id } : { calendar: '7x24' };
}

function describeDefinition(value: unknown, names: JiraNames) {
  const sla = asRecord(value);
  return defined({
    id: sla.id,
    name: sla.description,
    goal: sla.slaValueAsTimeString,
    goalType: sla.slaValueType,
    goalField: sla.slaNegotiationDateIssueFieldKey ?? customField(sla.slaNegotiationDateFieldId) ?? customField(sla.slaTextFieldId),
    start: conditionOf(sla, 'start', names.statuses),
    pausedIn: named(sla.pauseSlaArray, names.statuses),
    stop: conditionOf(sla, 'stop', names.statuses),
    resetOn: listOrNothing(asArray(sla.resetSlaArray)),
    projects: named(sla.projectIds, names.projects),
    workflow: sla.workflowName,
    priorityId: sla.priorityId,
    jql: sla.jqlString,
    ...calendarOf(sla),
    atRiskFromPercent: sla.notMuchTime === undefined || sla.notMuchTime === null ? undefined : Number(sla.notMuchTime),
    everyTransition: sla.multipleTransition,
    onlyFirstTime: sla.onlyFirstExecution,
    cycle: sla.slaCycleType,
    frozen: sla.frozen === true ? true : undefined,
  });
}

function loadDefinitions(slaId?: number): Promise<unknown> {
  if (slaId === undefined) return callTimeToSla({ method: 'GET', url: '/sla/allSlas' }, 'The SLA definitions', NEEDS.definitions);
  return callTimeToSla({ method: 'GET', url: '/sla/{slaId}', path: { slaId } }, `SLA ${slaId}`, NEEDS.definitions);
}

/**
 * All SLA definitions, those whose name contains some text, or one, with status and project names from Jira, from the
 * older /sla routes, for a Time to SLA that doesn't serve /sla-configurations.
 */
export async function getLegacySlaDefinitions(slaId?: number, name?: string) {
  const answer = await loadDefinitions(slaId);
  const wanted = name?.toLowerCase();
  const slas = (Array.isArray(answer) ? answer : [answer]).map(asRecord)
    .filter((sla) => !wanted || String(sla.description ?? '').toLowerCase().includes(wanted));
  const names = await jiraNames(slas);
  return { total: slas.length, slas: slas.map((sla) => describeDefinition(sla, names)) };
}
