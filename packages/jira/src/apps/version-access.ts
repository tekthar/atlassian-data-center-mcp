import { VersionService } from '../jira-client/services/VersionService.js';
import { asRecord } from '../tools/context.js';

/*
 * Some apps keep Jira versions by id and give them whatever the project. Jira's version API answers as the caller: 404
 * for a version of a project they may not browse, and for one that isn't there.
 */

const idOf = (value: unknown) => (value === undefined || value === null ? undefined : String(value));

/** A Jira version as Jira gives it to the caller; nothing for one it doesn't show them or that isn't there. */
export async function visibleVersion(id: string): Promise<Record<string, unknown> | undefined> {
  if (!/^\d{1,19}$/.test(id)) return undefined;
  try {
    const version = asRecord(await VersionService.getVersion(id));
    return idOf(version.id) === id ? version : undefined;
  } catch (error) {
    if ([400, 404].includes(asRecord(error).status as number)) return undefined;
    throw error;
  }
}
