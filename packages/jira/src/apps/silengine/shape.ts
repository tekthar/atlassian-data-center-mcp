import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * The SIL Manager names each file and directory by its path on the Jira server, and gives a file's text as it is
 * stored, as ScriptRunner's script editor does. A documentation article is a list of sections: paragraphs, which some
 * routines' articles write as HTML and are turned into text, code kept as written, lists, warnings and links.
 */
const text = (value: unknown): string | undefined =>
  (typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined);

const strings = (value: unknown) => asArray(value).map(text).filter((item): item is string => item !== undefined);

const plainText = (value: unknown) => {
  const typed = text(value);
  return typed && /<[a-z/!]/i.test(typed) ? text(htmlToPlainText(typed)) : typed;
};

export const treeOf = (value: unknown) => {
  const tree = asRecord(value);
  const label = text(tree.i18nName);
  return { tree: text(tree.name), label: label && !label.startsWith('kr.tree.') ? label : undefined };
};

export function entryOf(value: unknown) {
  const node = asRecord(value);
  return { path: text(node.key), name: text(node.name), type: node.type === 'directory' ? 'directory' : 'file' };
}

type Entry = ReturnType<typeof entryOf>;

/** Directories first, then files, each by name. */
export const byKindAndName = (a: Entry, b: Entry) => (a.type === b.type
  ? String(a.name ?? a.path).localeCompare(String(b.name ?? b.path))
  : a.type === 'directory' ? -1 : 1);

export function scriptFileOf(tree: string, path: string, value: unknown) {
  const content = asRecord(value);
  const source = typeof content.text === 'string' ? content.text : '';
  const stamp = typeof content.timeStamp === 'number' && content.timeStamp > 0 ? content.timeStamp : undefined;
  return {
    tree,
    path,
    lastModified: stamp === undefined ? undefined : new Date(stamp).toISOString(),
    lineCount: source.length === 0 ? 0 : source.replace(/\n$/, '').split('\n').length,
    text: source,
  };
}

export const articleRefOf = (value: unknown) => {
  const article = asRecord(value);
  return { id: text(article.id), title: text(article.title) };
};

function sectionOf(value: unknown) {
  const section = asRecord(value);
  const kind = typeof section.type === 'string' ? section.type.toLowerCase() : undefined;
  const items = asArray(section.items).map(plainText).filter((item): item is string => item !== undefined);
  return {
    title: text(section.title),
    kind,
    text: kind === 'code' ? text(section.body) : plainText(section.body),
    items: items.length > 0 ? items : undefined,
  };
}

export function articleOf(value: unknown) {
  const article = asRecord(value);
  const related = strings(article.relatedIds);
  const references = asArray(article.references).map(articleRefOf).filter((ref) => ref.id !== undefined);
  return {
    id: text(article.id),
    title: text(article.title),
    availableSince: text(article.availability),
    documentation: text(article.url),
    keywords: strings(article.keywords),
    sections: asArray(article.sections).map(sectionOf).filter((section) => section.text || section.items),
    related: related.length > 0 ? related : undefined,
    references: references.length > 0 ? references : undefined,
  };
}

/** Where a script uses a field: a file with its line, or a script kept in an integration point such as a listener. */
export function usageOf(value: unknown) {
  const location = asRecord(value);
  const script = asRecord(location.script);
  const line = typeof location.line === 'number' && location.line > 0 ? location.line : undefined;
  return {
    script: text(script.realPath),
    line,
    systemFile: script.systemFile === true ? true : undefined,
    integrationPoint: text(location.integrationPointId),
  };
}
