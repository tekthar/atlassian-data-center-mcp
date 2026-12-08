import type { HtmlForm } from './html.js';
import { descriptionIn, marked, tableRows, type AdminPages, type TableRow } from './pages.js';

/*
 * Screens, screen schemes, issue type screen schemes, field configurations and their schemes all have the same four
 * forms on Jira's admin pages: add, copy, edit (name and description) and delete. This drives them for any of those.
 */

export type NamedVerb = 'copy' | 'edit' | 'remove';

export interface NamedKind {
  /** What it is called in messages, e.g. "screen scheme". */
  what: string;
  /** The page with the add form, and the form's action. */
  add: [string, RegExp];
  /** The page with the copy, edit or delete form of one, and the form's action. */
  page: (verb: NamedVerb, id: number) => [string, RegExp];
  /** The form fields for the name and the description. */
  fields: { name: string; description: string };
  /** Every one there is, as Jira lists them. */
  list: () => Promise<NamedItem[]>;
}

export interface NamedItem {
  id: number;
  name: string;
  description?: string;
  /** What uses it, as its list page shows: schemes or projects. */
  usedBy?: string[];
}

export interface NamedValues {
  name?: string;
  description?: string;
}

/** Extra form values worked out from the form itself, such as an option of one of its selects. */
export type FormExtras = (form: HtmlForm) => Record<string, string>;

export class NamedAdmin {
  constructor(private readonly pages: AdminPages, readonly kind: NamedKind) {}

  async find(idOrName: string | number): Promise<NamedItem | undefined> {
    const all = await this.kind.list();
    return all.find((item) => String(item.id) === String(idOrName)) ?? all.find((item) => item.name.toLowerCase() === String(idOrName).toLowerCase());
  }

  async require(idOrName: string | number): Promise<NamedItem> {
    const found = await this.find(idOrName);
    if (!found) throw new Error(`Jira has no ${this.kind.what} "${idOrName}". Its ${this.kind.what}s: ${(await this.kind.list()).map((item) => `${item.name} (${item.id})`).join(', ') || 'none'}.`);
    return found;
  }

  private async refuseTaken(name: string): Promise<void> {
    const taken = (await this.kind.list()).find((item) => item.name.toLowerCase() === name.toLowerCase());
    if (taken) throw new Error(`Jira already has a ${this.kind.what} named "${taken.name}" (${taken.id}). Nothing was changed.`);
  }

  private async created(name: string): Promise<NamedItem> {
    const found = (await this.kind.list()).find((item) => item.name === name);
    if (!found) throw new Error(`Jira answered as if it saved the ${this.kind.what} "${name}", but it isn't listed.`);
    return found;
  }

  async create(values: NamedValues & { name: string }, extras?: FormExtras): Promise<NamedItem> {
    await this.refuseTaken(values.name);
    const form = await this.pages.form(this.kind.add[0], this.kind.add[1], `new ${this.kind.what}`);
    await this.pages.submit(form, { ...this.fieldsOf({ description: '', ...values }), ...extras?.(form) }, `add the ${this.kind.what}`);
    return this.created(values.name);
  }

  async copy(idOrName: string | number, values: NamedValues & { name: string }): Promise<NamedItem & { copiedFrom: NamedItem }> {
    const source = await this.require(idOrName);
    await this.refuseTaken(values.name);
    const [path, action] = this.kind.page('copy', source.id);
    await this.pages.fill(path, action, this.fieldsOf(values), `copy the ${this.kind.what}`);
    return { ...(await this.created(values.name)), copiedFrom: source };
  }

  async update(idOrName: string | number, values: NamedValues): Promise<NamedItem> {
    const current = await this.require(idOrName);
    if (values.name !== undefined && values.name.toLowerCase() !== current.name.toLowerCase()) await this.refuseTaken(values.name);
    const [path, action] = this.kind.page('edit', current.id);
    await this.pages.fill(path, action, this.fieldsOf(values), `change the ${this.kind.what}`);
    return this.require(current.id);
  }

  /**
   * Deletes one that nothing uses. Refused here, before anything is sent, while its list shows what uses it: Jira 11
   * answers a screen's delete with "used in Screen Schemes" and deletes the screen anyway.
   */
  async remove(idOrName: string | number): Promise<{ deleted: NamedItem }> {
    const current = await this.require(idOrName);
    if (current.usedBy?.length) {
      throw new Error(`The ${this.kind.what} "${current.name}" is in use by: ${current.usedBy.join(', ')}. Take it off those first. Nothing was changed.`);
    }
    const [path, action] = this.kind.page('remove', current.id);
    await this.pages.fill(path, action, {}, `delete the ${this.kind.what} "${current.name}"`);
    if (await this.find(current.id)) throw new Error(`Jira answered as if it deleted the ${this.kind.what} "${current.name}", but it is still listed.`);
    return { deleted: current };
  }

  private fieldsOf(values: NamedValues): Record<string, string> {
    const fields: Record<string, string> = {};
    if (values.name !== undefined) fields[this.kind.fields.name] = values.name;
    if (values.description !== undefined) fields[this.kind.fields.description] = values.description;
    return fields;
  }
}

/** The rows of a list page's table, each with its name from the element marked with the attribute given. */
export async function listRows(pages: AdminPages, path: string, tableId: string): Promise<TableRow[]> {
  return tableRows(await pages.read(path), tableId);
}

/** A list row's name and description, as the scheme list pages mark them. */
export function nameAndDescription(row: TableRow): { name: string; description?: string } {
  const cell = row.html[0] ?? '';
  const name = marked(cell, 'data-scheme-field', 'name') ?? marked(cell, 'class', 'field-screen-scheme-name') ?? row.cells[0] ?? '';
  return { name, description: marked(cell, 'data-scheme-field', 'description') ?? descriptionIn(cell) };
}
