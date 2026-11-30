import { z } from 'zod';
import {
  draftGapIssue,
  enabledPlugins,
  findAppGaps,
  resolveApp,
  respond,
  type KnownApp,
  type PolicyRegistrar,
  type ToolCatalog,
} from '@atlassian-dc-mcp/common';
import { OpenAPI } from '../jira-client/core/OpenAPI.js';
import { ServerInfoService } from '../jira-client/index.js';
import { asRecord, type JiraToolContext } from '../tools/context.js';
import { startAppRequest } from './request.js';

/*
 * Tools for what the other tools can't do. Both answer with links to this project's GitHub issue forms, filled in,
 * which the user reviews and submits from their own account: nothing leaves the server. Agents that meet a gap
 * report it, so the gaps get found by the people who run into them.
 */

export const GAPS_TOOL = 'jira_reportToolGap';


export const GAPS_CATALOG: ToolCatalog = {
  toolsets: {
    jira_gaps: { description: "Ask for tools that don't exist yet: a prefilled GitHub issue for a task no tool covers, and the installed apps without tools", default: false },
  },
  tools: {
    [GAPS_TOOL]: { toolset: 'jira_gaps', access: 'read' },
    // Read tools stay ungated; anyone but an administrator gets the plugin manager's refusal explained.
    jira_findAppGaps: { toolset: 'jira_gaps', access: 'read' },
  },
};

const NOTHING_SENT = 'Nothing has been sent. Give the user the link: it opens the issue form filled in, and they review it, ' +
  'add what is missing and submit it from their own GitHub account.';

const USER_SUBMITS = 'Nothing is sent: the user opens the link, reviews the issue and submits it from their own GitHub account.';

const PLUGIN_MANAGER = '/plugins/1.0';
const INSTALLED_PLUGINS = 'application/vnd.atl.plugins.installed+json';

const isRefusal = (error: unknown) => [401, 403].includes(Number(asRecord(error).status));

async function jiraVersion(): Promise<string | undefined> {
  try {
    return String(asRecord(await ServerInfoService.getServerInfo()).version ?? '') || undefined;
  } catch {
    return undefined;
  }
}

/** Jira's plugin manager list, which only administrators may read. */
async function readPluginList(): Promise<unknown> {
  // The plugin manager answers 406 to application/json, and the client hands its own media type back as text.
  const body = await startAppRequest<unknown>(PLUGIN_MANAGER, { method: 'GET', url: '/', headers: { Accept: INSTALLED_PLUGINS } });
  return typeof body === 'string' ? JSON.parse(body) : body;
}

/** The installed plugins, or none when the user may not read them or the plugin manager doesn't answer. */
async function pluginsIfAllowed() {
  try {
    return enabledPlugins(await readPluginList());
  } catch {
    return [];
  }
}

export const gapSchemas = {
  reportToolGap: {
    task: z.string().min(10).describe('What you were asked to do, in general terms, e.g. "Add a row to a STAGIL table on an issue" or "List the sprints of a board with their goals"'),
    app: z.string().optional().describe('The Marketplace app the task belongs to, by name, e.g. "Xray", when it belongs to one'),
    tried: z.string().optional().describe('The tools you tried and what happened, without data from the instance'),
    proposal: z.string().optional().describe('A tool, argument or REST endpoint that would do it, if you know one'),
  },
};

interface GapReportInput {
  task: string;
  app?: string;
  tried?: string;
  proposal?: string;
}

async function reportToolGap(report: GapReportInput, known: readonly KnownApp[]) {
  const [productVersion, plugins] = await Promise.all([jiraVersion(), report.app ? pluginsIfAllowed() : []]);
  const app = report.app ? resolveApp(report.app, known, plugins) : undefined;
  const issue = draftGapIssue(report, {
    product: 'Jira', productVersion, server: 'mcp-jira-dc', tool: GAPS_TOOL, instanceUrl: OpenAPI.BASE, app,
  });
  return { issueUrl: issue.url, form: issue.form, title: issue.title, jiraVersion: productVersion, app, next: NOTHING_SENT };
}

async function listAppGaps(known: readonly KnownApp[], offered: readonly string[]) {
  const [productVersion, pluginList] = await Promise.all([jiraVersion(), readPluginList().catch((error: unknown) => {
    if (isRefusal(error)) throw new Error('Only a Jira administrator may list the installed apps: Jira\'s plugin manager refused.');
    throw error;
  })]);
  const gaps = findAppGaps(pluginList, { product: 'Jira', productVersion, known, offered });
  return { jiraVersion: productVersion, ...gaps, next: gaps.unsupported.length ? NOTHING_SENT : 'Every installed app has tools.' };
}

export interface GapToolApps {
  /** Every app this server has tools for. */
  known: readonly KnownApp[];
  /** Ids of the apps whose tools were registered. */
  offered: readonly string[];
}

export function registerGapTools(tools: PolicyRegistrar, context: JiraToolContext, { known, offered }: GapToolApps): void {
  tools.registerTool(
    'jira_reportToolGap',
    {
      description: `Draft a GitHub issue asking for a tool this server doesn't have, when none can do what you were asked in the ${context.instanceType}: a Jira task, or one in a Marketplace app that has no tools or lacks the one you need. Returns a link to this project's issue form, filled in with the task and the Jira and app versions. ${USER_SUBMITS} The issue is public, so describe the task in general terms: no instance address, project or issue keys, people's names or customer data; addresses and emails are masked anyway. Search with jira_searchTools first.`,
      inputSchema: z.object(gapSchemas.reportToolGap),
    },
    async (report) => respond(() => reportToolGap(report, known), 'Error drafting the issue'),
  );

  tools.registerTool(
    'jira_findAppGaps',
    {
      description: `List the Marketplace apps installed on the ${context.instanceType} and whether this server has tools for them. Each app without tools comes with a link to a prefilled GitHub issue asking for them. ${USER_SUBMITS} Reads Jira's plugin manager, which only Jira administrators may read.`,
      inputSchema: z.object({}),
    },
    async () => respond(() => listAppGaps(known, offered), 'Error listing the installed apps'),
  );
}
