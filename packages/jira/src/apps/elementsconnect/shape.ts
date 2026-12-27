import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * The shapes keep what Elements Connect's own pages show: a field's name, type, state and data source, the query it
 * runs, the templates it renders values with, and how it is edited and searched. A data source's credentials, headers,
 * certificates and OAuth settings never come through the routes the tools call, and a secret written into a URL or a
 * query, such as a password in the URL or an API key in its query string, is masked before it is given.
 */

const MAX_TEXT = 4000;
const PLUGIN = 'com.valiantys.jira.plugins.SQLFeed:';
const FIELD_TYPES: Record<string, string> = {
  'nfeed-standard-customfield-type': 'Live text',
  'com.valiantys.jira.plugins.sqlfeed.customfield.type': 'Live text (legacy)',
  'com.valiantys.jira.plugins.sqlfeed.user.customfield.type': 'Live user',
  'nfeed-unplugged-customfield-type': 'Snapshot text',
  'nfeed-date-customfield-type': 'Snapshot date',
  'nfeed-datetime-customfield-type': 'Snapshot date and time',
};
const SECRET_NAME = '(?:pass(?:word|wd)?|pwd|secret|token|api[-_]?key|apikey|access[-_]?key|client[-_]?secret|auth(?:orization)?|signature|sig|key)';
const SECRET_PARAM = new RegExp(`([?&;]\\s*${SECRET_NAME}\\s*=\\s*)[^&;\\s'"]+`, 'gi');
const USER_INFO = /(\b[a-z][a-z0-9+.-]*:\/\/)[^/\s@]+@/gi;

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

export function text(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : value;
}

/** Text with any password in a URL, and any secret-looking query parameter, masked. */
export function masked(value: unknown): string | undefined {
  return text(typeof value === 'string' ? value.replace(USER_INFO, '$1***@').replace(SECRET_PARAM, '$1***') : value);
}

/** A rendered value as plain text: templates may give HTML. */
export const plain = (value: unknown) =>
  text(typeof value === 'string' && /<[a-z][^>]*>/i.test(value) ? htmlToPlainText(value) : value);

/** The first of `keys` the bean has, for flags Jackson may name with or without their `is`. */
const pick = (bean: Record<string, unknown>, ...keys: string[]) => keys.map((key) => bean[key]).find((entry) => entry !== undefined);
const flag = (bean: Record<string, unknown>, name: string) =>
  (pick(bean, `is${name[0].toUpperCase()}${name.slice(1)}`, name) === true ? true : undefined);
const nonEmpty = <T>(items: T[]) => (items.length ? items : undefined);

/** The Elements Connect type of a Jira field, from its schema, or undefined when it isn't a connected field. */
export function connectedType(field: Record<string, unknown>): string | undefined {
  const custom = asRecord(field.schema).custom;
  if (typeof custom !== 'string' || !custom.startsWith(PLUGIN)) return undefined;
  const key = custom.slice(PLUGIN.length);
  return FIELD_TYPES[key] ?? key;
}

export const shapeJiraField = (field: Record<string, unknown>) =>
  defined({ id: text(field.id), name: text(field.name), type: connectedType(field), searchable: field.searchable === true ? true : undefined });

export function shapeDataSource(value: unknown) {
  const source = asRecord(value);
  if (!Object.keys(source).length) return undefined;
  return defined({
    id: text(source.datasourceDefinitionId), name: text(source.name), category: text(source.category),
    responseType: text(source.responseContentType), url: masked(source.rootUrl), path: masked(source.rootPath),
    subdomain: text(source.subdomain), enabled: typeof source.enabled === 'boolean' ? source.enabled : undefined,
  });
}

const dependency = (value: unknown) => {
  const entry = asRecord(value);
  return defined({ id: text(entry.id), name: text(entry.name), error: text(entry.error) });
};

/** A field as Elements Connect's field list gives it: its type, state, data source and the fields it depends on. */
export function shapeFieldSummary(value: unknown) {
  const field = asRecord(value);
  return defined({
    id: text(field.customfieldId), name: text(field.name), description: text(field.description),
    type: text(field.fieldType), state: text(field.fieldState), jiraFieldMissing: flag(field, 'customFieldMissing'),
    dataSource: shapeDataSource(field.datasource) ?? (text(field.datasourceDefinitionId) ? { id: text(field.datasourceDefinitionId) } : undefined),
    dependsOn: nonEmpty(asArray(field.dependencies).map(dependency)),
    cacheDuration: text(field.cacheDuration),
  });
}

export function shapeRequest(value: unknown) {
  const request = asRecord(value);
  const columns = asArray(request.jsonColumns).map((column) => defined({ name: text(asRecord(column).name), path: text(asRecord(column).path) }));
  const shaped = defined({
    query: masked(request.query), keyColumn: text(request.keyIndex), jsonRootPath: text(request.jsonRootPath),
    jsonColumns: nonEmpty(columns), xPath: text(request.xPath), xmlColumns: text(request.xmlColumns),
    dateFormat: text(request.dateFormat) ?? text(request.datePattern),
  });
  return Object.keys(shaped).length ? shaped : undefined;
}

export function shapeTemplate(value: unknown) {
  const template = asRecord(value);
  const columns = asArray(template.tableDisplayTemplate).map((column) => defined({ name: text(asRecord(column).name), template: text(asRecord(column).template) }));
  const shaped = defined({
    mode: text(template.displayTemplateMode), template: text(template.displayTemplate),
    templates: nonEmpty(asArray(template.displayTemplateList).map(text).filter(Boolean)),
    header: text(template.displayTemplateHeader), footer: text(template.displayTemplateFooter),
    tableColumns: nonEmpty(columns), whenNotFound: text(template.displayValueNotFound),
  });
  return Object.keys(shaped).length ? shaped : undefined;
}

export { flag, pick, nonEmpty };
