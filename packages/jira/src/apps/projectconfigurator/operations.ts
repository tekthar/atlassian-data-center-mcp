import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { displayNamesOfUsernames } from '../people.js';
import { callProjectConfigurator } from './client.js';
import { DEFAULT_RUNS } from './schemas.js';
import { defined, exportSettingOf, importSettingOf, runOf, settingName, text, usernameOf } from './shape.js';

/*
 * GET /history-log/{page}/{rowsPerPage} lists the runs newest first, from page 1, and GET /history-log/total/{rows}
 * the number of pages. GET /setting/export and GET /setting/import list the saved settings. All answer system
 * administrators only. An export setting names projects, which the tools give only when Jira's project list for the
 * caller has them, and count the rest; a system administrator may lack every permission in a project.
 */
export interface HistoryArgs { page?: number; limit?: number }

const pagesOf = (value: unknown) => {
  const pages = Number(value);
  return Number.isFinite(pages) && pages >= 0 ? Math.ceil(pages) : undefined;
};

export async function listHistory({ page = 1, limit = DEFAULT_RUNS }: HistoryArgs) {
  const [rows, pages] = await Promise.all([
    callProjectConfigurator('/history-log/{page}/{rowsPerPage}', { path: { page, rowsPerPage: limit } },
      'Project Configurator\'s history'),
    callProjectConfigurator('/history-log/total/{rowsPerPage}', { path: { rowsPerPage: limit } },
      'Project Configurator\'s history').catch(() => undefined),
  ]);
  const runs = asArray(rows);
  const usernames = runs.map(usernameOf).filter((name): name is string => name !== undefined);
  const people = await displayNamesOfUsernames(usernames);
  return defined({ page, pages: pagesOf(pages), runs: runs.map((run) => runOf(run, people)) });
}

const matches = (setting: unknown, name?: string) =>
  !name || (settingName(setting)?.toLowerCase().includes(name.toLowerCase()) ?? false);

async function savedSettings(kind: 'export' | 'import', name?: string): Promise<unknown[]> {
  const settings = asArray(await callProjectConfigurator(`/setting/${kind}`, {},
    `Project Configurator's saved ${kind} settings`));
  return settings.filter((setting) => matches(setting, name));
}

/** The project keys Jira lists for the caller. */
async function projectsShown(): Promise<Set<string>> {
  const projects = asArray(await ProjectService.getAllProjects()).map(asRecord);
  return new Set(projects.map((project) => text(project.key, 255)?.toUpperCase())
    .filter((key): key is string => key !== undefined));
}

export async function listExportSettings({ name }: { name?: string }) {
  const settings = await savedSettings('export', name);
  const shown = settings.length > 0 ? await projectsShown() : new Set<string>();
  return defined({ total: settings.length, settings: settings.map((setting) => exportSettingOf(setting, shown)) });
}

export async function listImportSettings({ name }: { name?: string }) {
  const settings = await savedSettings('import', name);
  return { total: settings.length, settings: settings.map(importSettingOf) };
}
