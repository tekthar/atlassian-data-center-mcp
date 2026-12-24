import { asArray, asRecord } from '../../tools/context.js';
import { defined, scalar, text } from '../shape.js';
import { callConfiForms } from './client.js';
import { pageTitles } from '../lookups.js';
import type { Page } from './page.js';

/*
 * The app answers a form's fields as the caller may see them: a field whose view restrictions leave the caller out is
 * missing, as it is from their entries. Each field is sorted by what the tools give of it. Passwords, files, drawings,
 * IP addresses and fields that look like email addresses are left out of entries; so are references into Jira and
 * Assets, and the entries of other forms, which can't be checked here. A field whose options come from a form on
 * another page is kept only when the caller may see that page. SQL, service addresses and the names of the people
 * and groups a restriction lets in are never given.
 */
export type FieldKind = 'value' | 'person' | 'page' | 'date' | 'none';

export interface Field {
  name: string;
  type: string;
  kind: FieldKind;
  leftOut?: string;
  labels: Map<string, string>;
  shown: Record<string, unknown>;
}

const MAX_OPTIONS = 50;
const KINDS: Record<string, FieldKind> = {
  user: 'person', usersimple: 'person', multiuser: 'person', multiowner: 'person', voting: 'person', enroll: 'person',
  page: 'page', multipage: 'page', date: 'date', datetime: 'date',
  action_button: 'none', section: 'none', holder: 'none', infopanel: 'none', captcha: 'none',
};
const NOT_READ = 'it holds credentials or files';
const ELSEWHERE = 'it refers to data this server can\'t check you may see';
const LEFT_OUT: Record<string, string> = {
  password: NOT_READ, file: NOT_READ, attachment: NOT_READ, canvas: NOT_READ,
  ip: 'IP addresses are personal data', comment: 'comments aren\'t read yet',
  spaces: ELSEWHERE, jira: ELSEWHERE, multijira: ELSEWHERE, jql: ELSEWHERE, wsjiraselect: ELSEWHERE,
  insight: ELSEWHERE, multiinsight: ELSEWHERE, insightselect: ELSEWHERE, smartconfiquery: ELSEWHERE,
  smartmultirow: ELSEWHERE, rowRef: ELSEWHERE, objectRef: ELSEWHERE, smartclass: ELSEWHERE, dbsmartclass: ELSEWHERE,
};
const EMAIL = /e-?mail/i;

/** Each option's label by its id, as a choice is kept by id. */
const labelsOf = (definition: Record<string, unknown>) => new Map(asArray(definition.valuePairs).map(asRecord)
  .map((pair): [string, string | undefined] => [String(scalar(pair.id) ?? ''), text(pair.value, 200)])
  .filter((pair): pair is [string, string] => pair[0] !== '' && pair[1] !== undefined));

/** Why a field is left out of entries, or nothing when it is shown. */
function leftOutOf(definition: Record<string, unknown>, type: string, hiddenSource: boolean): string | undefined {
  if (LEFT_OUT[type]) return LEFT_OUT[type];
  const named = [definition.name, definition.title, definition.validation].map((value) => String(value ?? ''));
  if (named.some((value) => EMAIL.test(value))) return 'it looks like it holds email addresses';
  return hiddenSource ? 'its options come from a form on a page you may not see' : undefined;
}

function fieldOf(value: unknown, hiddenSource: boolean): Field | undefined {
  const definition = asRecord(value);
  const name = scalar(definition.name)?.toString();
  if (!name) return undefined;
  const type = String(definition.type ?? '');
  const leftOut = leftOutOf(definition, type, hiddenSource);
  const kind = KINDS[type] ?? 'value';
  const labels = leftOut ? new Map<string, string>() : labelsOf(definition);
  const shown = defined({
    name, label: text(definition.title, 200), type, description: text(definition.description, 500),
    required: definition.required === true || undefined, readOnly: definition.readOnly === true || undefined,
    calculated: definition.formula === true || definition.autoField === true || undefined,
    options: [...labels.values()].slice(0, MAX_OPTIONS),
    viewRestricted: String(definition.viewRestrictions ?? '').trim() ? true : undefined,
    leftOutOfEntries: kind === 'none' ? 'it holds no data' : leftOut,
  });
  return { name, type, kind, leftOut: kind === 'none' ? 'it holds no data' : leftOut, labels, shown };
}

/** The page each smart field takes its options from, as its settings give it, when that isn't this page. */
const sourcesOf = (definitions: unknown[], page: Page) => definitions.map((value) => {
  const definition = asRecord(value);
  if (definition.smartField !== true) return undefined;
  const source = String(asRecord(definition.smartFieldConfig).pageId ?? '').trim();
  return source === '' || source === page.id ? undefined : source;
});

/** The form's fields as the app shows them to the caller, each sorted by what the tools give of it. */
export async function readFields(page: Page, formName: string): Promise<Field[]> {
  const answer = asRecord(await callConfiForms({
    method: 'GET', url: '/definition/{pageId}/{formName}', path: { pageId: page.id, formName },
  }, `Form "${formName}" was not found on page ${page.id}.`));
  const definitions = asArray(answer.fields);
  const sources = sourcesOf(definitions, page);
  const visible = await pageTitles(sources.filter((source): source is string => source !== undefined));
  return definitions.flatMap((value, index) => {
    const source = sources[index];
    return fieldOf(value, source !== undefined && !visible.has(source)) ?? [];
  });
}
