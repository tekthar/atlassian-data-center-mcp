import { htmlToPlainText } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';

/*
 * A template is named as the app's comment editor names it, by its scope and id: "USER:4" for one of the caller's own,
 * "GENERAL:7" for a global one and "PROJECT:SUP:12" for one kept to a project. The app's list gives no owner, and the
 * text keeps the macros the app fills in when a template is used, such as $reporterName$, as written.
 */

const MAX_TEXT = 20000;
const HTML_TAG = /<[a-z][^>]*>/i;

const isSet = (entry: unknown) => entry !== undefined && entry !== null && entry !== '';

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => isSet(entry))) as Partial<T>;

export interface TemplateEntry {
  template: string;
  name: string;
  scope: string;
}

/** The scope a template is offered under in this context, or undefined when it isn't one the caller may see here. */
function scopeOf(type: unknown, scopeId: unknown, projectKey?: string): string | undefined {
  if (type === 'USER' && scopeId === 'USER') return 'personal';
  if (!projectKey) return undefined;
  if (type === 'GENERAL' && scopeId === 'GENERAL') return 'global';
  return type === 'PROJECT' && scopeId === `PROJECT:${projectKey}` ? `project ${projectKey}` : undefined;
}

/** A template from the app's list, kept only when it is the caller's own, global, or the project's asked about. */
export function shapeEntry(value: unknown, projectKey?: string): TemplateEntry | undefined {
  const entry = asRecord(value);
  const scope = scopeOf(entry.type, entry.scopeId, projectKey);
  if (!scope || !Number.isSafeInteger(entry.id) || (entry.id as number) < 0) return undefined;
  const name = typeof entry.name === 'string' ? entry.name.trim() : '';
  return { template: `${String(entry.scopeId)}:${String(entry.id)}`, name, scope };
}

/** Whether the app's list gave a global template, which is listed only for a project. */
export const isGlobal = (value: unknown) => asRecord(value).type === 'GENERAL';

/** A template's text: HTML as plain text, wiki markup and macros as written, cut when very long. */
export function templateText(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const text = HTML_TAG.test(value) ? htmlToPlainText(value) : value;
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : text;
}
