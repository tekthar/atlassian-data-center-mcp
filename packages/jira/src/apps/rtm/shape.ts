import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';
import type { People } from '../people.js';
import { issueIdOf, type Shown } from './access.js';

/*
 * The app names people by Jira user key; the tools name them by display name only, and leave out whoever Jira doesn't
 * show the caller. Ids of issue types, statuses, priorities, components, versions, steps and columns, colours,
 * attachment ids and evidence files are left out. Descriptions are Jira's own wiki markup, kept as written; the app's
 * preconditions, step cells and actual results can be HTML from its editor, so those are turned into text.
 */

export const text = (value: unknown): string | undefined =>
  (typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined);

const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
const nameOf = (value: unknown) => text(asRecord(value).name);
const listOf = <T>(values: (T | undefined)[]) => {
  const kept = values.filter((value): value is T => value !== undefined);
  return kept.length > 0 ? kept : undefined;
};
const byOrdinal = (values: unknown) =>
  asArray(values).map(asRecord).sort((a, b) => (Number(a.ordinal) || 0) - (Number(b.ordinal) || 0));

/** Text the app may keep as HTML, as plain text. */
export const plainText = (value: unknown) => {
  const typed = text(value);
  return typed && /<[a-z/!]/i.test(typed) ? text(htmlToPlainText(typed)) : typed;
};

export const person = (key: unknown, people: People) => (typeof key === 'string' ? people.get(key) : undefined);

/** What a requirement, test case, test plan and test execution share, as Jira issues the app tracks. */
export function itemOf(value: unknown, people: People) {
  const item = asRecord(value);
  return {
    testKey: text(item.testKey),
    project: text(item.projectKey),
    summary: text(item.summary),
    description: text(item.description),
    status: nameOf(item.status),
    priority: nameOf(item.priority),
    assignee: person(item.assigneeId, people),
    labels: listOf(asArray(item.labels).map(text)),
    components: listOf(asArray(item.components).map(nameOf)),
    versions: listOf(asArray(item.versions).map(nameOf)),
    folderTestKey: text(item.parentTestKey),
  };
}

const columnName = (column: Record<string, unknown>, index: number) => text(column.name) ?? `Column ${index + 1}`;

/** A step's cells, by column name, as text. */
function cellsOf(step: unknown) {
  const cells = byOrdinal(asRecord(step).stepColumns)
    .map((column, index) => [columnName(column, index), plainText(column.value)] as const)
    .filter((cell): cell is readonly [string, string] => cell[1] !== undefined);
  return Object.fromEntries(cells);
}

/** A step group is linked when it is shared from another test case, which the app doesn't name. */
const isLinked = (group: Record<string, unknown>) =>
  (group.linkedFromId !== undefined && group.linkedFromId !== null)
  || (group.linkedFrom !== undefined && group.linkedFrom !== null);

/** A test case's step groups with their steps, leaving out and counting groups shared from other test cases. */
export function stepGroupsOf(groups: unknown) {
  const all = byOrdinal(groups);
  const own = all.filter((group) => !isLinked(group));
  return {
    stepGroups: own.map((group) => ({
      name: text(group.name),
      steps: byOrdinal(group.steps).map((step, index) => ({ number: index + 1, cells: cellsOf(step) })),
    })),
    linkedStepGroupsLeftOut: all.length - own.length || undefined,
  };
}

/** The issue ids of the defects raised on an execution's steps. */
export const stepDefectIds = (groups: unknown) => asArray(groups).map(asRecord)
  .flatMap((group) => asArray(group.executionSteps).map(asRecord))
  .flatMap((step) => asArray(step.executionDefects).map((defect) => asRecord(defect).issueId));

/** Step defects Jira shows the caller, by key, and how many others were left out. */
function stepDefectsOf(step: Record<string, unknown>, shown: Shown) {
  const ids = asArray(step.executionDefects).map((defect) => issueIdOf(asRecord(defect).issueId));
  const keys = ids.map((id) => (id ? shown.get(id)?.key : undefined));
  return { defects: listOf(keys), hidden: keys.filter((key) => key === undefined).length };
}

/** An execution's step groups with each step's cells, status and actual result, and the step defects left out. */
export function executionGroupsOf(groups: unknown, shown: Shown) {
  const all = byOrdinal(groups);
  const own = all.filter((group) => !isLinked(group));
  let defectsHidden = 0;
  const stepGroups = own.map((group) => ({
    name: text(group.name),
    steps: byOrdinal(group.executionSteps).map((step, index) => {
      const { defects, hidden } = stepDefectsOf(step, shown);
      defectsHidden += hidden;
      return {
        number: index + 1, cells: cellsOf(step.step), status: nameOf(step.currentStatus),
        actualResult: plainText(step.result), defects,
      };
    }),
  }));
  const linkedStepGroupsLeftOut = all.length - own.length || undefined;
  return { stepGroups, linkedStepGroupsLeftOut, stepDefectsHidden: defectsHidden || undefined };
}

/** A test case execution's own fields, without its steps or links. */
export function executionOf(value: unknown, people: People) {
  const execution = asRecord(value);
  return {
    testKey: text(execution.testKey),
    summary: text(execution.summary),
    result: nameOf(execution.result),
    priority: nameOf(execution.priority),
    assignee: person(execution.assigneeId, people),
    environment: text(execution.environment),
    executionDate: text(execution.executionDate),
    actualTime: count(execution.actualTime),
  };
}
