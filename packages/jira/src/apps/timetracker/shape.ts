import { asArray, asRecord } from '../../tools/context.js';
import type { JiraWorklog } from './visibility.js';

/*
 * A worklog is the app's issue and attributes joined to Jira's own worklog. The app's costs, cost rates and currency,
 * and the issue's people and description, are left out.
 */
const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0;

/** The search joins a worklog's attributes with commas. */
const splitAttributes = (value: unknown): string[] =>
  (isText(value) ? value.split(',').map((name) => name.trim()).filter(isText) : []);

const fromJira = (jira: JiraWorklog) => ({
  author: jira.author,
  started: jira.started,
  timeSpentSeconds: jira.timeSpentSeconds,
  comment: jira.comment,
});

/** A worklog the search found: `details` is the app's row, `jira` the worklog Jira shows the caller. */
export function foundWorklog(details: Record<string, unknown>, jira: JiraWorklog) {
  return {
    id: Number(jira.id),
    issueKey: details.issueKey,
    issueSummary: details.issueSummary,
    project: details.projectName,
    ...fromJira(jira),
    attributes: splitAttributes(details.worklogAttributes),
  };
}

/** A worklog read by id: `worklog` is the app's public worklog, `jira` the worklog Jira shows the caller. */
export function readWorklog(worklog: Record<string, unknown>, jira: JiraWorklog) {
  return {
    id: Number(jira.id),
    issueKey: worklog.issueKey,
    ...fromJira(jira),
    attributes: asArray(worklog.worklogCategories).filter(isText),
  };
}

/** An attribute people may pick when they log work. */
export function attributeOf(value: unknown) {
  const attribute = asRecord(value);
  return { id: attribute.categoryId, name: attribute.categoryName };
}
