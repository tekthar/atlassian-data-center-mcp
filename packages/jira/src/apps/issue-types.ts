import { IssuetypeService } from '../jira-client/services/IssuetypeService.js';
import { asArray, asRecord } from '../tools/context.js';

/** Issue type names by id, when any are needed; none when Jira refuses. */
export async function issueTypeNames(needed = true): Promise<ReadonlyMap<string, string>> {
  if (!needed) return new Map();
  try {
    const types = asArray(await IssuetypeService.getIssueAllTypes()).map(asRecord);
    return new Map(types.map((type) => [String(type.id), String(type.name)]));
  } catch {
    return new Map();
  }
}
