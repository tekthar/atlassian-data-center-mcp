import { findIssueConstant, getIssueConstants, requireIssueConstant, type ConstantKind, type IssueConstant } from '../tools/issue-constant-operations.js';
import { textOf } from './html.js';
import { optionValue, type AdminPages } from './pages.js';

/*
 * Adding, changing and deleting statuses, resolutions and priorities on Jira's admin pages. Each change is read back
 * before the tool answers: statuses from the admin page, since Jira's REST API leaves out those no workflow uses yet.
 */

export interface ConstantValues {
  name?: string;
  description?: string;
  /** Statuses: To Do, In Progress or Done. */
  category?: string;
  /** Priorities: the icon's address. */
  iconUrl?: string;
  /** Priorities: the colour, e.g. #ff7452. Jira 11's form asks for it outside its HTML, so it is sent by name. */
  color?: string;
}

const DEFAULT_PRIORITY_ICON = '/images/icons/priorities/medium.svg';
const DEFAULT_PRIORITY_COLOR = '#999999';

/** Each kind's pages, and the form fields its values go in. */
const PAGES: Record<ConstantKind, { add: [string, RegExp]; edit: string; remove: string }> = {
  status: { add: ['AddStatus!default.jspa', /AddStatus\.jspa/i], edit: 'EditStatus', remove: 'DeleteStatus' },
  resolution: { add: ['ViewResolutions.jspa', /AddResolution\.jspa/i], edit: 'EditResolution', remove: 'DeleteResolution' },
  priority: { add: ['AddNewPriority.jspa', /AddPriority\.jspa/i], edit: 'EditPriority', remove: 'DeletePriority' },
};

function formValues(kind: ConstantKind, values: ConstantValues): Record<string, string> {
  const fields: Record<string, string> = {};
  if (values.name !== undefined) fields.name = values.name;
  if (values.description !== undefined) fields.description = values.description;
  if (kind === 'priority' && values.iconUrl !== undefined) fields.iconurl = values.iconUrl;
  if (kind === 'priority' && values.color !== undefined) fields.statusColor = values.color;
  return fields;
}

function refuseOther(kind: ConstantKind, values: ConstantValues): void {
  if (values.category !== undefined && kind !== 'status') throw new Error(`Only a status has a category; a ${kind} doesn't.`);
  if ((values.iconUrl !== undefined || values.color !== undefined) && kind !== 'priority') throw new Error(`Only a priority has an icon and a colour; a ${kind} doesn't.`);
}

const match = (row: string, pattern: RegExp) => textOf(pattern.exec(row)?.[1] ?? '') || undefined;

/** Every status as the admin page lists it, with its category. */
export function statusesIn(html: string): IssueConstant[] {
  return [...html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)].map((row) => row[0]).filter((row) => /\bid="edit_\d+"/.test(row)).map((row) => ({
    id: String(/\bid="edit_(\d+)"/.exec(row)?.[1]),
    name: match(row, /<b>([\s\S]*?)<\/b>/) ?? '',
    description: match(row, /<p class="description">([\s\S]*?)<\/p>/),
    category: match(row, /tabindex="0">([^<]*)<\/span>/),
  }));
}

export class IssueConstantsAdmin {
  constructor(private readonly pages: AdminPages) {}

  private async all(kind: ConstantKind): Promise<IssueConstant[]> {
    return kind === 'status' ? statusesIn(await this.pages.read('ViewStatuses.jspa')) : getIssueConstants(kind);
  }

  private async require(kind: ConstantKind, idOrName: string): Promise<IssueConstant> {
    return requireIssueConstant(kind, idOrName, await this.all(kind));
  }

  async create(kind: ConstantKind, values: ConstantValues & { name: string }): Promise<IssueConstant> {
    refuseOther(kind, values);
    if (await findIssueConstant(kind, values.name, await this.all(kind))) throw new Error(`Jira already has a ${kind} "${values.name}".`);
    const [page, action] = PAGES[kind].add;
    const form = await this.pages.form(page, action, `new ${kind}`);
    const fields = formValues(kind, { description: '', ...values });
    if (kind === 'priority') Object.assign(fields, { iconurl: values.iconUrl ?? DEFAULT_PRIORITY_ICON, statusColor: values.color ?? DEFAULT_PRIORITY_COLOR });
    if (kind === 'status') fields.statusCategory = optionValue(form, 'statusCategory', values.category ?? 'To Do', 'status category');
    await this.pages.submit(form, fields, `add the ${kind}`);
    const created = await findIssueConstant(kind, values.name, await this.all(kind));
    if (!created) throw new Error(`Jira answered as if it added the ${kind} "${values.name}", but it isn't listed.`);
    return created;
  }

  async update(kind: ConstantKind, idOrName: string, values: ConstantValues): Promise<IssueConstant> {
    refuseOther(kind, values);
    const current = await this.require(kind, idOrName);
    const name = PAGES[kind].edit;
    const form = await this.pages.form(`${name}!default.jspa?id=${current.id}`, new RegExp(`${name}\\.jspa`, 'i'), `${kind} edit`);
    const fields = formValues(kind, values);
    if (kind === 'priority') fields.statusColor = values.color ?? current.color ?? DEFAULT_PRIORITY_COLOR;
    if (kind === 'status' && values.category !== undefined) fields.statusCategory = optionValue(form, 'statusCategory', values.category, 'status category');
    await this.pages.submit(form, fields, `change the ${kind}`);
    return this.require(kind, current.id);
  }

  /** Deletes one. A resolution's issues move to another resolution, which Jira asks for. */
  async remove(kind: ConstantKind, idOrName: string, replaceWith?: string): Promise<{ deleted: IssueConstant; issuesMovedTo?: IssueConstant }> {
    const current = await this.require(kind, idOrName);
    const name = PAGES[kind].remove;
    const form = await this.pages.form(`${name}!default.jspa?id=${current.id}`, new RegExp(`${name}\\.jspa`, 'i'), `${kind} delete`);
    const fields: Record<string, string> = {};
    let moved: IssueConstant | undefined;
    if (form.fields.some((field) => field.name === 'newId')) {
      if (!replaceWith) throw new Error(`Deleting a ${kind} moves its issues to another one: give replaceWith.`);
      moved = await this.require(kind, replaceWith);
      if (moved.id === current.id) throw new Error(`replaceWith must be another ${kind}.`);
      fields.newId = optionValue(form, 'newId', moved.id, kind);
    }
    await this.pages.submit(form, fields, `delete the ${kind}`);
    if (await findIssueConstant(kind, current.id, await this.all(kind))) throw new Error(`Jira answered as if it deleted the ${kind} "${current.name}", but it is still listed.`);
    return { deleted: current, issuesMovedTo: moved };
  }
}
