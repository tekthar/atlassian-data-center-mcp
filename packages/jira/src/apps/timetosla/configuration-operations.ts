import { PriorityService, ProjectService, StatusService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callTimeToSla, NEEDS } from './client.js';
import { getLegacySlaDefinitions } from './definition-operations.js';
import { defined, listOrNothing } from './operations.js';

/*
 * Time to SLA 12 keeps its SLAs as SlaConfigurations, served by GET /sla-configurations and /sla-configurations/{id}:
 * a name, projectIds, jql, workflow, calculationMethod and criticalThresholdPercentage; eventRules, each an eventType
 * (START, STOP, PAUSE, RESUME, RESET, INVALIDATE) with a context typed by `type`: DATE_FIELD or DATE_TIME_FIELD with a
 * fieldId, FIRST_COMMENT with visibility and userFilterType, or CHANGE_HISTORY with fieldKey, fieldChangeType and
 * values; intervalRules (PAUSE_ON or COUNT_ON while a FIELD_CONDITION holds); and goals, each a goalType
 * (FIXED_DURATION with context.duration, or a field), a calendarId (none for 7x24), priorityIdList, jql and enabled.
 * The older /sla routes still answer, but describe these SLAs without their rules and goals, so they are used only
 * where /sla-configurations isn't served.
 */

interface Names {
  statuses: Map<string, string>;
  projects: Map<string, string>;
  priorities: Map<string, string>;
  calendars: Map<string, string>;
}

/** Ids to names, or none when the list can't be read, in which case the ids are kept. */
async function namesOf(list: () => Promise<unknown>, label: string): Promise<Map<string, string>> {
  try {
    return new Map(asArray(await list()).map(asRecord).map((item) => [String(item.id), String(item[label])]));
  } catch {
    return new Map();
  }
}

const loadNames = async (): Promise<Names> => {
  const [statuses, projects, priorities, calendars] = await Promise.all([
    namesOf(() => StatusService.getStatuses(), 'name'),
    namesOf(() => ProjectService.getAllProjects(), 'key'),
    namesOf(() => PriorityService.getPriorities(), 'name'),
    namesOf(() => callTimeToSla({ method: 'GET', url: '/calendars' }, 'The calendars', NEEDS.calendars), 'name'),
  ]);
  return { statuses, projects, priorities, calendars };
};

const named = (ids: unknown, names: Map<string, string>) => listOrNothing(asArray(ids).map((id) => names.get(String(id)) ?? id));

/** What sets a rule off, from its typed context. */
function triggerOf(value: unknown, names: Names) {
  const context = asRecord(value);
  if (context.type === 'FIRST_COMMENT') {
    return defined({ comment: String(context.visibility ?? 'any').toLowerCase(), by: context.userFilterType === 'ALL' ? undefined : [context.userFilterType, context.userFilterValue].filter(Boolean).join(' ') });
  }
  if (context.type === 'DATE_FIELD' || context.type === 'DATE_TIME_FIELD') return { dateField: context.fieldId };
  const statuses = context.fieldKey === 'status' ? names.statuses : new Map<string, string>();
  return defined({ field: context.fieldKey, change: context.fieldChangeType, condition: context.fieldValueCondition, values: named(context.values, statuses) });
}

function rulesOf(sla: Record<string, unknown>, eventTypes: string[], names: Names) {
  const events = asArray(sla.eventRules).map(asRecord).filter((rule) => eventTypes.includes(String(rule.eventType)))
    .map((rule) => (eventTypes.length > 1 ? { on: String(rule.eventType).toLowerCase(), ...triggerOf(rule.context, names) } : triggerOf(rule.context, names)));
  return listOrNothing(events);
}

function intervalsOf(sla: Record<string, unknown>, names: Names) {
  return listOrNothing(asArray(sla.intervalRules).map(asRecord).map((rule) => ({
    [rule.intervalType === 'COUNT_ON' ? 'countOnlyWhile' : 'pausedWhile']: triggerOf(rule.context, names),
  })));
}

function goalOf(value: unknown, names: Names) {
  const goal = asRecord(value);
  const context = asRecord(goal.context);
  const calendarId = goal.calendarId;
  return defined({
    goal: goal.goalType === 'FIXED_DURATION' ? context.duration : undefined,
    goalType: goal.goalType === 'FIXED_DURATION' ? undefined : goal.goalType,
    goalField: context.fieldId ?? context.customFieldId,
    calendar: calendarId === null || calendarId === undefined ? '7x24' : names.calendars.get(String(calendarId)) ?? calendarId,
    priorities: named(goal.priorityIdList, names.priorities),
    jql: goal.jql,
    enabled: goal.enabled === false ? false : undefined,
  });
}

function describeConfiguration(value: unknown, names: Names) {
  const sla = asRecord(value);
  return defined({
    id: sla.id,
    name: sla.name,
    enabled: sla.enabled === false ? false : undefined,
    projects: named(sla.projectIds, names.projects),
    jql: sla.jql,
    workflow: sla.workflow,
    start: rulesOf(sla, ['START'], names),
    stop: rulesOf(sla, ['STOP'], names),
    pause: listOrNothing([...(rulesOf(sla, ['PAUSE', 'RESUME'], names) ?? []), ...(intervalsOf(sla, names) ?? [])]),
    reset: rulesOf(sla, ['RESET', 'INVALIDATE'], names),
    goals: listOrNothing(asArray(sla.goals).map((goal) => goalOf(goal, names))),
    cycle: sla.calculationMethod,
    atRiskFromPercent: sla.criticalThresholdPercentage,
  });
}

const isNotFound = (error: unknown) => asRecord(error).status === 404 || /\(404\)/.test(String(asRecord(error).message));

async function loadConfigurations(slaId?: number): Promise<unknown[] | undefined> {
  try {
    const answer = await callTimeToSla(slaId === undefined
      ? { method: 'GET', url: '/sla-configurations' }
      : { method: 'GET', url: '/sla-configurations/{slaId}', path: { slaId } }, slaId === undefined ? 'The SLA definitions' : `SLA ${slaId}`, NEEDS.definitions);
    return Array.isArray(answer) ? answer : [answer];
  } catch (error) {
    // An unknown SLA answers 400 here, so a 404 means the route isn't served.
    if (isNotFound(error)) return undefined;
    throw error;
  }
}

/** All SLA definitions, those whose name contains some text, or one, with their rules and goals by name. */
export async function getSlaDefinitions(slaId?: number, name?: string) {
  const configurations = await loadConfigurations(slaId);
  if (!configurations) return getLegacySlaDefinitions(slaId, name);
  const wanted = name?.toLowerCase();
  const slas = configurations.map(asRecord).filter((sla) => !wanted || String(sla.name ?? '').toLowerCase().includes(wanted));
  const names = await loadNames();
  return { total: slas.length, slas: slas.map((sla) => describeConfiguration(sla, names)) };
}
