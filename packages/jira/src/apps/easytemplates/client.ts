import { withTimeout } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';
import { callApp, startAppRequest } from '../request.js';

/*
 * Easy Templates for Jira (`com.appliger.jira.templates`), by AppLiger, keeps everything in one table of keyed JSON
 * entries that its pages read and write through /rest/et/api/1.0/storage: a template's description under
 * `template-meta-<id>`, each issue it creates under `template-<id>-issue-<issue id>`, and when it was last used under
 * `template-usage-<id>`. Each entry's body is JSON written as text. Its reads check only that someone is signed in, so
 * a personal access token works. Routes were read from version 3.0.2; the others create, change and delete entries,
 * record a use, and empty the table.
 */
const BASE_PATH = '/et/api/1.0';

export const META_PREFIX = 'template-meta-';
export const USAGE_PREFIX = 'template-usage-';
export const issuePrefix = (templateId: string) => `template-${templateId}-issue-`;

const MISSING = 'Easy Templates\' storage was not found (404). '
  + 'Check that Easy Templates for Jira is installed and enabled here.';

const callStorage = (url: string, notFound: string) => callApp<unknown>(BASE_PATH, { method: 'GET', url }, {
  notFound,
  forbidden: (status) => `Easy Templates refused this (${status}): it found no one signed in to Jira.`,
});

/** The JSON an entry's body holds, or nothing when it isn't JSON. */
function bodyOf(entry: unknown): unknown {
  const body = asRecord(entry).body;
  if (typeof body !== 'string') return undefined;
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

/** GET /storage/entry/{key}: one entry's body; a 404, as for an entry that doesn't exist, becomes `notFound`. */
export async function readEntry(key: string, notFound: string): Promise<Record<string, unknown>> {
  return asRecord(bodyOf(await callStorage(`/storage/entry/${encodeURIComponent(key)}`, notFound)));
}

/**
 * GET /storage/entries/{prefix}: the bodies of the entries whose key starts with `prefix`, by key. The app matches with
 * SQL LIKE, so callers keep only the keys they expect.
 */
export async function readEntries(prefix: string): Promise<Map<string, unknown>> {
  const entries = asArray(await callStorage(`/storage/entries/${encodeURIComponent(prefix)}`, MISSING)).map(asRecord);
  return new Map(entries.filter((entry) => typeof entry.key === 'string')
    .map((entry) => [String(entry.key), bodyOf(entry)]));
}

/** GET /platform/context, whether Jira Software is installed; it reads no entry and changes nothing. */
export const probeEasyTemplates = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/platform/context' }), timeoutMs);
