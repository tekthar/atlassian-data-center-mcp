import { structuredMacros } from '../page-macros.js';

/*
 * A page shows a spreadsheet with a `spreadsheets` macro. The macro names the file the app keeps it in, `documentId`,
 * and the page or template that file is attached to, `containerId` and `containerType`, which is another page when
 * the macro was copied there. Older macros name the file as `storageId` and keep it on their own page. The tools read
 * only the files a page's own macros name, so a value written into a page can't lead them to other attachments.
 */
export const SPREADSHEET_MACRO = 'spreadsheets';

const TEMPLATE_CONTAINERS = new Set(['template', 'globalTemplate', 'blueprint', 'globalBlueprint']);
const PAGE_ID = /^\d{1,19}$/;
const MAX_DOCUMENT_LENGTH = 255;

export interface PageSpreadsheet {
  /** Its place among the page's spreadsheets, from 1. */
  spreadsheet: number;
  /** The attachment the app keeps it in. */
  document?: string;
  /** The page or blog post that attachment is on. */
  containerId?: string;
  /** Why the tools can't read it, when they can't. */
  unreadable?: string;
  /** The sheets the macro shows, by id, when it shows only some. */
  shownSheetIds?: string[];
  /** Whether the page shows it as a table, or as an icon that opens it. */
  display: 'table' | 'icon';
}

/** A document id the app looks up among a page's attachments: a name or id, without slashes or control characters. */
const isPlainDocument = (document: string) => document.length > 0 && document.length <= MAX_DOCUMENT_LENGTH
  && [...document].every((char) => char >= ' ' && !'\u007f/\\'.includes(char));

function shownSheets(params: Map<string, string>): string[] | undefined {
  if ((params.get('tableDisplayMode') ?? '').toUpperCase() !== 'SELECTED-SHEETS') return undefined;
  try {
    const ids: unknown = JSON.parse(params.get('visibleSheetsIds') ?? '[]');
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : undefined;
  } catch {
    return undefined;
  }
}

/** Where the macro's file is kept, and why the tools can't read it when they can't. */
function placeOf(params: Map<string, string>, pageId: string) {
  const named = params.has('documentId');
  const document = (named ? params.get('documentId') : params.get('storageId'))?.trim() ?? '';
  const containerId = named ? params.get('containerId')?.trim() ?? '' : pageId;
  if (named && TEMPLATE_CONTAINERS.has(params.get('containerType') ?? '')) {
    return { document, unreadable: 'It is kept in a page template, which these tools don\'t read.' };
  }
  if (!isPlainDocument(document)) return { unreadable: 'Its macro names no file the app keeps it in.' };
  if (!PAGE_ID.test(containerId)) return { document, unreadable: 'Its macro names no page it is kept on.' };
  return { document, containerId };
}

/** The spreadsheets a page shows, read from the `spreadsheets` macros in its storage format, in page order. */
export function findPageSpreadsheets(storage: string, pageId: string): PageSpreadsheet[] {
  return structuredMacros(storage, new Set([SPREADSHEET_MACRO])).map(({ params }, index) => ({
    spreadsheet: index + 1,
    ...placeOf(params, pageId),
    shownSheetIds: shownSheets(params),
    display: (params.get('displayMode') ?? '').toUpperCase() === 'ICON' ? 'icon' : 'table',
  }));
}
