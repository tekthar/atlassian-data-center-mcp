import { asArray, asRecord } from '../../tools/context.js';
import { callStructure } from '../structure/client.js';
import type { ForestRow } from '../structure/forest.js';
import { defined } from './chart-operations.js';

/*
 * Gantt exposes each row's schedule as Structure attributes (GanttAttributeSpecs, GanttAttributeProvider), loaded for
 * the structure's main chart through Structure's POST /rest/structure/2.0/value. `time` values are epoch milliseconds
 * and `duration` values milliseconds of working time; params { baselineRef: { id } } read gantt.start and
 * gantt.finish from a baseline instead (BaselineAttributeLoaderUtilsKt.extractBaselineId).
 */

export interface AttributeSpec {
  id: string;
  format: 'text' | 'time' | 'duration' | 'number' | 'boolean';
  params?: Record<string, unknown>;
  as: string;
}

const VALUE_CHUNK = 200;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

export const ROW_LABELS: AttributeSpec[] = [
  { id: 'key', format: 'text', as: 'key' },
  { id: 'summary', format: 'text', as: 'summary' },
];

export const SCHEDULE: AttributeSpec[] = [
  { id: 'gantt.type', format: 'text', as: 'barType' },
  { id: 'gantt.start', format: 'time', as: 'start' },
  { id: 'gantt.finish', format: 'time', as: 'finish' },
  { id: 'gantt.milestoneDate', format: 'time', as: 'milestoneDate' },
  { id: 'gantt.duration', format: 'duration', as: 'duration' },
  { id: 'gantt.progress', format: 'number', as: 'progress' },
  { id: 'gantt.criticalPath', format: 'boolean', as: 'critical' },
  { id: 'gantt.totalSlack', format: 'duration', as: 'totalSlack' },
  { id: 'gantt.schedulingMode', format: 'text', as: 'schedulingMode' },
  { id: 'gantt.schedulingError', format: 'text', as: 'schedulingError' },
  { id: 'gantt.resource', format: 'text', as: 'resource' },
];

export const baselineDates = (baselineId: number): AttributeSpec[] => [
  { id: 'gantt.start', format: 'time', as: 'start' },
  { id: 'gantt.finish', format: 'time', as: 'finish' },
  { id: 'gantt.start', format: 'time', params: { baselineRef: { id: baselineId } }, as: 'baselineStart' },
  { id: 'gantt.finish', format: 'time', params: { baselineRef: { id: baselineId } }, as: 'baselineFinish' },
];

const specKey = (spec: unknown) => {
  const { id, format, params } = asRecord(spec);
  return `${id}|${format}|${asRecord(asRecord(params).baselineRef).id ?? ''}`;
};

type RowValues = Map<number, Record<string, unknown>>;

/**
 * Each answered column's name. Columns are matched to the attributes asked by id, format and baseline; when that is
 * ambiguous, because the answer leaves the params out, by the order they were asked in, as long as the ids agree.
 */
export function columnNames(specs: AttributeSpec[], columns: Record<string, unknown>[]): string[] {
  const names = new Map(specs.map((spec) => [specKey(spec), spec.as]));
  const byKey = columns.map((column) => names.get(specKey(column.attribute)));
  const unambiguous = byKey.every(Boolean) && new Set(byKey).size === byKey.length;
  return columns.map((column, index) => {
    const id = String(asRecord(column.attribute).id);
    if (!unambiguous && specs[index]?.id === id) return specs[index].as;
    return byKey[index] ?? id;
  });
}

async function loadChunk(structureId: number, rowIds: number[], specs: AttributeSpec[], into: RowValues) {
  const attributes = specs.map(({ id, format, params }) => defined({ id, format, params }));
  const response = asRecord(await callStructure({
    method: 'POST', url: '/value', body: { requests: [{ forestSpec: { structureId }, rows: rowIds, attributes }] },
  }, `Structure ${structureId}`));
  const answer = asRecord(asArray(response.responses)[0]);
  const columns = asArray(answer.data).map(asRecord);
  const names = columnNames(specs, columns);
  asArray(answer.rows).forEach((rowId, index) => into.set(Number(rowId), Object.fromEntries(
    columns.map((column, columnIndex) => [names[columnIndex], asArray(column.values)[index]]),
  )));
  for (const rowId of asArray(answer.inaccessibleRows)) into.set(Number(rowId), { inaccessible: true });
}

/** Each row's values by rowId, asked for in chunks Structure handles comfortably. */
export async function loadValues(structureId: number, rowIds: number[], specs: AttributeSpec[]): Promise<RowValues> {
  const values: RowValues = new Map();
  for (let start = 0; start < rowIds.length; start += VALUE_CHUNK) {
    await loadChunk(structureId, rowIds.slice(start, start + VALUE_CHUNK), specs, values);
  }
  return values;
}

export const isoDate = (value: unknown) => (typeof value === 'number' && value > 0 ? new Date(value).toISOString() : undefined);
export const hours = (value: unknown) => (typeof value === 'number' ? Math.round((value / HOUR_MS) * 100) / 100 : undefined);
export const daysBetween = (from: unknown, to: unknown) =>
  (typeof from === 'number' && typeof to === 'number' && from > 0 && to > 0 ? Math.round(((to - from) / DAY_MS) * 10) / 10 : undefined);

/** A row with its Gantt schedule, times as ISO dates and durations in working hours. */
export function describeScheduleRow(row: ForestRow, values: Record<string, unknown> = {}) {
  if (values.inaccessible) return { rowId: row.rowId, depth: row.depth, inaccessible: true };
  return defined({
    rowId: row.rowId,
    depth: row.depth,
    item: row.type === 'issue' ? undefined : `${row.type} ${row.itemId}`,
    key: values.key,
    summary: values.summary,
    barType: values.barType,
    start: isoDate(values.start),
    finish: isoDate(values.finish),
    milestoneDate: isoDate(values.milestoneDate),
    durationHours: hours(values.duration),
    progress: values.progress,
    critical: values.critical === true ? true : undefined,
    totalSlackHours: hours(values.totalSlack),
    schedulingMode: values.schedulingMode,
    schedulingError: values.schedulingError,
    resource: values.resource,
  });
}
