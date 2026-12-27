import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';
import type { People } from '../people.js';

/*
 * The app answers a run of its history as an id, the task's UUID, the time as dd/MM/yyyy HH:mm:ss in the server's time
 * zone, the username of whoever ran it, the event and result in words, and the files it kept, each with its absolute
 * path on the Jira server. Saved settings hold their options as text, "true" or "false" or a mode's name, and every
 * value HTML-encoded, as the app encodes each one it is sent to save. The tools give people by display name, times
 * year first, settings as plain text, and file names without directories; server paths are left out.
 */
type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;

export function text(value: unknown, max = 200): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const trimmed = String(value).trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

/** A saved setting's value, which the app keeps HTML-encoded, as plain text. */
const saved = (value: unknown, max = 200) => text(typeof value === 'string' ? htmlToPlainText(value) : value, max);

export const settingName = (value: unknown) => saved(asRecord(value).name, 1000);

const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);

/** "true" or "false" as a flag, and any other option as its text. */
const option = (value: unknown) => {
  const typed = typeof value === 'boolean' ? String(value) : saved(value, 60)?.toLowerCase();
  if (typed === 'true' || typed === 'false') return typed === 'true';
  return saved(value, 60);
};

/** dd/MM/yyyy HH:mm:ss as yyyy-MM-dd HH:mm:ss, in the server's time zone; other text as it came. */
export function serverTime(value: unknown): string | undefined {
  const typed = text(value, 40);
  const parts = typed?.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2}(?::\d{2})?)$/);
  return parts ? `${parts[3]}-${parts[2]}-${parts[1]} ${parts[4]}` : typed;
}

/** A file's name without the directories before it. */
export const baseName = (value: unknown) => text(String(text(value, 500) ?? '').split(/[\\/]/).pop(), 200);

export const usernameOf = (value: unknown) => text(asRecord(value).user, 255);

/** A run of the history: what was run, when, by whom (display name) and with what result, and the files it kept. */
export function runOf(value: unknown, people: People) {
  const run = asRecord(value);
  const username = usernameOf(run);
  const files = asArray(run.resources).map(asRecord)
    .map((file) => defined({ kind: text(file.displayName, 100), type: text(file.type, 40) }))
    .filter((file) => Object.keys(file).length > 0);
  return defined({
    id: count(run.id), taskId: text(run.taskUuid, 60), when: serverTime(run.date),
    event: text(run.event), result: text(run.result, 500), by: username ? people.get(username) : undefined,
    files: files.length > 0 ? files : undefined,
  });
}

/** The project keys an export setting names, as it stores them, one or several in a list. */
export const projectKeysOf = (value: unknown): string[] => [...new Set(String(saved(value, 20000) ?? '')
  .split(/[\s,;|[\]"]+/).map((key) => key.toUpperCase()).filter((key) => /^[A-Z][A-Z0-9_]{0,254}$/.test(key)))];

/** An export setting, its projects named only when Jira shows them to the caller. */
export function exportSettingOf(value: unknown, shown: ReadonlySet<string>) {
  const setting = asRecord(value);
  const keys = projectKeysOf(setting.selectedProjectKeys);
  const projects = keys.filter((key) => shown.has(key));
  return defined({
    id: count(setting.id), name: settingName(setting), projects: projects.length > 0 ? projects : undefined,
    projectsHidden: keys.length - projects.length || undefined, scope: option(setting.exportScope),
    fileName: baseName(saved(setting.fileName, 500)), unusedCustomFieldsLeftOut: option(setting.filterUnusedCF),
    customFieldFilter: option(setting.filterCFMode), attachments: option(setting.attachmentMode),
    users: option(setting.userExportMode), groups: option(setting.groupExportMode),
    filters: option(setting.jiraFilterExportMode), dashboards: option(setting.jiraDashboardExportMode),
    agileBoards: option(setting.agileBoardsExportMode),
  });
}

/** An import setting; the server folder attachments are taken from is said to be set, not named. */
export function importSettingOf(value: unknown) {
  const setting = asRecord(value);
  return defined({
    id: count(setting.id), name: settingName(setting), mode: option(setting.importMode),
    uploadType: option(setting.importUploadType), simulation: option(setting.isSimulation),
    createExtraProjects: option(setting.createExtraProjects), smartCustomFieldContexts: option(setting.smartCFContexts),
    publishDrafts: option(setting.publishDrafts), doNotLoadObjects: option(setting.doNotLoadObjects),
    allowDifferentJiraVersionData: option(setting.allowDifferentJiraVersionData),
    attachmentsFromServerFolder: text(setting.attachmentsPath, 2000) ? true : undefined,
  });
}
