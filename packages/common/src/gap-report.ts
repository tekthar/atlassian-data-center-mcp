import { redactSecrets } from './redact.js';

/*
 * Agents meet tasks no tool covers. These helpers turn such a gap into a link to one of this project's GitHub issue
 * forms, filled in through the query string: the user opens it, reviews it and submits it, so nothing is sent from
 * here. The field ids are those in .github/ISSUE_TEMPLATE, and a dropdown takes the exact text of one of its options.
 */

export const PROJECT_REPOSITORY = 'tekthar/atlassian-data-center-mcp';
const NEW_ISSUE = `https://github.com/${PROJECT_REPOSITORY}/issues/new`;

/** GitHub refuses much longer links, so the longest text is shortened until the link fits. */
export const MAX_ISSUE_URL_LENGTH = 8000;

export type ServerName = 'mcp-jira-dc' | 'mcp-confluence-dc' | 'mcp-bitbucket-dc';

const APP_KINDS = {
  unsupported: "Support for an app that isn't supported yet",
  missing: 'A supported app is missing a task I need',
} as const;

export interface AppSupportIssue {
  title: string;
  kind: keyof typeof APP_KINDS;
  /** The app's name and Marketplace link. */
  app: string;
  versions: string;
  tasks?: string;
}

export interface FeatureIssue {
  title: string;
  server: ServerName;
  problem: string;
  today: string;
  proposal?: string;
}

const query = (params: Record<string, string>) =>
  Object.entries(params).map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`).join('&');

/** A link to the issue form `template` with `fields` filled in. */
export function issueFormUrl(template: string, fields: Record<string, string | undefined>, maxLength = MAX_ISSUE_URL_LENGTH): string {
  const values: Record<string, string> = {};
  for (const [name, value] of Object.entries(fields)) {
    if (value?.trim()) values[name] = value.trim();
  }
  for (;;) {
    const url = `${NEW_ISSUE}?${query({ template, ...values })}`;
    const [longest] = Object.keys(values).sort((a, b) => values[b].length - values[a].length);
    if (url.length <= maxLength || !longest || values[longest].length <= 1) return url;
    // An encoded character takes up to 9 characters of the link; cutting a third of the excess always makes progress.
    const keep = values[longest].length - Math.ceil((url.length - maxLength) / 3) - 1;
    values[longest] = `${values[longest].slice(0, Math.max(0, keep))}…`;
  }
}

export function appSupportIssueUrl({ title, kind, app, versions, tasks }: AppSupportIssue): string {
  return issueFormUrl('app_support.yml', { title, kind: APP_KINDS[kind], app, versions, tasks });
}

export function featureIssueUrl({ title, server, problem, today, proposal }: FeatureIssue): string {
  return issueFormUrl('feature_request.yml', { title, server, problem, today, proposal });
}

/** An email address, each part bounded by the lengths addresses allow, so a long run of `+` or dots can't make it slow. */
const EMAIL = /[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63}){1,8}/g;
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Text for a public issue: the instance's address, email addresses and registered secrets masked. */
export function forPublicIssue(text: string, instanceUrl?: string): string {
  let result = redactSecrets(text).replace(EMAIL, '<email>');
  const host = instanceUrl ? hostOf(instanceUrl) : undefined;
  if (host) result = result.replace(new RegExp(`(?:https?://)?${escapeRegExp(host)}[^\\s)"'<>]*`, 'gi'), '<instance>');
  return result;
}

function hostOf(url: string): string | undefined {
  try {
    return new URL(url).host || undefined;
  } catch {
    return undefined;
  }
}

/** The first line of `text`, cut at a word to at most `max` characters, for an issue title. */
export function titleFrom(text: string, max = 80): string {
  const line = text.trim().split('\n')[0].trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > max / 2 ? cut.lastIndexOf(' ') : cut.length)}…`;
}
