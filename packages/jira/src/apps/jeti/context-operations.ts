import { asArray, asRecord } from '../../tools/context.js';
import { callJeti } from './client.js';
import { defined } from './email-operations.js';

/*
 * What applies when someone emails from an issue, as Email This Issue resolves it from the issue's context:
 * GET /email/template answers TemplateListItemDto beans with the primary template first, then the others in the
 * context's template labels by name; GET /email/from answers a FromAddressModel. Template bodies are Velocity
 * templates, so the tool gives their names, descriptions, subjects and labels, not the bodies.
 */

const SOURCES: Record<string, string> = {
  JIRA_OUTGOING_SETTING: 'Jira\'s outgoing mail server',
  JETI_OUTGOING_SETTING: 'an Email This Issue outgoing connection',
  MANUAL_EMAIL_DEFAULTS: 'Email This Issue\'s manual email defaults',
};

/** The email templates that apply to an issue, the primary one first. */
export async function getEmailTemplates(issueKey: string) {
  const found = asArray(await callJeti({
    method: 'GET', url: '/email/template', query: { issueIdOrKey: issueKey.toUpperCase() },
  }, `Issue ${issueKey}`));
  const templates = found.map(asRecord).map((template, index) => defined({
    id: template.id,
    name: template.name,
    primary: index === 0 ? true : undefined,
    description: template.description,
    subject: template.subject,
    labels: template.labels,
  }));
  return { issueKey: issueKey.toUpperCase(), templates };
}

/** The 'from' addresses Email This Issue offers on an issue, with the one it would pick and where each is set. */
export async function getFromAddresses(issueKey: string) {
  const model = asRecord(await callJeti({
    method: 'GET', url: '/email/from', query: { issueIdOrKey: issueKey.toUpperCase() },
  }, `Issue ${issueKey}`));
  const addresses = asArray(model.fromAddresses).map(asRecord).map((item) => defined({
    address: item.fromAddress,
    preselected: item.selected === true ? true : undefined,
    setIn: SOURCES[String(item.sourceConfiguration)] ?? item.sourceConfiguration,
  }));
  return defined({ issueKey: issueKey.toUpperCase(), outgoingConnectionAvailable: model.outgoingConnectionAvailable, addresses });
}
