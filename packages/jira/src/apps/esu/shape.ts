import { asArray, asRecord } from '../../tools/context.js';

/*
 * The app answers an issue's sum-up with a result for each field its panel shows, keyed by the field's id, beside the
 * panel's settings for each field and the Jira fields they name. A result is one of a few shapes: a sum, a sum split
 * into resolved and unresolved issues, time spent and estimated, issues counted by status category or fix version, a
 * progress bar, or several sums at once. The tools keep the numbers and names, and leave out colours and
 * the panel's layout.
 */

type Json = Record<string, unknown>;

/** The fields the app sums itself, which Jira has no name for. */
const BUILT_IN: Record<string, string> = {
  time: 'Time tracking',
  completedIssues: 'Completed issues',
  statusProgress: 'Progress by status category',
  attachments: 'Attachments',
  comments: 'Comments',
  version: 'Fix versions',
  issueLinks: 'Issue links',
  flags: 'Flagged issues',
  'calculated-progress': 'Calculated progress',
  'value-container': 'Value container',
  'custom-time-progress': 'Custom time progress',
  calculatedRemainingTime: 'Calculated remaining time',
  calculatedOriginalEstimate: 'Calculated original estimate',
};

const NUMBERS = [
  'value', 'totalValue', 'resolvedValue', 'unresolvedValue', 'budget', 'timeSpent', 'originalEstimate',
  'remainingEstimate', 'maxValue', 'total',
];

const isSet = (entry: unknown) => entry !== undefined && entry !== null && entry !== '';

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => isSet(entry))) as Partial<T>;

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
const numberOf = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);

/** Issues counted by status category, from `{statusCategories: {id: {count, statusCategory}}}`. */
const byStatusCategory = (value: unknown) => Object.values(asRecord(value)).map(asRecord).map((entry) => {
  const category = asRecord(entry.statusCategory);
  return defined({ name: text(category.name), key: text(category.key), count: numberOf(entry.count) });
});

/** Issues counted by fix version, from `{versions: {id: {count, version}}}`. */
const byVersion = (value: unknown) => Object.values(asRecord(value)).map(asRecord).map((entry) => {
  const version = asRecord(entry.version);
  return defined({
    name: text(version.name), released: flag(version.isReleased), archived: flag(version.archived),
    releaseDate: text(version.releaseDate), count: numberOf(entry.count),
  });
});

const progressParts = (value: unknown) => asArray(value).map(asRecord)
  .map((part) => defined({ title: text(part.title), value: numberOf(part.value) }));

const sums = (value: unknown) => Object.fromEntries(Object.entries(asRecord(value))
  .map(([key, entry]) => [key, numberOf(asRecord(entry).value)]).filter(([, entry]) => entry !== undefined));

/** One field's result, its numbers and names, whichever of the app's shapes it has. */
export function shapeResult(value: unknown): Json {
  if (numberOf(value) !== undefined) return { value };
  const result = asRecord(value);
  const numbers = Object.fromEntries(NUMBERS.map((key) => [key, numberOf(result[key])]));
  return defined({
    ...numbers,
    statusCategories: result.statusCategories === undefined ? undefined : byStatusCategory(result.statusCategories),
    versions: result.versions === undefined ? undefined : byVersion(result.versions),
    parts: result.progressBarParts === undefined ? undefined : progressParts(result.progressBarParts),
    values: result.values === undefined ? undefined : sums(result.values),
  });
}

/** The names Jira gives the fields the panel sums and budgets against, by id. */
export const fieldNames = (value: unknown) => new Map(asArray(value).map(asRecord)
  .filter((field) => text(field.id) && text(field.name)).map((field) => [String(field.id), String(field.name)]));

/** A field the panel sums: its id and name, how it is summed, and its result. */
export function shapeSumUp(fieldId: string, result: unknown, panelField: Json, names: Map<string, string>): Json {
  const budgetField = text(panelField.budgetField);
  return defined({
    field: fieldId,
    name: names.get(fieldId) ?? BUILT_IN[fieldId] ?? fieldId,
    description: text(panelField.customProgressDescription),
    includeEpic: flag(panelField.includeEpic),
    includeSubTasks: flag(panelField.includeSubTasks),
    timeUnit: text(panelField.timeUnit),
    budgetField: budgetField && (names.get(budgetField) ?? budgetField),
    ...shapeResult(result),
  });
}
