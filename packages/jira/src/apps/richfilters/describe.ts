import { asArray, asRecord } from '../../tools/context.js';

/*
 * Rich Filters writes its filter beans through @JsonAnyGetter maps, and each label, colour, name or JQL in them as a
 * ValidatedPropertyBean: `input` as entered, `value` as Rich Filters resolved it, and `error` when it found it invalid.
 * It checks JQL when it is saved and keeps the result, so JQL naming a field deleted since still comes without an
 * error (#132). These read either a bean or a plain value.
 */

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

/** The text of a validated property: Rich Filters' resolved value, or the input when it has none. */
export function textOf(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return value;
  const property = asRecord(value);
  return property.value ?? property.input;
}

/** The validation error of a validated property, if any. */
export const errorOf = (value: unknown) => (typeof value === 'object' && value !== null ? asRecord(value).error : undefined) || undefined;

export const personOf = (value: unknown) => asRecord(value).displayName ?? asRecord(value).username;

/** A saved filter as Rich Filters gives it: in a search, wrapped with whether you may see it. */
export function describeSavedFilter(value: unknown) {
  const wrapper = asRecord(value);
  if (wrapper.visible === false) return { hidden: true };
  const filter = asRecord(wrapper.value ?? value);
  return defined({ id: filter.id, name: textOf(filter.name), jql: textOf(filter.jql), jqlError: errorOf(filter.jql), owner: personOf(filter.owner) });
}

function describeStaticFilter(value: unknown) {
  const filter = asRecord(value);
  return defined({ id: filter.id, label: textOf(filter.label), jql: textOf(filter.jql), jqlError: errorOf(filter.jql) });
}

function describeDynamicFilter(value: unknown) {
  const filter = asRecord(value);
  return defined({ id: filter.id, field: filter.key, type: filter.type, name: textOf(filter.displayName), error: filter.error });
}

function describeClause(value: unknown) {
  const clause = asRecord(value);
  return defined({ id: clause.id, label: textOf(clause.label), jql: textOf(clause.jql), jqlError: errorOf(clause.jql) });
}

function describeSmartFilter(value: unknown) {
  const filter = asRecord(value);
  return defined({ id: filter.id, name: textOf(filter.name), clauses: asArray(filter.clauses).map(describeClause) });
}

const describeView = (value: unknown) => defined({ id: asRecord(value).id, name: textOf(asRecord(value).name) });

const describeQueue = (value: unknown) =>
  defined({ name: textOf(asRecord(value).name), jql: textOf(asRecord(value).jql), jqlError: errorOf(asRecord(value).jql) });

const countOf = (value: unknown) => asArray(value).length || undefined;

/** A rich filter's definition: what a dashboard built on it counts, and how. */
export function describeRichFilter(value: unknown) {
  const richFilter = asRecord(value);
  return defined({
    id: richFilter.id,
    name: richFilter.name,
    description: richFilter.description,
    savedFilter: richFilter.jiraFilter ? describeSavedFilter(richFilter.jiraFilter) : undefined,
    administrators: asArray(richFilter.administrators).map(personOf),
    staticFilters: asArray(richFilter.staticFilters).map(describeStaticFilter),
    dynamicFilters: asArray(richFilter.dynamicFilters).map(describeDynamicFilter),
    smartFilters: asArray(richFilter.smartFilters).map(describeSmartFilter),
    views: asArray(richFilter.richViews).map(describeView),
    queues: asArray(richFilter.richQueues).map(describeQueue),
    customValues: countOf(richFilter.customValues),
    timeSeries: countOf(richFilter.timeSeries),
  });
}
