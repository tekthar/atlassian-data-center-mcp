import { scopeRows, type ForestRow } from '../structure/forest.js';
import { loadForest } from '../structure/operations.js';
import { getBaseline, resolveChart, type ChartRef } from './chart-operations.js';
import {
  baselineDates, daysBetween, describeScheduleRow, isoDate, loadValues, ROW_LABELS, SCHEDULE, type AttributeSpec,
} from './schedule-values.js';
import { MAX_SCANNED_ROWS, type SCHEDULE_FILTERS } from './schemas.js';

/*
 * A schedule is read row by row: the structure's rows from Structure's forest, then Gantt's attributes for a page of
 * them. A filter needs every row's values first, so it looks through at most MAX_SCANNED_ROWS rows and says so.
 */

interface Page {
  offset?: number;
  limit?: number;
}

type Described = Record<string, unknown>;

/** A page of described rows: all rows, or only those `keep` accepts among the first MAX_SCANNED_ROWS. */
async function pageOfRows(structureId: number, rows: ForestRow[], specs: AttributeSpec[],
  describe: (row: ForestRow, values?: Record<string, unknown>) => Described, keep: ((row: Described) => boolean) | undefined,
  { offset = 0, limit = 50 }: Page) {
  const candidates = keep ? rows.slice(0, MAX_SCANNED_ROWS) : rows.slice(offset, offset + limit);
  const values = candidates.length ? await loadValues(structureId, candidates.map((row) => row.rowId), specs) : new Map();
  const described = candidates.map((row) => describe(row, values.get(row.rowId)));
  const matching = keep ? described.filter(keep) : described;
  const page = keep ? matching.slice(offset, offset + limit) : matching;
  const total = keep ? matching.length : rows.length;
  return {
    totalRows: total,
    offset,
    rows: page,
    ...(offset + page.length < total ? { nextOffset: offset + page.length } : {}),
    ...(keep && rows.length > MAX_SCANNED_ROWS ? { note: `Only the first ${MAX_SCANNED_ROWS} of ${rows.length} rows were looked through.` } : {}),
  };
}

const FILTERS: Record<(typeof SCHEDULE_FILTERS)[number], (row: Described) => boolean> = {
  critical: (row) => row.critical === true,
  errors: (row) => Boolean(row.schedulingError),
  milestones: (row) => Boolean(row.milestoneDate) || String(row.barType ?? '').toLowerCase() === 'milestone',
};

export interface ScheduleRequest extends ChartRef, Page {
  only?: (typeof SCHEDULE_FILTERS)[number];
  maxDepth?: number;
}

/** The chart's schedule: each row's dates, duration, progress, slack, critical path and scheduling errors. */
export async function getSchedule({ structureId, ganttId, only, maxDepth, ...page }: ScheduleRequest) {
  const chart = await resolveChart({ structureId, ganttId });
  const rows = scopeRows((await loadForest(chart.structureId)).rows, undefined, maxDepth);
  const result = await pageOfRows(chart.structureId, rows, [...ROW_LABELS, ...SCHEDULE], describeScheduleRow, only && FILTERS[only], page);
  return { ganttId: chart.ganttId, structureId: chart.structureId, chart: chart.name, ...(only ? { only } : {}), ...result };
}

function describeMove(row: ForestRow, values: Record<string, unknown> = {}): Described {
  if (values.inaccessible) return { rowId: row.rowId, depth: row.depth, inaccessible: true };
  const startMoved = daysBetween(values.baselineStart, values.start);
  const finishMoved = daysBetween(values.baselineFinish, values.finish);
  const inBaseline = typeof values.baselineStart === 'number' || typeof values.baselineFinish === 'number';
  return Object.fromEntries(Object.entries({
    rowId: row.rowId, depth: row.depth, key: values.key, summary: values.summary,
    start: isoDate(values.start), finish: isoDate(values.finish),
    baselineStart: isoDate(values.baselineStart), baselineFinish: isoDate(values.baselineFinish),
    startMovedDays: startMoved, finishMovedDays: finishMoved,
    ...(inBaseline ? {} : { notInBaseline: true }),
  }).filter(([, value]) => value !== undefined && value !== null && value !== ''));
}

const moved = (row: Described) => Boolean(row.startMovedDays) || Boolean(row.finishMovedDays);

/** How each row's start and finish moved since a baseline, in calendar days; later is positive. */
export async function compareToBaseline({ baselineId, onlyMoved, ...page }: Page & { baselineId: number; onlyMoved?: boolean }) {
  const baseline = await getBaseline(baselineId);
  const chart = await resolveChart({ ganttId: Number(baseline.ganttId) });
  const rows = (await loadForest(chart.structureId)).rows;
  const result = await pageOfRows(chart.structureId, rows, [...ROW_LABELS, ...baselineDates(baselineId)], describeMove, onlyMoved ? moved : undefined, page);
  return { baseline: { baselineId, name: baseline.name, created: baseline.created }, ganttId: chart.ganttId, structureId: chart.structureId, ...result };
}
