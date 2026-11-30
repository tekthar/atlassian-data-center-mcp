import { appSupportIssueUrl, featureIssueUrl, forPublicIssue, titleFrom, type ServerName } from './gap-report.js';

/*
 * The two ways an agent finds a gap: a task no tool covers, and an installed app no tool covers. Installed apps come
 * from the plugin manager's list, GET /rest/plugins/1.0/, which only administrators may read. An app counts when a
 * user installed it and it is enabled; Atlassian's own plugins and language packs come with the product.
 */

const MARKETPLACE = 'https://marketplace.atlassian.com/plugins/';

export interface InstalledPlugin {
  key: string;
  name: string;
  version: string;
  vendor: string;
  userInstalled: boolean;
}

/** An app a server has tools for, with the plugin keys it installs. */
export interface KnownApp {
  id: string;
  name: string;
  pluginKeys: readonly string[];
}

const asObject = (value: unknown): Record<string, unknown> =>
  (typeof value === 'object' && value !== null ? value as Record<string, unknown> : {});

/** The enabled plugins in the plugin manager's answer. */
export function enabledPlugins(pluginList: unknown): InstalledPlugin[] {
  const plugins = asObject(pluginList).plugins;
  return (Array.isArray(plugins) ? plugins : []).map(asObject).filter((plugin) => plugin.enabled === true).map((plugin) => ({
    key: String(plugin.key ?? ''),
    name: String(plugin.name ?? plugin.key ?? ''),
    version: String(plugin.version ?? ''),
    vendor: String(asObject(plugin.vendor).name ?? ''),
    userInstalled: plugin.userInstalled === true,
  }));
}

export const marketplaceLink = (pluginKey: string) => `${MARKETPLACE}${encodeURIComponent(pluginKey)}`;

export const versionsLine = (app: string, appVersion: string | undefined, product: string, productVersion: string | undefined) =>
  `${app} ${appVersion || '(version unknown)'} on ${product} Data Center ${productVersion || '(version unknown)'}`;

export interface ProductFacts {
  product: string;
  productVersion?: string;
}

export interface AppGapsOptions extends ProductFacts {
  known: readonly KnownApp[];
  /** Ids of the apps whose tools this server registered. */
  offered: readonly string[];
}

/** The installed apps this server has tools for, and those it has none for, each with a link to ask for them. */
export function findAppGaps(pluginList: unknown, options: AppGapsOptions) {
  const plugins = enabledPlugins(pluginList);
  const byKey = new Map(plugins.map((plugin) => [plugin.key, plugin]));
  const claimed = new Set(options.known.flatMap((app) => app.pluginKeys));
  const supported = options.known.flatMap((app) => {
    const plugin = app.pluginKeys.map((key) => byKey.get(key)).find(Boolean);
    return plugin ? [{ app: app.name, id: app.id, version: plugin.version, toolsOffered: options.offered.includes(app.id) }] : [];
  });
  const unsupported = plugins
    .filter((plugin) => plugin.userInstalled && !/^atlassian\b/i.test(plugin.vendor) && !claimed.has(plugin.key))
    .map((plugin) => ({
      app: plugin.name,
      key: plugin.key,
      version: plugin.version,
      vendor: plugin.vendor,
      marketplace: marketplaceLink(plugin.key),
      requestUrl: appSupportIssueUrl({
        title: `Support for ${plugin.name}`,
        kind: 'unsupported',
        app: `${plugin.name}, ${marketplaceLink(plugin.key)}`,
        versions: versionsLine(plugin.name, plugin.version, options.product, options.productVersion),
      }),
    }));
  return { supported, unsupported };
}

export interface ResolvedApp {
  name: string;
  version?: string;
  supported: boolean;
  marketplace?: string;
}

/** How well `name` matches what was asked for: 3 the same, 2 containing it, just over 1 contained in it, 0 not at all. */
function matchScore(wanted: string, name: string): number {
  const lower = name.toLowerCase();
  if (lower === wanted) return 3;
  if (lower.includes(wanted)) return 2;
  return wanted.includes(lower) ? 1 + lower.length / 1000 : 0;
}

function bestMatch<T>(items: readonly T[], score: (item: T) => number): T | undefined {
  const scored = items.map((item) => ({ item, score: score(item) })).filter((entry) => entry.score > 0);
  return scored.sort((a, b) => b.score - a.score)[0]?.item;
}

/** The app `text` names: one this server knows first, then an installed one, when `plugins` could be read. */
export function resolveApp(text: string, known: readonly KnownApp[], plugins: InstalledPlugin[] = []): ResolvedApp | undefined {
  const wanted = text.trim().toLowerCase();
  if (!wanted) return undefined;
  const app = bestMatch(known, (candidate) => (candidate.id === wanted ? 3 : matchScore(wanted, candidate.name)));
  if (app) {
    const plugin = plugins.find((installed) => app.pluginKeys.includes(installed.key));
    return { name: app.name, version: plugin?.version, supported: true, marketplace: marketplaceLink(app.pluginKeys[0]) };
  }
  const plugin = bestMatch(plugins, (installed) => (installed.key.toLowerCase() === wanted ? 3 : matchScore(wanted, installed.name)));
  return plugin ? { name: plugin.name, version: plugin.version, supported: false, marketplace: marketplaceLink(plugin.key) } : undefined;
}

export interface GapReport {
  /** What the agent was asked to do, in general terms. */
  task: string;
  /** The Marketplace app the task belongs to, if any. */
  app?: string;
  /** What the agent tried, and what happened. */
  tried?: string;
  /** A tool, argument or REST endpoint that would do it. */
  proposal?: string;
}

export interface GapContext extends ProductFacts {
  server: ServerName;
  /** The tool drafting the issue, named in it so maintainers know where it came from. */
  tool: string;
  instanceUrl?: string;
  /** The app the report names, as the server and the instance know it. */
  app?: ResolvedApp;
}

export interface GapIssue {
  form: string;
  title: string;
  url: string;
}

/** A prefilled issue for a gap: the app support form when the task belongs to an app, the feature request form otherwise. */
export function draftGapIssue(report: GapReport, context: GapContext): GapIssue {
  const clean = (text: string | undefined) => (text?.trim() ? forPublicIssue(text, context.instanceUrl) : undefined);
  const task = clean(report.task) ?? '';
  const signature = `Drafted by an agent with ${context.tool}.`;
  if (!report.app?.trim()) {
    const title = titleFrom(task);
    const today = [clean(report.tried) ?? 'No tool covers it.', signature].join('\n\n');
    return { form: 'Feature request', title, url: featureIssueUrl({ title, server: context.server, problem: task, today, proposal: clean(report.proposal) }) };
  }
  const app = context.app ?? { name: clean(report.app) ?? '', supported: false };
  const title = app.supported ? `${app.name}: ${titleFrom(task, 70)}` : `Support for ${app.name}`;
  const tried = clean(report.tried);
  const proposal = clean(report.proposal);
  const tasks = [task, tried && `What happened: ${tried}`, proposal && `Idea: ${proposal}`, signature].filter(Boolean).join('\n\n');
  return {
    form: 'Jira app support',
    title,
    url: appSupportIssueUrl({
      title,
      kind: app.supported ? 'missing' : 'unsupported',
      app: app.marketplace ? `${app.name}, ${app.marketplace}` : app.name,
      versions: versionsLine(app.name, app.version, context.product, context.productVersion),
      tasks,
    }),
  };
}
