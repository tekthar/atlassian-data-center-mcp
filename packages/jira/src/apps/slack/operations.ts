import { asArray, asRecord } from '../../tools/context.js';
import { browsableIssue } from '../issue-access.js';
import { callSlack } from './client.js';
import { DEFAULT_MENTIONS } from './schemas.js';
import { dedicatedChannelOf, defined, mentionOf, text } from './shape.js';

/*
 * GET /issue-mentions/{issueKey} and GET /issuepanel/data/{issueKey} check that the caller may browse the issue,
 * and the tools ask Jira first too, so an issue they may not browse is refused before the app is asked. The app
 * reads each mention's channel from Slack with the caller's own linked Slack account and leaves out the mentions in
 * channels Slack doesn't show them, so someone who hasn't linked their Slack account sees none. The panel data says
 * whether that account may open the issue's dedicated channel; the tools give a private channel's name only then.
 * GET /connection lists the linked workspaces to any signed-in user; the tools keep only their names and any error.
 */
export interface MentionsArgs { issueKey: string; limit?: number }

const hidden = (issueKey: string) => `Jira found no issue ${issueKey.toUpperCase()}, or you may not browse it.`;

/** The Slack messages that mention the issue, newest first, in the channels Slack shows the caller. */
export async function getIssueMentions({ issueKey, limit = DEFAULT_MENTIONS }: MentionsArgs) {
  const issue = await browsableIssue(issueKey);
  const answer = await callSlack('/issue-mentions/{issueKey}', { issueKey: issue.key },
    `The Slack mentions of ${issue.key}`, hidden(issue.key));
  const mentions = asArray(answer).map(mentionOf).sort((a, b) => (b.sortKey ?? 0) - (a.sortKey ?? 0));
  const page = mentions.slice(0, limit).map(({ sortKey: _sortKey, ...mention }) => mention);
  return defined({
    issueKey: issue.key, summary: issue.summary, total: mentions.length, mentions: page,
    mentionsNotListed: mentions.length - page.length || undefined,
  });
}

/** The linked Slack workspaces, by id, with their names. */
async function workspaceList(): Promise<{ id?: string; name?: string; connectionError?: string }[]> {
  const answer = asRecord(await callSlack('/connection', undefined, 'The linked Slack workspaces'));
  return asArray(answer.workspaces).map(asRecord).map((workspace) => ({
    id: text(workspace.teamId), name: text(workspace.teamName), connectionError: text(workspace.connectionError),
  }));
}

/** The Slack workspaces linked to Jira: each one's name and any connection error. */
export async function listWorkspaces() {
  const workspaces = await workspaceList();
  return { total: workspaces.length, workspaces: workspaces.map(({ id: _id, ...workspace }) => defined(workspace)) };
}

const workspaceNames = async () => new Map((await workspaceList().catch(() => []))
  .flatMap(({ id, name }) => (id && name ? [[id, name] as const] : [])));

/** The issue's dedicated Slack channel, and the workspaces where the caller hasn't linked their own Slack account. */
export async function getIssueChannel({ issueKey }: { issueKey: string }) {
  const issue = await browsableIssue(issueKey);
  const data = asRecord(await callSlack('/issuepanel/data/{issueKey}', { issueKey: issue.key },
    `The Slack channel of ${issue.key}`, hidden(issue.key)));
  const channel = data.dedicatedChannel;
  const notLinked = asArray(data.notConfirmedLinks).map((link) => text(asRecord(link).teamName))
    .filter((name): name is string => name !== undefined);
  const hasChannel = channel !== null && typeof channel === 'object';
  return defined({
    issueKey: issue.key, summary: issue.summary,
    dedicatedChannel: hasChannel
      ? dedicatedChannelOf(channel, data.userCanAccessChannel === true, await workspaceNames()) : undefined,
    noDedicatedChannel: hasChannel ? undefined : true,
    workspacesYouHaveNotLinked: notLinked.length ? notLinked : undefined,
  });
}
