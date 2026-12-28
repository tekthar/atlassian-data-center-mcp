import { structuredMacros } from '../page-macros.js';

/*
 * A page shows a table with an `excel-like-tables` macro, or a read-only copy of one with
 * `excel-like-tables-read-only`. Each names its table with its `name` parameter, and the app keeps the table in the
 * file `<name>.json` attached to the same page. The tools read only that file on that page, never the `attachmentId` a
 * macro may also name, so a value written into a page can't lead them to another page's attachments.
 */
export const TABLE_MACRO = 'excel-like-tables';
export const READ_ONLY_MACRO = 'excel-like-tables-read-only';
export const TABLE_MACROS: readonly string[] = [TABLE_MACRO, READ_ONLY_MACRO];

/** The app names a table `table-` and a UUID; a name kept to these characters is read, and no other. */
const TABLE_NAME = /^[A-Za-z0-9_-]{1,200}$/;

export interface PageTable {
  /** Its place among the page's tables, from 1. */
  table: number;
  /** The name the macro gives it, which names its file. */
  name?: string;
  readOnly?: true;
  /** Why the tools can't read it, when they can't. */
  unreadable?: string;
}

const UNREADABLE_NAME = 'Its macro names its table in a form these tools don\'t read.';

function nameOf(params: Map<string, string>): Pick<PageTable, 'name' | 'unreadable'> {
  const name = params.get('name')?.trim() ?? '';
  if (!name) return { unreadable: 'Its macro names no table.' };
  return TABLE_NAME.test(name) ? { name } : { unreadable: UNREADABLE_NAME };
}

/** The tables a page shows, read from the app's macros in its storage format, in page order. */
export const findPageTables = (storage: string): PageTable[] =>
  structuredMacros(storage, new Set(TABLE_MACROS)).map(({ name: macro, params }, index) => ({
    table: index + 1,
    ...nameOf(params),
    ...(macro === READ_ONLY_MACRO ? { readOnly: true as const } : {}),
  }));

/** The file the app keeps a table in, on the page that shows it. */
export const fileNameOf = (name: string) => `${name}.json`;
