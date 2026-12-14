import { asArray, asRecord } from '../../tools/context.js';
import { named, type JiraNames } from './jira-names.js';
import { compositeLinkTypes, defined, fields, linkTypes, nonEmpty, projects, remoteInstance, switchedOn, text, texts } from './shape.js';

/*
 * An operation is a copy action offered on issues: it creates an issue in this Jira or another, or a Confluence page,
 * from the issue it is run on, with a field mapping, and is offered where its activation says, to whom its permissions
 * say. A project id of -1 means the issue's own project.
 */

const CURRENT_PROJECT = '-1';
const PERMISSION_TYPES: Record<string, string> = {
  REPORTER: 'Reporter', ASSIGNEE: 'Assignee', PROJECT_LEAD: 'Project lead', PROJECT_ROLE: 'Project role', GROUP: 'Group',
  USER: 'User', CUSTOMFIELD_GROUP: 'Group in field', CUSTOMFIELD_USER: 'User in field',
};
const MATCH: Record<string, string> = { ALL: 'all of these', AT_LEAST_ONE: 'at least one of these' };

function permission(value: unknown, names: JiraNames): string | undefined {
  const entry = asRecord(value);
  const type = String(entry.type ?? '');
  const subject = type.startsWith('CUSTOMFIELD') ? named(names.fields, entry.value) : text(entry.value);
  const label = PERMISSION_TYPES[type] ?? text(entry.type);
  return subject ? `${label}: ${subject}` : label;
}

/** Where the operation is offered, and to whom. */
export function shapeActivation(value: unknown, names: JiraNames) {
  const activation = asRecord(value);
  const permissions = asArray(activation.permissions).map((entry) => permission(entry, names)).filter(Boolean);
  return defined({
    active: activation.active === true,
    projects: projects(activation.projectWhiteList, names) ?? 'Every project',
    jql: text(activation.jql),
    whoMayRun: nonEmpty(permissions),
    match: nonEmpty(permissions) ? MATCH[String(activation.permissionsMatchType)] ?? text(activation.permissionsMatchType) : undefined,
  });
}

function targetProject(target: Record<string, unknown>, names: JiraNames, remote: boolean) {
  if (String(target.projectId) === CURRENT_PROJECT) return 'The issue\'s own project';
  if (target.projectId !== undefined && target.projectId !== null) return remote ? String(target.projectId) : named(names.projects, target.projectId);
  if (target.projectFromCustomField) return `From field ${named(names.fields, target.projectFromCustomField)}`;
  if (target.categoryId !== undefined && target.categoryId !== null) return `Picked when run, in project category ${target.categoryId}`;
  return 'Picked when run';
}

function jiraLink(target: Record<string, unknown>, names: JiraNames, remote: boolean) {
  if (target.hasLink !== true) return undefined;
  const [type] = linkTypes([{ linkId: target.linkId, linkDirection: target.linkDirection }], names, remote) ?? [];
  return defined({ type, forced: target.forceLinkAction === true ? true : undefined });
}

/** A Jira target in short: where the new issue goes and how it is linked. */
export function shapeJiraTargetSummary(value: unknown, names: JiraNames) {
  const target = asRecord(value);
  const remote = Boolean(remoteInstance(target.instanceId));
  return defined({
    creates: remote ? 'An issue in another Jira' : 'An issue in this Jira',
    remoteInstance: remoteInstance(target.instanceId),
    project: targetProject(target, names, remote),
    issueType: remote ? text(target.issueTypeId) : named(names.issueTypes, target.issueTypeId) ?? 'Picked when run',
    link: jiraLink(target, names, remote),
    fieldMappingId: target.mappingId ?? undefined,
  });
}

/** A Jira target in full: also what is copied, which source fields are updated, and how the creation screen shows. */
export function shapeJiraTarget(value: unknown, names: JiraNames) {
  const target = asRecord(value);
  const remote = Boolean(remoteInstance(target.instanceId));
  const updates = asArray(target.updateSourceFieldIds).map(asRecord)
    .map((entry) => defined({ field: named(names.fields, entry.sourceFieldId), value: text(entry.value) }));
  return defined({
    ...shapeJiraTargetSummary(value, names),
    copies: switchedOn({ attachments: target.copyAttachments, comments: target.copyComments, issueLinks: target.copyIssueLinks, confluenceLinks: target.copyConfluenceLinks }),
    copiedLinkTypes: compositeLinkTypes(target.copyIssueLinkTypes, names, remote),
    oneIssuePerValue: target.multiCreation === true ? defined({ field: named(names.fields, target.multiCreationSourceId), setsField: named(names.fields, target.multiCreationTargetId), summary: text(target.multiCreationTemplate) }) : undefined,
    watchersFrom: fields(target.watcherFieldIds, names),
    updatesSourceFields: nonEmpty(updates),
    options: switchedOn({ withoutCreationScreen: target.withoutCreationScreen, redirectToParent: target.redirectToParent }),
  });
}

/** A Confluence target: the page it creates or updates, and where. */
export function shapeConfluenceTarget(value: unknown, names: JiraNames) {
  const target = asRecord(value);
  const parent = asRecord(target.parentPageSelection);
  return defined({
    creates: 'A Confluence page',
    confluenceInstance: remoteInstance(target.instanceId),
    space: text(parent.spaceKey),
    parentPageId: parent.parentPageId ?? undefined,
    parentPageFrom: parent.nFeedFieldId ? `Elements Connect field ${named(names.fields, parent.nFeedFieldId)}` : undefined,
    pageMappingId: target.mappingId ?? undefined,
    updatesExistingPage: target.updatePage === true ? true : undefined,
    notifyWatchers: target.notifyWatchers === true ? true : undefined,
    updateComment: text(target.updateComment),
  });
}

function chosenLabel(value: unknown) {
  const labels = asArray(value).map(asRecord);
  const chosen = labels.find((entry) => entry.defaultLabel === true) ?? labels[0] ?? {};
  return { label: text(chosen.name), description: text(chosen.description) };
}

/** An operation: its name and label, where it is offered and to whom, and its target, in short or in full. */
export function shapeOperation(value: unknown, names: JiraNames, full = false) {
  const operation = asRecord(value);
  const confluence = operation.targetType === 'CONFLUENCE';
  const jiraTarget = full ? shapeJiraTarget : shapeJiraTargetSummary;
  return defined({
    id: operation.id ?? undefined,
    name: text(operation.name),
    ...chosenLabel(operation.labels),
    shownAs: switchedOn({ menuItem: operation.displayAsOperation, button: operation.displayAsButton }),
    newIssueIs: switchedOn({ parentOfTheIssue: operation.parentIssueCreation, childOfTheIssue: operation.childIssueCreation }),
    target: confluence ? shapeConfluenceTarget(operation.confluenceTarget, names) : jiraTarget(operation.jiraTarget, names),
    offered: shapeActivation(operation.operationActivation, names),
    tags: texts(operation.labelsToFilter),
  });
}
