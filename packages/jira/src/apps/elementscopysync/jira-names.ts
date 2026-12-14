import { FieldService } from '../../jira-client/services/FieldService.js';
import { IssueLinkTypeService } from '../../jira-client/services/IssueLinkTypeService.js';
import { IssuetypeService } from '../../jira-client/services/IssuetypeService.js';
import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * The app keeps Jira's ids: of fields, projects, issue types and link types. Each is named from Jira's own lists, read
 * as the caller; an id Jira doesn't list, or one that belongs to another Jira, stays as it is.
 */

export type Names = Map<string, string>;
export type NameKind = 'fields' | 'projects' | 'issueTypes' | 'linkTypes';
export type JiraNames = Partial<Record<NameKind, Names>>;

type Entry = Record<string, unknown>;
const str = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

const LOADERS: Record<NameKind, { load: () => Promise<unknown>; entries: (value: unknown) => unknown[]; label: (entry: Entry) => string | undefined }> = {
  fields: { load: () => FieldService.getFields(), entries: asArray, label: (entry) => (str(entry.name) ? `${entry.name} (${entry.id})` : undefined) },
  projects: { load: () => ProjectService.getAllProjects(), entries: asArray, label: (entry) => (str(entry.key) ? `${entry.name} (${entry.key})` : str(entry.name)) },
  issueTypes: { load: () => IssuetypeService.getIssueAllTypes(), entries: asArray, label: (entry) => str(entry.name) },
  linkTypes: { load: () => IssueLinkTypeService.getIssueLinkTypes(), entries: (value) => asArray(asRecord(value).issueLinkTypes), label: (entry) => str(entry.name) },
};

async function namesOf(kind: NameKind): Promise<Names> {
  const loader = LOADERS[kind];
  try {
    const entries = loader.entries(await loader.load()).map(asRecord);
    return new Map(entries.flatMap((entry) => {
      const label = loader.label(entry);
      return label && entry.id !== undefined ? [[String(entry.id), label] as [string, string]] : [];
    }));
  } catch {
    return new Map();
  }
}

/** The names of the kinds asked for, read from Jira at once. */
export async function loadNames(kinds: NameKind[]): Promise<JiraNames> {
  const maps = await Promise.all(kinds.map(namesOf));
  return Object.fromEntries(kinds.map((kind, index) => [kind, maps[index]]));
}

/** An id's name, or the id when it has none; undefined for no id. */
export function named(names: Names | undefined, id: unknown): string | undefined {
  if (id === undefined || id === null || id === '') return undefined;
  return names?.get(String(id)) ?? String(id);
}
