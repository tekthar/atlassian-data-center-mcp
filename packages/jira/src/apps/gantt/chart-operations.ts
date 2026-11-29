import { asArray, asRecord } from '../../tools/context.js';
import { callGantt, startGanttRequest } from './client.js';

/*
 * Charts, baselines and leveling runs as Gantt's public API answers them: RestGanttChart (id, structureId, name,
 * startDate, configId, configName, createdAt, creator), RestBaseline (id, ganttId, name, createdAt, creator, type,
 * params) and RestLevelingInfo (ganttId, user, progress, startDay, resources, options). Each structure has one chart,
 * its main chart; GET /gantt/ lists the charts of the structures the user may view.
 */

export interface ChartRef {
  structureId?: number;
  ganttId?: number;
}

export const defined = (entries: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined && value !== null && value !== ''));

export function describeChart(value: unknown) {
  const chart = asRecord(value);
  return defined({
    ganttId: chart.id,
    structureId: chart.structureId,
    name: chart.name,
    startDate: chart.startDate,
    configName: chart.configName,
    configId: chart.configId,
    created: chart.createdAt,
    creator: chart.creator,
  });
}

function describeBaseline(value: unknown) {
  const baseline = asRecord(value);
  const params = asRecord(baseline.params);
  return defined({
    baselineId: baseline.id,
    ganttId: baseline.ganttId,
    name: baseline.name,
    type: baseline.type,
    created: baseline.createdAt,
    creator: baseline.creator,
    params: Object.keys(params).length ? params : undefined,
  });
}

/** Charts by structure, by name, one by id, or every chart you may see. */
export async function getCharts({ structureId, name, ganttId }: ChartRef & { name?: string }) {
  if (ganttId) return { charts: [describeChart(await callGantt({ method: 'GET', url: '/gantt/{ganttId}', path: { ganttId } }, `Gantt chart ${ganttId}`))] };
  const found = await callGantt({ method: 'GET', url: '/gantt/', query: defined({ structureId, name }) }, 'The Gantt charts');
  return { charts: asArray(found).map(describeChart) };
}

/** The chart for a structure or a chart id; a structure without a chart is reported as such. */
export async function resolveChart({ structureId, ganttId }: ChartRef) {
  const { charts } = await getCharts({ structureId, ganttId });
  const chart = charts[0];
  if (!chart?.ganttId) throw new Error(`Structure ${structureId} has no Gantt chart, or you may not view it.`);
  return chart as { ganttId: number; structureId: number; name?: string };
}

/** A chart's baselines, the saved schedules to compare it against. */
export async function getBaselines(ref: ChartRef) {
  const chart = await resolveChart(ref);
  const baselines = await callGantt({ method: 'GET', url: '/gantt/{ganttId}/baseline', path: { ganttId: chart.ganttId } }, `Gantt chart ${chart.ganttId}`);
  return { ganttId: chart.ganttId, structureId: chart.structureId, baselines: asArray(baselines).map(describeBaseline) };
}

export async function getBaseline(baselineId: number) {
  return describeBaseline(await callGantt({ method: 'GET', url: '/baseline/{baselineId}', path: { baselineId } }, `Baseline ${baselineId}`));
}

/** The leveling run, or null when Gantt answers 404 ("There is no leveling run for specified gantt"). */
async function latestLevelingRun(ganttId: number): Promise<Record<string, unknown> | null> {
  try {
    return asRecord(await startGanttRequest({ method: 'GET', url: '/gantt/{ganttId}/leveling/', path: { ganttId } }));
  } catch (error) {
    if (asRecord(error).status === 404) return null;
    throw error;
  }
}

/** The chart's latest resource leveling run: who started it, from which day, for which resources, and how far it got. */
export async function getLevelingStatus(ref: ChartRef) {
  const chart = await resolveChart(ref);
  const info = await latestLevelingRun(chart.ganttId);
  if (!info) return { ganttId: chart.ganttId, leveling: null, note: 'No resource leveling run is recorded for this chart.' };
  return defined({
    ganttId: chart.ganttId,
    startedBy: info.user,
    progress: info.progress,
    startDay: info.startDay,
    resources: asArray(info.resources).map((resource) => defined(asRecord(resource))),
    options: Object.keys(asRecord(info.options)).length ? info.options : undefined,
  });
}
