import { asArray, asRecord } from '../../tools/context.js';
import { issueTypeNames } from '../issue-types.js';
import { callPowerScripts } from './client.js';
import { DEFAULT_PAGE } from './schemas.js';
import { jobOf, listenerOf, liveFieldOf, matches, panelOf, scheduleOf, text } from './shape.js';

/*
 * Each list is one GET route of the app's administration pages, which answers Jira administrators only and gives the
 * whole list; the tools filter and page it. A scheduled job's definition comes from its own route by id, which answers
 * a list of the job, or nothing for an id the app doesn't have.
 */
const LISTENERS = '/listener/listeners';
const JOBS = '/scheduler/jobs';
const PANELS = '/silpanel/config';
const ANONYMOUS_PANELS = '/silpanel/config/anonymous';
const LIVE_FIELDS = '/lfc/config';
const STARTUP = '/startstop';

const list = async (url: string) => asArray(await callPowerScripts(url));

export interface PageArgs { startAt?: number; maxResults?: number; script?: string }

function pageOf<T>(key: string, items: T[], { startAt = 0, maxResults = DEFAULT_PAGE }: PageArgs) {
  const page = items.slice(startAt, startAt + maxResults);
  const next = startAt + page.length;
  return { total: items.length, startAt, [key]: page, nextStartAt: next < items.length ? next : undefined };
}

const sameKey = (a: string | undefined, b: string) => a?.toUpperCase() === b.toUpperCase();

export async function getOverview() {
  const [listeners, jobs, panels, liveFields, startup, anonymous] = await Promise.all([
    list(LISTENERS), list(JOBS), list(PANELS), list(LIVE_FIELDS), callPowerScripts(STARTUP),
    callPowerScripts(ANONYMOUS_PANELS),
  ]);
  return {
    listeners: listeners.length,
    enabledListeners: listeners.filter((listener) => asRecord(listener).enabled === true).length,
    scheduledJobs: jobs.length,
    issuePanels: panels.length,
    liveFields: liveFields.length,
    startupScript: text(asRecord(startup).startupScript),
    shutdownScript: text(asRecord(startup).shutdownScript),
    panelsShownToAnonymousUsers: anonymous === true,
  };
}

export interface ListListenersArgs extends PageArgs { event?: string }

/** GET /listener/listeners, in the app's order, with Jira's names for the issue types a listener keeps to. */
export async function listListeners(args: ListListenersArgs) {
  const [listeners, types] = await Promise.all([list(LISTENERS), issueTypeNames()]);
  const onEvent = (events: string[]) => !args.event || events.some((name) => matches(name, args.event));
  const found = listeners.map((listener) => listenerOf(listener, types))
    .filter((listener) => matches(listener.script, args.script) && onEvent(listener.events));
  return pageOf('listeners', found, args);
}

export interface ListScheduledJobsArgs extends PageArgs { jobId?: number }

/** GET /scheduler/definition/{id}, with the job as GET /scheduler/jobs lists it. */
async function getScheduledJob(jobId: number) {
  const [jobs, definitions] = await Promise.all([
    list(JOBS), callPowerScripts('/scheduler/definition/{id}', { path: { id: jobId } }),
  ]);
  const job = jobs.map(jobOf).find((listed) => listed.id === jobId);
  const definition = asArray(definitions)[0];
  if (!job || definition === undefined) {
    throw new Error(`Scheduled job ${jobId} was not found. List the jobs with powerscripts_listScheduledJobs.`);
  }
  return { ...job, ...scheduleOf(definition) };
}

export async function listScheduledJobs(args: ListScheduledJobsArgs) {
  if (args.jobId !== undefined) return getScheduledJob(args.jobId);
  const jobs = (await list(JOBS)).map(jobOf).filter((job) => matches(job.script, args.script));
  return pageOf('jobs', jobs, args);
}

export interface ByProjectArgs extends PageArgs { projectKey?: string }

/** GET /silpanel/config, and whether the panels show to people who aren't signed in. */
export async function listIssuePanels(args: ByProjectArgs) {
  const [panels, anonymous] = await Promise.all([list(PANELS), callPowerScripts(ANONYMOUS_PANELS)]);
  const { projectKey, script } = args;
  const found = panels.map(panelOf)
    .filter((panel) => matches(panel.script, script) && (!projectKey || sameKey(panel.project, projectKey)));
  return { shownToAnonymousUsers: anonymous === true, ...pageOf('panels', found, args) };
}

/** GET /lfc/config; one that applies everywhere counts for every project. */
export async function listLiveFields(args: ByProjectArgs) {
  const { projectKey, script } = args;
  const inProject = (field: ReturnType<typeof liveFieldOf>) => !projectKey || field.everywhere === true
    || (field.projects ?? []).some((key) => sameKey(key, projectKey));
  const found = (await list(LIVE_FIELDS)).map(liveFieldOf)
    .filter((field) => matches(field.script, script) && inProject(field));
  return pageOf('liveFields', found, args);
}
