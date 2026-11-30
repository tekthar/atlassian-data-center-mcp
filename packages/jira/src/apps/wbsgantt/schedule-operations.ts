import { asArray, asRecord } from '../../tools/context.js';
import { chartFilter, defined, describeChart } from './chart.js';
import { flatten, loadTree, type Row, type Task } from './schedule-tree.js';
import { DEFAULT_ROWS, MAX_ROWS, ONLY_ROWS, type ChartChoice } from './schemas.js';

/*
 * A row is a GanttTask (DefaultWbsManager): type 10 project, 20 version, 30 issue, 31 ticket template, 32 epic, 40
 * sub-task; dates as WBS Gantt formats them; percentDone; and predecessors as DependencyElements, { from, to, type,
 * lag }, where from and to are row ids and type is DependencyType's value: 0 SS, 1 SE, 2 ES, 3 EE.
 */

const KINDS: Record<number, string> = { 10: 'project', 20: 'version', 30: 'issue', 31: 'ticket template', 32: 'epic', 40: 'sub-task' };
const DEPENDENCY_TYPES: Record<number, string> = { 0: 'start-to-start', 1: 'start-to-finish', 2: 'finish-to-start', 3: 'finish-to-finish' };

export interface ScheduleQuery extends ChartChoice {
  only?: typeof ONLY_ROWS[number];
  maxRows?: number;
}

const label = (task: Task | undefined) => (task ? String(task.key ?? task.name ?? task.id) : undefined);
const nameOf = (value: unknown) => asRecord(value).name;

function dependency(value: unknown, labels: Map<string, string>, end: 'from' | 'to') {
  const link = asRecord(value);
  const id = String(link[end]);
  return defined({ task: labels.get(id) ?? id, type: DEPENDENCY_TYPES[Number(link.type)] ?? link.type, lag: link.lag || undefined });
}

function shapeRow({ task, level, parent }: Row, labels: Map<string, string>) {
  const predecessors = asArray(task.predecessors).map((link) => dependency(link, labels, 'from'));
  return defined({
    key: task.key, name: task.name, kind: KINDS[Number(task.type)] ?? task.type, level, parent: label(parent),
    start: task.startDate, end: task.endDate, baselineStart: task.baselineStartDate, baselineEnd: task.baselineEndDate,
    progress: task.percentDone, resolved: task.resolved || undefined, milestone: task.milestone || undefined,
    status: nameOf(task.status), assignee: nameOf(task.responsible), priority: nameOf(task.priority),
    schedulingMode: task.schedulingMode, alert: task.alert,
    issues: Number(task.amountOfTickets) > 0 ? { total: task.amountOfTickets, resolved: task.amountOfResolvedTickets } : undefined,
    predecessors: predecessors.length ? predecessors : undefined,
  });
}

const keeps = (only: ScheduleQuery['only']) => ({ task }: Row) =>
  !only || (only === 'alerts' ? Boolean(task.alert) : only === 'milestones' ? task.milestone === true : task.resolved !== true && Number(task.type) >= 30);

/** The chart's rows with their schedule, a page of them, the labels its dependencies point to resolved. */
export async function getSchedule(query: ScheduleQuery) {
  const maxRows = query.maxRows ?? DEFAULT_ROWS;
  const tree = await loadTree(chartFilter(query), query.projectKey?.toUpperCase(), maxRows);
  const rows = flatten(tree.tasks);
  const labels = new Map(rows.map(({ task }) => [String(task.id), label(task) as string]));
  const kept = rows.filter(keeps(query.only));
  return defined({
    chart: describeChart(query), total: kept.length, truncated: kept.length > maxRows || tree.incomplete || undefined,
    message: tree.message, rows: kept.slice(0, maxRows).map((row) => shapeRow(row, labels)),
  });
}

const dated = (task: Task | undefined, id: unknown, link: Record<string, unknown>) => defined({
  task: label(task) ?? String(id), name: task?.name, start: task?.startDate, end: task?.endDate,
  type: DEPENDENCY_TYPES[Number(link.type)] ?? link.type, lag: link.lag || undefined,
});

/** One issue's predecessors and successors in the chart, with their dates. */
export async function getDependencies(query: ChartChoice & { issueKey: string }) {
  const rows = flatten((await loadTree(chartFilter(query), query.projectKey?.toUpperCase(), MAX_ROWS)).tasks);
  const wanted = query.issueKey.toUpperCase();
  const target = rows.find(({ task }) => String(task.key).toUpperCase() === wanted)?.task;
  if (!target) throw new Error(`${query.issueKey} isn't in this chart. Check the chart, and that you may see the issue.`);
  const byId = new Map(rows.map(({ task }) => [String(task.id), task]));
  const predecessors = asArray(target.predecessors).map(asRecord).map((link) => dated(byId.get(String(link.from)), link.from, link));
  const successors = rows.flatMap(({ task }) => asArray(task.predecessors).map(asRecord)
    .filter((link) => String(link.from) === String(target.id)).map((link) => dated(task, task.id, link)));
  return { chart: describeChart(query), issueKey: wanted, start: target.startDate, end: target.endDate, predecessors, successors };
}
