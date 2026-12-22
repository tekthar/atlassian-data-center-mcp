import { asRecord } from '../../tools/context.js';
import { defined } from '../shape.js';
import { callConfiForms } from './client.js';
import { readFields, type Field } from './fields.js';
import { checkedFilter, checkedSort } from './filter.js';
import { isOwn, ownerOf, type Owner } from './owners.js';
import { formMacros, formSettings, pageOf, readPage, requireForm } from './page.js';
import { entryOf, lookUpEntries } from './values.js';

/*
 * Every read starts with the page, through Confluence as the caller, and a form the page itself defines. The app then
 * applies the form's own rules for the caller: its form admins (those who may edit the page, Confluence
 * administrators and the people and groups the form names) see every entry, and others may read entries only when the
 * form allows exports, and only their own when it shows people only their own; a field whose view restrictions leave
 * the caller out is missing from the fields and the entries. When a form shows people only their own entries, the
 * tools also keep only the caller's own, form admins included, and count the rest (see owners.ts). Filters and sorts
 * are taken only on the fields the tools read. Reading a form whose entries are still in the app's older storage moves
 * them into its current one, as viewing the page does. Otherwise only `GET` routes are called.
 */
const MAX_FORMS = 50;

export interface EntrySearch {
  pageId: string;
  formName: string;
  filter?: string;
  sort?: string;
  limit?: number;
  startAt?: number;
}

const formOf = (formName: string) => ({ formName });

const leftOutOf = (fields: Field[]) => {
  const leftOut = fields.filter((field) => field.leftOut && field.kind !== 'none')
    .map((field) => ({ field: field.name, why: field.leftOut }));
  return leftOut.length ? leftOut : undefined;
};

/** The forms a page defines, with the settings that decide who reads which entries. */
export async function listPageForms(pageId: string) {
  const page = await readPage(pageId);
  const forms = formMacros(page.storage);
  return defined({
    ...pageOf(page), forms: forms.slice(0, MAX_FORMS).map(formSettings),
    formsNotListed: forms.length > MAX_FORMS ? forms.length - MAX_FORMS : undefined,
  });
}

/** A form's fields as the app shows them to the caller, and which of them the entry tools leave out. */
export async function getFormFields({ pageId, formName }: { pageId: string; formName: string }) {
  const page = await readPage(pageId);
  const form = formSettings(requireForm(page, formName));
  const fields = await readFields(page, formName);
  return defined({ ...pageOf(page), form, fields: fields.map((field) => field.shown) });
}

/** The answer's entries: the app turns its XML into JSON, which gives a single entry as an object, not a list. */
function entriesIn(answer: unknown): unknown[] {
  const entry = asRecord(asRecord(answer).list).entry;
  if (Array.isArray(entry)) return entry;
  return entry !== null && typeof entry === 'object' ? [entry] : [];
}

/** The entries up to the limit, only the caller's own when the form says so, and how many others there were. */
async function shapeEntries(answer: unknown, fields: Field[], limit: number, owner?: Owner) {
  const listed = entriesIn(answer).slice(0, limit).map(asRecord);
  const entries = owner ? listed.filter((entry) => isOwn(entry, owner)) : listed;
  const found = await lookUpEntries(entries, fields);
  const shaped = entries.map((entry) => entryOf(entry, fields, found));
  return { entries: shaped, unnamed: found.unnamed, hidden: listed.length - entries.length };
}

const unnamedOf = ({ people, pages }: { people: number; pages: number }) =>
  defined({ peopleNotNamed: people || undefined, pagesHidden: pages || undefined });

/** The page, its form's fields as the app shows them, and the caller when the form shows only their own entries. */
async function openForm(pageId: string, formName: string) {
  const page = await readPage(pageId);
  requireForm(page, formName);
  const fields = await readFields(page, formName);
  return { page, fields, owner: await ownerOf(page, formName) };
}

const readableOf = (fields: Field[]) => new Set(fields.filter((field) => !field.leftOut).map((field) => field.name));

/** A form's entries as the app shows them to the caller, filtered and sorted when asked, a page at a time. */
export async function searchEntries(search: EntrySearch, pageSize: number) {
  const { page, fields, owner } = await openForm(search.pageId, search.formName);
  const readable = readableOf(fields);
  const filter = search.filter === undefined ? undefined : checkedFilter(search.filter, readable);
  const sort = search.sort === undefined ? undefined : checkedSort(search.sort, readable);
  const limit = search.limit ?? pageSize;
  const startAt = search.startAt ?? 0;
  const answer = await callConfiForms({
    method: 'GET',
    url: filter ? '/search/{pageId}/{formName}/{filter}' : '/search/{pageId}/{formName}',
    path: { pageId: page.id, formName: search.formName, filter },
    query: { limit: limit + 1, startAt, sort },
  }, `Form "${search.formName}" was not found on page ${page.id}.`);
  const { entries, unnamed, hidden } = await shapeEntries(answer, fields, limit, owner);
  return defined({
    ...pageOf(page), ...formOf(search.formName), filter, sort, startAt, entries,
    more: entriesIn(answer).length > limit || undefined, entriesHidden: hidden || undefined,
    ...unnamedOf(unnamed), fieldsLeftOut: leftOutOf(fields),
  });
}

/** One entry of a form, by the id its entries give, as the app shows it to the caller. */
export async function getEntry({ pageId, formName, entryId }: { pageId: string; formName: string; entryId: string }) {
  const { page, fields, owner } = await openForm(pageId, formName);
  const answer = await callConfiForms({
    method: 'GET', url: '/get/{pageId}/{formName}/{id}', path: { pageId: page.id, formName, id: entryId },
  }, `Entry ${entryId} was not found in form "${formName}" on page ${page.id}, or you may not see it.`);
  const { entries, unnamed } = await shapeEntries(answer, fields, 1, owner);
  if (!entries.length) throw new Error(`Entry ${entryId} was not found in form "${formName}", or you may not see it.`);
  return defined({
    ...pageOf(page), ...formOf(formName), entry: entries[0], ...unnamedOf(unnamed), fieldsLeftOut: leftOutOf(fields),
  });
}
