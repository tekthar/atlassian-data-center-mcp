import { asRecord } from '../../tools/context.js';
import type { Shown } from '../issue-access.js';
import type { People } from '../people.js';
import {
  count, defined, flag, plainText, templateLevelOf, templateTypeOf, text, triggerOf, when,
} from './shape.js';

/*
 * A template comes with its type, its level (one project's, global, or shared across projects), its subject and its
 * body. A run (the app's rule action log) names its rule, action, trigger, template, versions or sprints, its status
 * and message, who started it by display name, and the outputs it made; the tools leave out the links to those
 * outputs, which point at pages, files and channels outside Jira, and name a highlighted issue only when Jira's
 * search finds it for the caller.
 */
const MAX_BODY = 8000;
const OUTPUTS: Record<string, string> = {
  confLink: 'confluence', jsonLink: 'json', htmlLink: 'html', emailLink: 'email', mdLink: 'markdown', pdfLink: 'pdf',
  releasePageLink: 'releasePage', subscriberEmailLink: 'subscriberEmail', slackLink: 'slack', msTeamLink: 'msTeams',
  slidesLink: 'googleSlides', videoLink: 'video', linkedInUrl: 'linkedIn', zendeskLink: 'zendesk',
  jiraRelatedWorkLink: 'jiraRelatedWork',
};

/** A template as a list gives it, without its body. */
export function templateSummaryOf(value: unknown, people: People) {
  const template = asRecord(value);
  const changedBy = text(template.lastModifiedBy, 255);
  return defined({
    id: count(template.id), name: text(template.name, 200), type: templateTypeOf(template.type),
    level: templateLevelOf(template.level), usedInActions: count(template.usedInCount),
    lastUsed: when(template.lastUsed), lastChanged: when(template.modified),
    changedBy: changedBy ? people.get(changedBy) : undefined,
  });
}

/** A template with its subject and body, as text. */
export function templateOf(value: unknown, people: People) {
  const template = asRecord(value);
  return defined({
    ...templateSummaryOf(template, people),
    subject: plainText(template.subject, 500),
    body: plainText(template.body, MAX_BODY),
    bodyCut: typeof template.body === 'string' && template.body.length > MAX_BODY ? true : undefined,
    usesIfJql: flag(template.useIfJql), spotlight: template.spotlightEnabled === true || undefined,
  });
}

const outputsOf = (value: unknown) => Object.entries(asRecord(value))
  .filter(([key, made]) => made === true && key !== 'showActions')
  .map(([key]) => OUTPUTS[key] ?? key.replace(/(Link|Url)$/, ''));

export const spotlightKeyOf = (value: unknown) => text(asRecord(value).spotlightIssue, 40)?.toUpperCase();

/** The app swaps who started a run for their display name, and leaves the user key when Jira can't find them. */
const USER_KEY = /^JIRAUSER\d+$/i;
const starterOf = (value: unknown) => {
  const name = text(value, 200);
  return name && !USER_KEY.test(name) ? name : undefined;
};

/** One run of a rule's action, its highlighted issue named only when `shown` has it. */
export function executionOf(value: unknown, shown: Shown) {
  const run = asRecord(value);
  const spotlight = spotlightKeyOf(run);
  const outputs = outputsOf(run.actions);
  return defined({
    id: count(run.id), ruleId: count(run.ruleId), rule: text(run.rule, 200), action: text(run.actionName, 200),
    trigger: triggerOf(run.triggerType), template: text(run.template, 200), versions: text(run.version, 1000),
    sprints: text(run.sprintNames, 1000), releaseTitle: text(run.releaseTitle, 300),
    customVariables: text(run.customVariableNames, 500),
    status: text(run.status, 40), message: plainText(run.statusMessage, 1000), startedBy: starterOf(run.triggeredBy),
    when: text(run.displayDate, 60) ?? text(run.date, 60),
    outputs: outputs.length > 0 ? outputs : undefined,
    spotlightIssue: spotlight && shown.has(spotlight) ? spotlight : undefined,
    spotlightIssueHidden: spotlight && !shown.has(spotlight) ? true : undefined,
  });
}
