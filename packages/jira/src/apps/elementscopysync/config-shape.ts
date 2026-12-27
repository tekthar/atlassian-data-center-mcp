import { asArray, asRecord } from '../../tools/context.js';
import { named, type JiraNames, type Names } from './jira-names.js';
import { defined, fields, linkTypes, nonEmpty, projects, remoteInstance, switchedOn, text, texts } from './shape.js';

/*
 * Field mappings say which fields an operation or synchronisation copies: field to field, or into a field from a
 * Velocity template. Page mappings say how a Confluence page is written from an issue. Data panels list issues or
 * pages related to an issue, on the issue, the board or the customer portal.
 */

const field = (names: JiraNames, id: unknown, remote: boolean) => (remote ? text(id) : named(names.fields, id));

/** A Jira field mapping: the fields copied, and the templates that fill a field. */
export function shapeFieldMapping(value: unknown, names: JiraNames) {
  const mapping = asRecord(value);
  const remote = Boolean(remoteInstance(mapping.targetInstanceId));
  const pairs = asArray(mapping.fieldToFieldMappings).map(asRecord)
    .map((entry) => defined({ from: named(names.fields, entry.sourceFieldId), to: field(names, entry.targetFieldId, remote) }));
  const templates = asArray(mapping.advancedFieldMappings).map(asRecord)
    .map((entry) => defined({ to: field(names, entry.targetFieldId, remote), template: text(entry.velocityContent) }));
  return defined({
    id: mapping.id ?? undefined, name: text(mapping.name), description: text(mapping.description),
    remoteInstance: remoteInstance(mapping.targetInstanceId), fields: nonEmpty(pairs), templates: nonEmpty(templates),
  });
}

/** A Confluence page mapping: the page's title and body, its labels, and whether attachments are copied. */
export function shapePageMapping(value: unknown, names: JiraNames) {
  const mapping = asRecord(value);
  const title = asRecord(mapping.titleMapping);
  const body = asRecord(mapping.bodyMapping);
  const macro = body.macroType && body.macroType !== 'NONE' ? defined({ type: text(body.macroType), name: text(body.macroName) }) : undefined;
  return defined({
    id: mapping.id ?? undefined, name: text(mapping.name), description: text(mapping.description),
    confluenceInstance: remoteInstance(mapping.targetInstanceId),
    title: defined({ from: text(title.mode), text: text(title.content) }),
    body: defined({ from: text(body.mode), text: text(body.content), templatePageId: text(body.pageId), macro }),
    copiesAttachments: mapping.copyIssueAttachments === true ? true : undefined,
    labelsFromFields: fields(asArray(mapping.labelFieldMappings).map((entry) => asRecord(entry).id), names),
    labels: texts(mapping.labelFreeMappings),
  });
}

function column(value: unknown, names: JiraNames) {
  const entry = asRecord(value);
  return defined({
    field: named(names.fields, entry.fieldId) ?? text(entry.fieldId),
    header: entry.overrideColumnName === true ? text(entry.columnName) : undefined,
    footer: entry.showFooter === true ? defined({ label: text(entry.footerLabel), value: text(entry.footer) }) : undefined,
  });
}

/** A data panel listing issues related to an issue, with the operations it offers named from `operations`. */
export function shapeDataPanel(value: unknown, names: JiraNames, operations: Names) {
  const panel = asRecord(value);
  return defined({
    id: panel.id ?? undefined, title: text(panel.title),
    shownOn: switchedOn({ issueView: panel.showInIssue, customerPortal: panel.showInJSD, boards: panel.showInAgile }),
    location: text(panel.location), portalLocation: text(panel.locationJSD),
    projects: projects(panel.projectWhiteList, names) ?? 'Every project',
    shownWhen: text(panel.jqlDisplayCriteria), lists: text(panel.jqlIssueSelector),
    linkTypes: linkTypes(panel.linkTypeSelector, names),
    columns: nonEmpty(asArray(panel.columns).map((entry) => column(entry, names))),
    scores: nonEmpty(asArray(panel.scores).map(asRecord).map((entry) => defined({ field: named(names.fields, entry.fieldId), label: text(entry.label) }))),
    operations: nonEmpty(asArray(panel.operationsId).map((id) => named(operations, id)).filter((entry): entry is string => Boolean(entry))),
    hides: switchedOn({ localLinkedIssues: panel.hideLocalLinkedIssues, remoteLinkedIssues: panel.hideRemoteLinkedIssues, subTasks: panel.hideSubTasks, issuesInEpic: panel.hideIssuesInEpic, childIssues: panel.hideChildIssues }),
    linkNewIssues: panel.showLinkNewIssues === true ? text(panel.actionLabel) ?? true : undefined,
    bypassesLinkPermission: panel.bypassLinkPermission === true ? true : undefined,
  });
}

/** A Confluence data panel listing pages related to an issue. */
export function shapeConfluenceDataPanel(value: unknown, names: JiraNames) {
  const panel = asRecord(value);
  return defined({
    id: panel.id ?? undefined, title: text(panel.title), confluenceInstance: remoteInstance(panel.instanceId),
    shownOn: switchedOn({ issueView: panel.showInIssue, customerPortal: panel.showInJSD, boards: panel.showInAgile }),
    location: text(panel.location), projects: projects(panel.projectWhiteList, names) ?? 'Every project',
    shownWhen: text(panel.jqlDisplayCriteria), pages: text(panel.cqlSelector),
    columns: nonEmpty(asArray(panel.columns).map(asRecord).map((entry) => defined({ field: text(entry.fieldId), header: entry.overrideColumnName === true ? text(entry.columnName) : undefined }))),
    hidesConfluenceLinks: panel.hideConfluenceLinks === true ? true : undefined,
  });
}
