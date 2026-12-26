import { asArray, asRecord } from '../../tools/context.js';
import type { People } from '../people.js';
import {
  count, defined, flag, namesOf, nonEmpty, text, triggerOf, userKeysOf, when, type Json,
} from './shape.js';

/*
 * The app answers a rule with its trigger, schedule and actions, each action with where it sends or publishes the
 * notes. The tools keep what a rule does and with which template, and leave out a rule's webhook URL, an action's
 * sender and reply-to addresses, external recipients, endpoint, user name, password, token and headers, and the ids
 * of Slack and Microsoft Teams channels: people and groups are counted or named, never addressed.
 */
const ACTION_TYPES: Record<number, string> = {
  1: 'email', 3: 'confluence', 6: 'serviceDesk', 7: 'postToEndpoint', 8: 'widget', 9: 'releasePage',
  10: 'confluenceNewEditor', 11: 'aiGeneratedNotes', 12: 'socialMedia', 13: 'slack', 14: 'msTeams', 15: 'zendesk',
  16: 'video', 17: 'jiraRelatedWork',
};
const PAGE_ACTIONS: Record<number, string> = {
  1: 'create', 2: 'createOrUpdate', 3: 'appendToExisting', 4: 'prependToExisting',
};
const NOTIFY: Record<number, string> = { 1: 'onFailure', 2: 'always', 3: 'never' };
const TEMPLATE_FIELDS = ['template', 'emailTemplate', 'confluenceTemplate', 'jsdTemplate'];
const ATTACHMENT_FIELDS = ['jsonTemplate', 'markdownTemplate', 'pdfTemplate', 'htmlTemplate', 'wordTemplate',
  'slidesTemplate', 'videoTemplate'];

const mapped = (names: Record<number, string>, value: unknown) =>
  (typeof value === 'number' ? names[value] ?? String(value) : undefined);
const actionTypeOf = (value: unknown) => mapped(ACTION_TYPES, value);

/** How many addresses a comma-, semicolon- or space-separated list holds, without giving any. */
const addressCount = (value: unknown) =>
  (typeof value === 'string' ? value.split(/[\s,;]+/).filter((entry) => entry.includes('@')).length : 0);

/** Whom an email action sends to: people counted, groups and roles named, the issue's people by role. */
function recipientsOf(action: Json) {
  const people = asArray(action.sendTo).length;
  const external = addressCount(action.externalUsers);
  return defined({
    people: people || undefined,
    groups: nonEmpty(namesOf(action.jiraUserGroups)),
    projectRoles: nonEmpty(namesOf(action.jiraProjectRoles)),
    assignee: action.isAssigneeSelected === true || undefined,
    reporter: action.isReporterSelected === true || undefined,
    watchers: action.isWatcherSelected === true || undefined,
    creator: action.isCreatorSelected === true || undefined,
    customField: action.isCustomFieldSelected === true || undefined,
    externalAddresses: external || undefined,
    bcc: action.sendEmailAsBcc === true || undefined,
  });
}

/** Where an action publishes or posts, by the names of the app's connections, without ids or addresses. */
function destinationOf(action: Json) {
  const connection = (field: string) => text(asRecord(action[field]).name ?? asRecord(action[field]).label, 200);
  return defined({
    confluence: connection('confluenceInstance'),
    space: text(action.spaceKey, 255),
    pageAction: mapped(PAGE_ACTIONS, action.pageAction),
    pageLabel: text(action.pageLabel, 200),
    slack: connection('slackIntegration'),
    msTeams: connection('msTeamIntegration'),
    zendesk: connection('zendeskIntegration'),
    aiConnection: connection('openAiConnection'),
  });
}

const templateNameOf = (action: Json) =>
  TEMPLATE_FIELDS.map((field) => text(asRecord(action[field]).name, 200)).find((name) => name !== undefined);
const attachmentsOf = (action: Json) => asArray(action.attachments).map(asRecord).flatMap((attachment) =>
  ATTACHMENT_FIELDS.map((field) => text(asRecord(attachment[field]).name, 200))
    .filter((name): name is string => name !== undefined));

/** One action, in the order the rule runs them. */
export function actionOf(value: unknown) {
  const action = asRecord(value);
  const type = actionTypeOf(action.actionType);
  const destination = destinationOf(action);
  const recipients = type === 'email' ? recipientsOf(action) : {};
  return defined({
    id: count(action.id), name: text(action.name, 200), type, order: count(action.sequenceNumber),
    template: templateNameOf(action), attachments: nonEmpty(attachmentsOf(action)),
    sendsTo: Object.keys(recipients).length > 0 ? recipients : undefined,
    publishesTo: Object.keys(destination).length > 0 ? destination : undefined,
    jql: text(action.jql, 2000), aiTask: text(action.aiActionType, 100), tone: text(action.tone, 100),
    maxWords: count(action.maxWords), language: text(action.outputLanguage, 100),
  });
}

const actionsOf = (rule: Json) => asArray(rule.actions).filter((action) => asRecord(action).isDeleted !== true);

/** A rule as a list gives it: what triggers it, whether it is on, and the kinds of its actions. */
export function ruleSummaryOf(value: unknown, people: People) {
  const rule = asRecord(value);
  const actions = actionsOf(rule).map(asRecord);
  const changedBy = text(rule.lastModifiedBy, 255);
  return defined({
    id: count(rule.id), name: text(rule.name, 200), enabled: flag(rule.enabled), trigger: triggerOf(rule.triggerType),
    actions: actions.length > 0 ? actions.length : count(rule.actionCount),
    actionTypes: nonEmpty([...new Set(actions.map((action) => actionTypeOf(action.actionType))
      .filter((type): type is string => type !== undefined))]),
    lastRun: when(rule.lastUsed), lastChanged: when(rule.modified),
    changedBy: changedBy ? people.get(changedBy) : undefined,
  });
}

/** The people a rule names by user key: who last changed it, whom it runs as, and whom it tells about its runs. */
export const rulePeopleOf = (value: unknown) => {
  const rule = asRecord(value);
  return [rule.lastModifiedBy, rule.runRuleAs].map((key) => text(key, 255))
    .filter((key): key is string => key !== undefined && key !== 'CREATOR').concat(userKeysOf(rule.jiraUsers));
};

/** A rule with its schedule, whom it runs as and tells, and each action, by display name and without addresses. */
export function ruleOf(value: unknown, people: People) {
  const rule = asRecord(value);
  const runAs = text(rule.runRuleAs, 255);
  const notified = userKeysOf(rule.jiraUsers);
  const named = notified.map((key) => people.get(key)).filter((name): name is string => name !== undefined);
  return defined({
    ...ruleSummaryOf(rule, people),
    versionPattern: text(rule.versionPattern, 200), cronExpression: text(rule.cronExpression, 100),
    scheduleTime: text(rule.scheduleTime, 20), timezone: text(rule.timezone, 60),
    daysBeforeRelease: count(rule.beforeNoOfDays),
    runsAs: runAs === 'CREATOR' ? 'the rule\'s creator' : runAs ? people.get(runAs) : undefined,
    notifyOnRun: mapped(NOTIFY, rule.notifyOnRuleExecution),
    notifies: nonEmpty(named), notifiesNotShown: notified.length - named.length || undefined,
    actions: actionsOf(rule).map(actionOf),
  });
}
