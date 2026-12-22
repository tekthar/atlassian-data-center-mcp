import { ContentResourceService } from '../../confluence-client/services/ContentResourceService.js';
import { asRecord } from '../../tools/context.js';
import { structuredMacros, type StructuredMacro } from '../page-macros.js';
import { defined, scalar, text } from '../shape.js';

/*
 * A form is defined by a `confiform` macro on a page or blog post, and its entries are kept for that page. A page is
 * read first through Confluence's content API as the caller, which answers 404 for one they may not see, so the app
 * is never asked about it; this also keeps out the form setting that lets the app answer those who may not view the
 * page. A form is read only by a name the page's own `confiform` macros give, so a name the caller gives can't reach
 * another page's form. Views such as `confiform-table` name forms too, possibly on other pages, and aren't forms.
 */
const CONTAINER_TYPES = new Set(['page', 'blogpost']);
const FORM_MACRO = 'confiform';

export interface Page {
  id: string;
  type: string;
  title?: string;
  space?: string;
  storage: string;
}

/** The page or blog post, as Confluence shows it to the caller, with its storage format. */
export async function readPage(pageId: string): Promise<Page> {
  let content: Record<string, unknown>;
  try {
    content = asRecord(await ContentResourceService.getContentById(pageId, 'body.storage,space'));
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`Page ${pageId} was not found (404), or you may not see it.`);
    throw error;
  }
  const type = String(content.type ?? '');
  if (!CONTAINER_TYPES.has(type)) throw new Error(`Page ${pageId} is not a page or blog post.`);
  const storage = scalar(asRecord(asRecord(content.body).storage).value);
  return {
    id: String(content.id ?? pageId), type, title: scalar(content.title)?.toString(),
    space: scalar(asRecord(content.space).key)?.toString(), storage: typeof storage === 'string' ? storage : '',
  };
}

export const pageOf = (page: Page) => ({ pageId: page.id, title: page.title, type: page.type, space: page.space });

const isOn = (form: StructuredMacro, name: string) => form.params.get(name)?.trim().toLowerCase() === 'true';

const named = (form: StructuredMacro) => form.params.get('formName')?.trim() ?? '';

const holds = (form: StructuredMacro, name: string) => Boolean(form.params.get(name)?.trim());

/** The forms the page's own `confiform` macros define, in page order. */
export const formMacros = (storage: string): StructuredMacro[] =>
  structuredMacros(storage, new Set([FORM_MACRO])).filter((form) => named(form) !== '');

/** A form's name and the settings that decide who reads what, without the people and groups they name. */
export function formSettings(form: StructuredMacro) {
  const capacity = Number(form.params.get('maxCapacity'));
  return defined({
    formName: named(form),
    title: text(form.params.get('registrationFormTitle'), 200),
    ownEntriesOnly: isOn(form, 'showOnlyOwnRecords') || undefined,
    exportAllowed: isOn(form, 'export'),
    extraFormAdmins: holds(form, 'additionalFormAdmins') || holds(form, 'formSuperUsers') || undefined,
    locked: isOn(form, 'locked') || undefined,
    readOnlyAfterSaving: isOn(form, 'readonlyAfterRegistration') || undefined,
    oneEntryPerPerson: isOn(form, 'uniqueByUser') || undefined,
    maxEntries: Number.isInteger(capacity) && capacity > 0 ? capacity : undefined,
    anonymousEntries: isOn(form, 'anonymousInput') || undefined,
  });
}

/** Whether any of the page's `confiform` macros for this form shows people only their own entries. */
export const ownEntriesOnly = (page: Page, formName: string): boolean =>
  formMacros(page.storage).some((form) => named(form) === formName && isOn(form, 'showOnlyOwnRecords'));

/** The page's form by name, refusing a name none of its own `confiform` macros give. */
export function requireForm(page: Page, formName: string): StructuredMacro {
  const forms = formMacros(page.storage);
  const form = forms.find((candidate) => named(candidate) === formName);
  if (form) return form;
  const names = forms.map(named);
  const hint = names.length
    ? `Its forms are: ${names.join(', ')}.`
    : 'It defines no form; views show forms kept elsewhere.';
  throw new Error(`Page ${page.id} defines no form named "${formName}". ${hint}`);
}
