import { asArray, asRecord } from '../../tools/context.js';

/*
 * The app names each script by its path on the Jira server, as the SIL Manager does, and each person by their
 * username, display name, avatar and sometimes email; the tools keep the display name only. Projects are named by key
 * and issue types by id, which the tools turn into names where Jira gives them.
 */
export const text = (value: unknown): string | undefined =>
  (typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined);

const strings = (value: unknown) => asArray(value).map(text).filter((item): item is string => item !== undefined);
const numberOf = (value: unknown) => (typeof value === 'number' ? value : undefined);
const nonEmpty = <T>(items: T[]) => (items.length > 0 ? items : undefined);
const displayName = (value: unknown) => text(asRecord(value).displayName);

/** Whether `value` contains `search`, ignoring case; true without a search. */
export const matches = (value: string | undefined, search: string | undefined) =>
  !search || (value?.toLowerCase().includes(search.toLowerCase()) ?? false);

export function listenerOf(value: unknown, issueTypes: ReadonlyMap<string, string>) {
  const listener = asRecord(value);
  const events = asArray(listener.events).map(asRecord)
    .map((event) => text(event.name) ?? (event.id === undefined ? undefined : String(event.id)))
    .filter((event): event is string => event !== undefined);
  return {
    id: numberOf(listener.id),
    script: text(listener.path),
    events,
    enabled: listener.enabled === true,
    runs: listener.detached === true ? 'asynchronously' : 'synchronously',
    runAs: displayName(listener.user),
    projects: nonEmpty(strings(listener.filterProjects)),
    issueTypes: nonEmpty(strings(listener.filterIssueTypes).map((id) => issueTypes.get(id) ?? id)),
    eventClass: text(listener.filterEventClass),
  };
}

/** A job; one without a user runs with no one signed in, which the app's page shows as not authenticated. */
export function jobOf(value: unknown) {
  const job = asRecord(value);
  const signedIn = job.user !== null && typeof job.user === 'object';
  return {
    id: numberOf(job.id),
    script: text(job.path),
    schedule: text(job.schedule),
    nextRun: text(job.nextRun),
    runAs: signedIn ? displayName(job.user) : undefined,
    signedOut: signedIn ? undefined : true,
    argumentCount: asArray(job.args).length,
  };
}

/** A job's definition: its cron expression, or its interval such as 1h, and whether it runs only once. */
export function scheduleOf(value: unknown) {
  const definition = asRecord(value);
  const cron = text(definition.stype)?.toUpperCase() === 'CRON';
  const schedule = text(definition.schedule);
  return {
    kind: cron ? 'cron' : 'interval',
    cronExpression: cron ? schedule : undefined,
    interval: cron ? undefined : schedule,
    runsOnce: definition.repeatable === false ? true : undefined,
  };
}

export function panelOf(value: unknown) {
  const panel = asRecord(value);
  const names = strings(panel.issueTypesNames);
  return {
    id: numberOf(panel.id),
    name: text(panel.name),
    project: text(panel.project),
    issueTypes: nonEmpty(names.length > 0 ? names : strings(panel.issueTypes)),
    script: text(panel.templatePath),
    side: text(panel.displayType)?.toLowerCase(),
  };
}

export function liveFieldOf(value: unknown) {
  const config = asRecord(value);
  const categories = strings(config.categoriesNames);
  return {
    id: numberOf(config.id),
    name: text(config.name),
    description: text(config.description),
    script: text(config.silScriptPath),
    everywhere: config.global === true ? true : undefined,
    projects: nonEmpty(strings(config.projects)),
    projectCategories: nonEmpty(categories.length > 0 ? categories : asArray(config.projectCategories).map(String)),
    runsIn: nonEmpty(strings(config.applicationEnvironments)),
  };
}
