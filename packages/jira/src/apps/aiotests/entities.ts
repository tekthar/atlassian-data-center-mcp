import { asArray, asRecord } from '../../tools/context.js';
import {
  comments, counted, customFields, defined, isoTime, list, nameOf, restriction, scalar, tagNames, tally, text,
} from './shape.js';

/*
 * Cases (PublicTestFullDetailTo), cycles (PublicTestCycleDetailTo) and runs (PublicTestRunFullDetailTo) as the tools
 * give them. A run's `testRunSteps` carry each step's status, which the tools count rather than repeat.
 */

const MAX_STEPS = 100;
const MAX_RUN_COMMENTS = 5;

/** A case named by id, key, title, version and status. */
export function describeCaseRef(value: unknown) {
  const testCase = asRecord(value);
  return defined({
    id: scalar(testCase.ID),
    key: text(testCase.key, 100),
    title: text(testCase.title, 300),
    version: scalar(testCase.version),
    status: nameOf(testCase.status),
    restricted: restriction(testCase),
  });
}

/** A case as the case list gives it. */
export function describeCaseBrief(value: unknown) {
  const testCase = asRecord(value);
  return defined({
    ...describeCaseRef(testCase),
    priority: nameOf(testCase.priority),
    type: nameOf(testCase.type),
    automation: nameOf(testCase.automationStatus),
    folder: nameOf(testCase.folder),
    ownerKey: text(testCase.ownedByID, 100),
    requirementIssueIds: list(testCase.jiraRequirementIDs),
    tags: tagNames(testCase.tags),
    estimatedEffortSeconds: scalar(testCase.estimatedEffort),
    created: isoTime(testCase.createdDate),
    updated: isoTime(testCase.updatedDate),
    archived: testCase.isArchived === true ? true : undefined,
  });
}

function describeStep(value: unknown, index: number) {
  const step = asRecord(value);
  return defined({
    order: index + 1,
    type: text(step.stepType, 50),
    keyword: text(step.gherkinKeyword, 50),
    step: text(step.step, 1000) ?? text(step.bddStep, 1000),
    data: text(step.data, 1000),
    expectedResult: text(step.expectedResult, 1000),
    referencedCase: text(asRecord(step.referencedCase).key, 100),
  });
}

/** A case in full: its description, precondition, steps, custom fields and data set parameters. */
export function describeCaseDetail(value: unknown) {
  const testCase = asRecord(value);
  const steps = asArray(testCase.steps);
  return defined({
    ...describeCaseBrief(testCase),
    description: text(testCase.description),
    precondition: text(testCase.precondition),
    scriptType: nameOf(testCase.scriptType),
    stepCount: steps.length,
    steps: steps.length ? steps.slice(0, MAX_STEPS).map(describeStep) : undefined,
    componentIds: list(testCase.jiraComponentIDs),
    releaseIds: list(testCase.jiraReleaseIDs),
    customFields: customFields(testCase.customFields),
    dataSetParameters: list(asArray(testCase.datasetParameters).map((parameter) => asRecord(parameter).name)),
    dataSets: counted(testCase.dataSets),
    automationOwnerKey: text(testCase.automationOwnerID, 100),
    automationKey: text(testCase.automationKey, 300),
    versions: counted(testCase.versions),
    attachments: counted(testCase.attachments),
  });
}

/** A cycle as the cycle list gives it. */
export function describeCycleBrief(value: unknown) {
  const cycle = asRecord(value);
  return defined({
    id: scalar(cycle.ID),
    key: text(cycle.key, 100),
    title: text(cycle.title, 300),
    objective: text(cycle.objective, 300),
    folder: nameOf(cycle.folder),
    ownerKey: text(cycle.ownedByID, 100),
    start: isoTime(cycle.startDate),
    end: isoTime(cycle.endDate),
    closed: cycle.isClosed === true ? true : undefined,
    closedDate: isoTime(cycle.closedDate),
    closedByKey: text(cycle.closedByID, 100),
    archived: cycle.isArchived === true ? true : undefined,
    locked: cycle.isLockedForEdit === true ? true : undefined,
    tags: tagNames(cycle.tags),
    taskIssueIds: list(cycle.jiraTaskIDs),
    releaseIds: list(cycle.jiraReleaseIDs),
    created: isoTime(cycle.createdDate),
    updated: isoTime(cycle.updatedDate),
    restricted: restriction(cycle),
  });
}

function stepResults(value: unknown) {
  const steps = asArray(value).map(asRecord);
  return steps.length ? tally(steps.map((step) => nameOf(step.testRunStepStatus)), 'No status') : undefined;
}

/** A run: its status, who ran it, effort, defects, step results and comments; its cycle when `withCycle`. */
export function describeRun(value: unknown, withCycle: boolean) {
  const run = asRecord(value);
  const cycle = asRecord(run.testCycle);
  return defined({
    id: scalar(run.ID),
    status: nameOf(run.testRunStatus),
    cycle: withCycle && cycle.key ? defined({ key: text(cycle.key, 100), title: text(cycle.title, 300) }) : undefined,
    executedByKey: text(run.executedByID, 100),
    assigneeKey: text(run.assigneeToID, 100),
    effortSeconds: scalar(run.effort),
    automated: typeof run.isAutomated === 'boolean' ? run.isAutomated : undefined,
    defectIssueIds: list(run.jiraDefectIDs),
    stepResults: stepResults(run.testRunSteps),
    dataSetRuns: scalar(run.dataSetExecutionsCount),
    comments: comments(run.comments, MAX_RUN_COMMENTS),
    created: isoTime(run.createdDate),
    updated: isoTime(run.updatedDate),
    restricted: restriction(run),
  });
}

/** Runs newest first, by id, as AIO Tests numbers them in the order they were made. */
export const newestFirst = (runs: unknown[]) =>
  [...runs].sort((left, right) => (Number(asRecord(right).ID) || 0) - (Number(asRecord(left).ID) || 0));
