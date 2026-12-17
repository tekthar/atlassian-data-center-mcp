import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * The app names people by Jira user key; the tools name them by display name only, and leave out whoever Jira doesn't
 * show the caller. Custom fields, colours, icons, attachment file names and paths, and the app's internal ids for
 * versions, folders and links are left out. Descriptions, preconditions, steps and execution comments can be HTML
 * from the app's editor, so they're turned into text.
 */
type Names = ReadonlyMap<string, string>;

const text = (value: unknown): string | undefined =>
  (typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined);

const scalar = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? value : undefined);
const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);
const count = (value: unknown) => (typeof value === 'number' && value > 0 ? value : undefined);

/** Text the app may keep as HTML, as plain text. */
const plainText = (value: unknown) => {
  const typed = text(value);
  return typed && /<[a-z/!]/i.test(typed) ? text(htmlToPlainText(typed)) : typed;
};

const nameOf = (value: unknown) => text(asRecord(value).name);
const namesOf = (value: unknown) => {
  const names = asArray(value).map(nameOf).filter((name): name is string => name !== undefined);
  return names.length > 0 ? names : undefined;
};
const folderOf = (value: unknown) => text(asRecord(value).path) ?? nameOf(value);
const person = (key: unknown, names: Names) => (typeof key === 'string' ? names.get(key) : undefined);

/** The user keys an asset or execution names people by, for looking up their display names. */
export function peopleIn(values: unknown[]): unknown[] {
  return values.map(asRecord).flatMap((value) => [
    value.assignee, value.reporter, value.executionAssignee, value.executedBy,
    asRecord(value.created).createdBy, asRecord(value.updated).updatedBy,
  ]);
}

export function projectOf(value: unknown) {
  const project = asRecord(value);
  return {
    id: scalar(project.id),
    key: text(project.key),
    name: text(project.name),
    qmetryPermissions: flag(project.permissionEnabled),
  };
}

/** What a test case and a test cycle share. */
function assetOf(value: unknown, names: Names) {
  const asset = asRecord(value);
  return {
    id: text(asset.id),
    key: text(asset.key),
    summary: text(asset.summary),
    status: nameOf(asset.status),
    priority: nameOf(asset.priority),
    assignee: person(asset.assignee, names),
    automated: flag(asset.isAutomated),
    archived: flag(asset.archived),
  };
}

/** Who created and last changed an asset, and when, with what labels, components, versions and sprint it has. */
function detailsOf(value: unknown, names: Names) {
  const asset = asRecord(value);
  const created = asRecord(asset.created);
  const updated = asRecord(asset.updated);
  return {
    description: plainText(asset.description),
    reporter: person(asset.reporter, names),
    labels: namesOf(asset.labels),
    components: namesOf(asset.components),
    fixVersions: namesOf(asset.fixVersions),
    sprint: nameOf(asset.sprint),
    estimatedTime: text(asset.estimatedTime),
    created: scalar(created.createdOn),
    createdBy: person(created.createdBy, names),
    updated: scalar(updated.updatedOn),
    updatedBy: person(updated.updatedBy, names),
  };
}

export function testCaseOf(value: unknown, names: Names) {
  const testCase = asRecord(value);
  return {
    ...assetOf(testCase, names),
    version: scalar(testCase.versionNo),
    latestVersion: flag(testCase.isLatestVersion),
    labels: namesOf(testCase.labels),
    components: namesOf(testCase.components),
    folders: namesOfFolders(testCase.folders),
    updated: scalar(asRecord(testCase.updated).updatedOn),
  };
}

function namesOfFolders(value: unknown) {
  const folders = asArray(value).map(folderOf).filter((folder): folder is string => folder !== undefined);
  return folders.length > 0 ? folders : undefined;
}

function stepTextOf(value: unknown) {
  const step = asRecord(value);
  return {
    order: scalar(step.seqNo),
    step: plainText(step.stepDetails),
    testData: plainText(step.testData),
    expectedResult: plainText(step.expectedResult),
    attachments: count(step.attachmentCount),
  };
}

/** The shared test case a step links to, whose steps the app puts in its place; it may be in another project. */
export function sharedTestCaseOf(step: unknown): Record<string, unknown> | undefined {
  const shared = asRecord(step).shareable;
  return typeof shared === 'object' && shared !== null ? asRecord(shared) : undefined;
}

function stepOf(value: unknown) {
  const shared = sharedTestCaseOf(value);
  return {
    ...stepTextOf(value),
    shared: shared && {
      testCase: text(shared.shareableKey),
      version: scalar(shared.shareableVersionNo),
      summary: text(shared.summary),
      steps: asArray(shared.shareableTestSteps).map(stepTextOf),
    },
  };
}

/** A page of rows, less those left out because they're in projects the caller may not browse. */
export interface Page {
  total?: unknown;
  startAt: number;
  items: unknown[];
  hidden: number;
}

/** Where the next page starts, counting the rows left out as read. */
const nextStartOf = (page: Page) => {
  const next = page.startAt + page.items.length + page.hidden;
  return typeof page.total === 'number' && next < page.total ? next : undefined;
};

export function testCaseDetailOf(value: unknown, version: number, steps: Page, names: Names) {
  const testCase = asRecord(value);
  return {
    ...assetOf(testCase, names),
    version,
    parameterized: flag(testCase.isParameterized),
    precondition: plainText(testCase.precondition),
    ...detailsOf(testCase, names),
    folders: namesOfFolders(testCase.folders),
    stepCount: scalar(steps.total),
    stepsStartAt: steps.startAt,
    steps: steps.items.map(stepOf),
    stepsHidden: steps.hidden > 0 ? steps.hidden : undefined,
    nextStepsStartAt: nextStartOf(steps),
  };
}

function progressOf(value: unknown) {
  const results = asArray(value).map(asRecord)
    .map((result) => ({
      result: text(result.name),
      count: typeof result.count === 'number' ? result.count : undefined,
    }))
    .filter((result) => result.result !== undefined);
  return results.length > 0 ? results : undefined;
}

export function testCycleOf(value: unknown, names: Names) {
  const cycle = asRecord(value);
  return {
    ...assetOf(cycle, names),
    folder: folderOf(cycle.folder),
    plannedStart: scalar(cycle.plannedStartDate),
    plannedEnd: scalar(cycle.plannedEndDate),
    testCaseCount: scalar(cycle.testcaseCount),
    progress: progressOf(cycle.testcaseExecutionProgress),
  };
}

function executionOf(value: unknown, names: Names) {
  const row = asRecord(value);
  return {
    testCase: { id: text(row.id), key: text(row.key), version: scalar(row.versionNo), summary: text(row.summary) },
    result: nameOf(row.executionResult),
    assignee: person(row.executionAssignee, names),
    executedBy: person(row.executedBy, names),
    plannedDate: scalar(row.executionPlannedDate),
    environment: nameOf(row.environment),
    build: nameOf(row.build),
    actualTimeMs: count(row.actualTime),
    defects: count(row.executionDefectCount),
    comment: plainText(row.comments),
  };
}

export function testCycleDetailOf(value: unknown, testCases: Page, names: Names) {
  const cycle = asRecord(value);
  return {
    ...testCycleOf(cycle, names),
    ...detailsOf(cycle, names),
    defectCount: scalar(cycle.defectCount),
    actualTime: text(cycle.actualTime),
    testCasesStartAt: testCases.startAt,
    testCases: testCases.items.map((row) => executionOf(row, names)),
    testCasesHidden: testCases.hidden > 0 ? testCases.hidden : undefined,
    nextTestCasesStartAt: nextStartOf(testCases),
  };
}
