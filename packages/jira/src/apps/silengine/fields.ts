import { FieldService } from '../../jira-client/services/FieldService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callSil, MISSING } from './client.js';
import { DEFAULT_PAGE } from './schemas.js';
import { usageOf } from './shape.js';

/*
 * SIL scripts can name a custom field by an alias instead of its id. The app keeps the aliases by field id, and an
 * index of where its scripts use each field, by id or alias, built as it reads them. Both routes answer only Jira
 * administrators, which the app checks itself, and both only read.
 */

/** Jira's names for its fields, by id; none when Jira refuses. */
async function fieldNames(): Promise<ReadonlyMap<string, string>> {
  try {
    const fields = asArray(await FieldService.getFields()).map(asRecord);
    return new Map(fields.filter((field) => typeof field.name === 'string')
      .map((field) => [String(field.id), String(field.name)]));
  } catch {
    return new Map();
  }
}

const aliasesIn = (value: unknown) => asArray(value).filter((alias): alias is string => typeof alias === 'string');

const contains = (values: (string | undefined)[], search: string | undefined) =>
  !search || values.some((value) => value?.toLowerCase().includes(search.toLowerCase()));

export async function getFieldAliases({ search }: { search?: string }) {
  const [entries, names] = await Promise.all([
    callSil('commons', { method: 'GET', url: '/admin/aliases/entries' }, MISSING), fieldNames(),
  ]);
  const fields = Object.entries(asRecord(entries))
    .map(([fieldId, aliases]) => ({ fieldId, field: names.get(fieldId), aliases: aliasesIn(aliases) }))
    .filter((field) => field.aliases.length > 0 && contains([field.fieldId, field.field, ...field.aliases], search))
    .sort((a, b) => a.fieldId.localeCompare(b.fieldId, undefined, { numeric: true }));
  return { total: fields.length, fields };
}

export interface FindFieldUsageArgs { fieldId: string; startAt?: number; maxResults?: number }

/** GET /admin/cf/{id}/usage: where the app's scripts use the field, by its id or any of its aliases. */
export async function findFieldUsage({ fieldId, startAt = 0, maxResults = DEFAULT_PAGE }: FindFieldUsageArgs) {
  const [locations, names] = await Promise.all([
    callSil('commons', { method: 'GET', url: '/admin/cf/{fieldId}/usage', path: { fieldId } }, MISSING), fieldNames(),
  ]);
  const usages = asArray(locations).map(usageOf).filter((usage) => usage.script || usage.integrationPoint);
  const page = usages.slice(startAt, startAt + maxResults);
  const next = startAt + page.length;
  return {
    fieldId, field: names.get(fieldId), total: usages.length, startAt, usages: page,
    nextStartAt: next < usages.length ? next : undefined,
  };
}
