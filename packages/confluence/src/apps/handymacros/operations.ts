import { asRecord } from '../../tools/context.js';
import { defined } from '../shape.js';
import { callHandy } from './client.js';
import { readPage, statusMacros, type Page, type PageMacro } from './page.js';
import { changesOf, statusMacroOf, statusName } from './shape.js';

/*
 * The app shows a page's status, its Handy Status macros and their history to those who may view the page, and the
 * tools ask it only after Confluence has shown them the page. A macro is read by the id the page's own macro gives,
 * with that page's id, so the app finds it on that page only. Reading a page status's history can, once, copy history
 * kept in the app's older format, in the page's properties, into its own table, as opening the history in the app does.
 */
const MAX_MACROS = 50;

const pageOf = (page: Page) => ({ pageId: page.id, title: page.title, type: page.type, space: page.space });

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** The page's status, or nothing when it has none. */
async function readPageStatus(page: Page) {
  const answer = asRecord(await callHandy({
    method: 'GET', url: '/page/{contentId}/status', path: { contentId: page.id },
  }, `The status of page ${page.id} was not found.`));
  return defined({ status: statusName(answer.status), unlicensed: answer.licensed === false ? true : undefined });
}

/** One of the page's macros: the value the app keeps for it, or the fixed status it shows, or why it can't be read. */
async function readMacro(page: Page, macro: PageMacro, fixed: Map<number, Promise<unknown>>) {
  try {
    if ('macroId' in macro) {
      const answer = await callHandy({
        method: 'GET', url: '/status-macro/{macroId}', path: { macroId: macro.macroId }, query: { contentId: page.id },
      }, `Handy Status macro ${macro.macroId} was not found on page ${page.id}.`);
      return statusMacroOf(macro.macroId, answer);
    }
    if (!fixed.has(macro.statusId)) {
      fixed.set(macro.statusId, callHandy({
        method: 'GET', url: '/status-macro/settings/statuses/{statusId}', path: { statusId: macro.statusId },
      }, `Status ${macro.statusId} was not found.`));
    }
    return defined({ fixedStatus: statusName(await fixed.get(macro.statusId)) });
  } catch (error) {
    return defined({ macroId: 'macroId' in macro ? macro.macroId : undefined, unreadable: reason(error) });
  }
}

/** A page's status, and the value of each of its Handy Status macros in page order. */
export async function getPageStatuses(pageId: string) {
  const page = await readPage(pageId, true);
  const macros = statusMacros(page.storage);
  const fixed = new Map<number, Promise<unknown>>();
  const [pageStatus, statuses] = await Promise.all([
    readPageStatus(page),
    Promise.all(macros.slice(0, MAX_MACROS).map((macro) => readMacro(page, macro, fixed))),
  ]);
  return defined({
    ...pageOf(page), pageStatus: pageStatus.status, unlicensed: pageStatus.unlicensed,
    statuses: statuses.map((status, index) => ({ macro: index + 1, ...status })),
    statusesNotRead: macros.length > MAX_MACROS ? macros.length - MAX_MACROS : undefined,
  });
}

/** The changes of a page's status, or of one of its Handy Status macros, as the app keeps them. */
export async function getStatusHistory({ pageId, macroId }: { pageId: string; macroId?: number }) {
  const page = await readPage(pageId, macroId !== undefined);
  if (macroId === undefined) {
    const answer = await callHandy({
      method: 'GET', url: '/page/{contentId}/status/history', path: { contentId: page.id },
    }, `The status history of page ${page.id} was not found.`);
    return defined({ ...pageOf(page), of: 'page status', changes: changesOf(answer) });
  }
  if (!statusMacros(page.storage).some((macro) => 'macroId' in macro && macro.macroId === macroId)) {
    const hint = 'List them with handymacros_getPageStatuses.';
    throw new Error(`Page ${page.id} holds no Handy Status macro ${macroId}. ${hint}`);
  }
  const answer = await callHandy({
    method: 'GET', url: '/status-macro/{macroId}/history', path: { macroId }, query: { contentId: page.id },
  }, `Handy Status macro ${macroId} was not found on page ${page.id}.`);
  return defined({ ...pageOf(page), of: `Handy Status macro ${macroId}`, changes: changesOf(answer) });
}
