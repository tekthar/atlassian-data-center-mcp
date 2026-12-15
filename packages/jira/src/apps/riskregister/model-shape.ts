import { asArray, asRecord } from '../../tools/context.js';

/*
 * A risk model has a probability scale, an impact scale and levels of risk, and maps each pair of a probability and an
 * impact to a level. Each step of a scale has a rank. Risk Register keeps the options of its Impact and Probability
 * fields in rank order, highest first, and takes the step an issue's option picks from the option's position.
 */

export type Entry = Record<string, unknown>;

export const defined = <T extends Entry>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

export const text = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value : undefined);

const magnitude = (value: unknown) => (value === null || value === undefined || value === '' ? undefined : Number(value));

/** A scale's steps, or the levels of risk, highest rank first. */
const byRankDesc = (steps: unknown): Entry[] => asArray(steps).map(asRecord).sort((a, b) => Number(b.rank) - Number(a.rank));

/** The parts of a model the tools read, with the level of risk each impact and probability pair maps to. */
export interface ModelView {
  id: number;
  name?: string;
  impacts: Entry[];
  probabilities: Entry[];
  levels: Entry[];
  rowsAreImpact: boolean;
  levelName: (impactId: unknown, probabilityId: unknown) => string | undefined;
}

export function readModel(value: unknown): ModelView {
  const model = asRecord(value);
  const levels = byRankDesc(model.levelsOfRisk);
  const levelNames = new Map(levels.map((level) => [String(level.id), text(level.name)]));
  const mapped = new Map(asArray(model.mappings).map(asRecord).map((mapping) => [`${mapping.i}:${mapping.p}`, String(mapping.l)]));
  return {
    id: Number(model.id),
    name: text(model.name),
    impacts: byRankDesc(model.impacts),
    probabilities: byRankDesc(model.probabs),
    levels,
    rowsAreImpact: !/probab/i.test(String(model.orientation ?? '')),
    levelName: (impactId, probabilityId) => levelNames.get(mapped.get(`${impactId}:${probabilityId}`) ?? ''),
  };
}

const shapeStep = (step: Entry) =>
  defined({ name: text(step.name), description: text(step.description), magnitude: magnitude(step.magnitude) });

/** The matrix as the app draws it: a row per step of one scale, highest first, with a level per step of the other. */
function shapeMatrix(view: ModelView) {
  const [rows, columns] = view.rowsAreImpact ? [view.impacts, view.probabilities] : [view.probabilities, view.impacts];
  const level = (row: Entry, column: Entry) =>
    (view.rowsAreImpact ? view.levelName(row.id, column.id) : view.levelName(column.id, row.id)) ?? null;
  return {
    rowsAre: view.rowsAreImpact ? 'impact' : 'probability',
    columns: columns.map((column) => text(column.name) ?? null),
    rows: rows.map((row) => ({ name: text(row.name) ?? null, levels: columns.map((column) => level(row, column)) })),
  };
}

/** A model's scales, levels and matrix. */
export function shapeModel(value: unknown) {
  const view = readModel(value);
  return {
    probabilities: view.probabilities.map(shapeStep),
    impacts: view.impacts.map(shapeStep),
    levels: view.levels.map(shapeStep),
    matrix: shapeMatrix(view),
  };
}

/** Whether a model is the default, which applies to every project without one of its own, and the projects it names. */
export function contextOf(model: Entry): { isDefault: boolean; projects: Entry[] } {
  const context = asRecord(model.context);
  const expanded = asRecord(context['project-expanded']);
  const projects = expanded.projects !== undefined
    ? asArray(expanded.projects).map(asRecord)
    : asArray(asRecord(context.project).projectIds).map((id) => ({ id }));
  return { isDefault: model.default === true || 'singleton' in context, projects };
}
