import { FilterService, IssuetypeService, ProjectService } from '../../jira-client/index.js';
import { startAppRequest } from '../request.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callRoadmaps, PLAN_SETUP_API, PLANS_API } from './client.js';
import { defined, findByTitle, isoTime, listIfAny, type ListQuery } from './operations.js';

/*
 * A plan's planningUnit is PlanningUnit.numericId, its weekdayConfiguration the working days numbered as
 * java.util.Calendar does (Sunday 1 to Saturday 7). Its planTeams are the ids of the plan's links to teams, not of
 * the teams (DeepPlan.getPlanTeams through CollectionUtils.getIdsOfList; JSWSERVER-25274), so only their count is
 * given. The issue hierarchy lists its levels from the bottom: sub-tasks (0), stories (1) and epics (2) are fixed, and
 * any further levels are above epics. The app's own plan bean adds issueSources: { type: Project, Board, Filter or
 * Custom, value: that one's id, title }.
 */

type Bean = Record<string, unknown>;

const ESTIMATE_UNITS = ['story points', 'days', 'hours'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const BASE_LEVELS = ['sub-task', 'story', 'epic'];

const describePlan = (plan: Bean) => defined({
  id: plan.id,
  title: plan.title,
  estimateUnit: typeof plan.planningUnit === 'number' ? ESTIMATE_UNITS[plan.planningUnit] ?? plan.planningUnit : undefined,
  timeZone: plan.timeZone,
  programId: plan.programId,
});

export async function getPlans(query: ListQuery) {
  const { items, ...rest } = await findByTitle(PLANS_API, '/plan', 'plans', query);
  return { plans: items.map(asRecord).map(describePlan), ...rest };
}

/** Working days from Monday, from their Calendar numbers. */
const workingDays = (days: unknown) => listIfAny(asArray(days).map(Number)
  .filter((day) => day >= 1 && day <= 7)
  .sort((a, b) => ((a + 5) % 7) - ((b + 5) % 7))
  .map((day) => WEEKDAYS[day - 1]));

const describeNonWorkingDay = (value: unknown) => {
  const day = asRecord(value);
  return defined({ title: day.title, from: isoTime(day.start), to: isoTime(day.end) });
};

/*
 * The plan bean gives a source's type and id, and on Advanced Roadmaps 11.3 no title, so boards, projects and filters
 * are named from Jira. A name that can't be read is left out.
 */
const SOURCE_NAMES: Record<string, (id: string) => Promise<unknown>> = {
  board: async (id) => asRecord(await startAppRequest('/agile/1.0', { method: 'GET', url: '/board/{id}', path: { id } })).name,
  project: async (id) => asRecord(await ProjectService.getProject(id)).key,
  filter: async (id) => asRecord(await FilterService.getFilter(id)).name,
};

async function describeSource(value: unknown) {
  const source = asRecord(value);
  const type = typeof source.type === 'string' ? source.type.toLowerCase() : undefined;
  const lookUp = type ? SOURCE_NAMES[type] : undefined;
  const name = source.title ?? (lookUp && source.value !== undefined ? await lookUp(String(source.value)).catch(() => undefined) : undefined);
  return defined({ type, id: source.value, name });
}

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** The projects, boards and filters the plan's issues come from, or why they could not be read. */
async function planSources(planId: number) {
  try {
    const plan = asRecord(await callRoadmaps(PLAN_SETUP_API, { method: 'GET', url: '/plans/{id}', path: { id: planId } }, `Plan ${planId}`));
    return { sources: await Promise.all(asArray(plan.issueSources).map(describeSource)) };
  } catch (error) {
    return { sourcesUnavailable: reason(error) };
  }
}

/** A plan's sources, team count, excluded releases, working and non-working days, and scheduling defaults. */
export async function getPlan(planId: number) {
  const plan = asRecord(await callRoadmaps(PLANS_API, { method: 'GET', url: '/plan/{id}', path: { id: planId } }, `Plan ${planId}`));
  return defined({
    ...describePlan(plan),
    ...await planSources(planId),
    teamCount: asArray(plan.planTeams).length,
    excludedReleaseIds: listIfAny(asArray(plan.excludedVersions)),
    workingDays: workingDays(plan.weekdayConfiguration),
    nonWorkingDays: listIfAny(asArray(plan.nonWorkingDays).map(describeNonWorkingDay)),
    hoursPerDay: plan.hoursPerDay,
    defaultTeamWeeklyCapacity: plan.defaultTeamWeeklyCapacity,
    defaultVelocity: plan.globalDefaultVelocity,
  });
}

async function issueTypeNames(): Promise<Map<string, unknown>> {
  try {
    const types = asArray(await IssuetypeService.getIssueAllTypes()).map(asRecord);
    return new Map(types.map((type) => [String(type.id), type.name]));
  } catch {
    return new Map();
  }
}

const levelKind = (level: number) => BASE_LEVELS[level] ?? 'above epic';

/** The issue hierarchy levels from the top, each with its issue types. */
export async function getHierarchy() {
  const [levels, names] = await Promise.all([
    callRoadmaps(PLANS_API, { method: 'GET', url: '/hierarchy' }, 'The issue hierarchy'),
    issueTypeNames(),
  ]);
  const described = asArray(levels).map(asRecord).map((level) => defined({
    level: level.id,
    title: level.title,
    kind: typeof level.id === 'number' ? levelKind(level.id) : undefined,
    issueTypes: asArray(level.issueTypeIds).map((id) => defined({ id: String(id), name: names.get(String(id)) })),
  }));
  return { levels: described.reverse() };
}
