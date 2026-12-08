import { listScreens } from '../tools/screen-operations.js';
import { textOf } from './html.js';
import { listRows, NamedAdmin, nameAndDescription, type NamedItem, type NamedKind } from './named-pages.js';
import { idIn, optionValue, tableRows, type AdminPages, type TableRow } from './pages.js';

/*
 * Screens and screen schemes on Jira's admin pages. A screen's tabs and fields change through the REST API with the
 * token (tools/screen-operations.ts); adding, copying, renaming and deleting a screen take the admin pages. A screen
 * scheme picks a screen for each issue operation: the default, and optionally create, edit and view.
 */

export const OPERATIONS = { default: -1, create: 0, edit: 1, view: 2 } as const;
export type Operation = keyof typeof OPERATIONS;

type Target = string | number;
type ScreenRef = { id: number; name: string } | null;
export type ScreenChoice = Partial<Record<Operation, Target | null>>;

export interface ItemStep {
  do: 'add' | 'change' | 'remove';
  operation: Operation;
  screen?: Target;
}

/** The names of the links in a list cell, such as the schemes or projects that use an item. */
export const linkNames = (row: TableRow, cell: number): string[] =>
  [...(row.html[cell] ?? '').matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)].map((match) => textOf(match[1])).filter(Boolean);

async function allScreens(): Promise<NamedItem[]> {
  const items: NamedItem[] = [];
  for (let startAt = 0; ;) {
    const page = await listScreens({ startAt, maxResults: 100 });
    items.push(...page.screens.map((screen) => ({
      id: Number(screen.id),
      name: String(screen.name),
      description: screen.description,
      usedBy: [...screen.screenSchemes.map((scheme) => `screen scheme ${String(scheme.name)}`), ...screen.workflows.map((workflow) => `workflow ${String(workflow)}`)],
    })));
    startAt += page.screens.length;
    if (page.screens.length === 0 || startAt >= Number(page.total)) return items;
  }
}

const SCREEN: NamedKind = {
  what: 'screen',
  add: ['AddNewFieldScreen.jspa', /AddFieldScreen\.jspa/],
  page: (verb, id) => ({
    copy: [`ViewCopyFieldScreen.jspa?id=${id}`, /CopyFieldScreen\.jspa/],
    edit: [`EditFieldScreen!default.jspa?id=${id}`, /EditFieldScreen\.jspa/],
    remove: [`ViewDeleteFieldScreen.jspa?id=${id}`, /DeleteFieldScreen\.jspa/],
  } as const)[verb] as [string, RegExp],
  fields: { name: 'fieldScreenName', description: 'fieldScreenDescription' },
  list: allScreens,
};

function screenSchemeKind(pages: AdminPages): NamedKind {
  return {
    what: 'screen scheme',
    add: ['AddNewFieldScreenScheme.jspa', /AddFieldScreenScheme\.jspa/],
    page: (verb, id) => ({
      copy: [`ViewCopyFieldScreenScheme.jspa?id=${id}`, /CopyFieldScreenScheme\.jspa/],
      edit: [`EditFieldScreenScheme!default.jspa?id=${id}`, /EditFieldScreenScheme\.jspa/],
      remove: [`ViewDeleteFieldScreenScheme.jspa?id=${id}`, /DeleteFieldScreenScheme\.jspa/],
    } as const)[verb] as [string, RegExp],
    fields: { name: 'fieldScreenSchemeName', description: 'fieldScreenSchemeDescription' },
    list: async () => (await listRows(pages, 'ViewFieldScreenSchemes.jspa', 'field-screen-schemes-table')).map((row) => ({
      id: Number(/data-field-screen-scheme-id="(\d+)"/.exec(row.tag)?.[1]),
      ...nameAndDescription(row),
      usedBy: linkNames(row, 1),
    })),
  };
}

const sameScreen = (current: ScreenRef, wanted: Target) =>
  current !== null && (String(current.id) === String(wanted) || current.name.toLowerCase() === String(wanted).toLowerCase());

/** The steps from the screens a scheme picks now to those wanted. */
export function planItems(current: Record<Operation, ScreenRef>, wanted: ScreenChoice): ItemStep[] {
  const steps: ItemStep[] = [];
  for (const operation of Object.keys(OPERATIONS) as Operation[]) {
    const screen = wanted[operation];
    if (screen === undefined) continue;
    if (screen === null) {
      if (operation === 'default') throw new Error('A screen scheme always has a default screen; give another one instead of null.');
      if (current[operation]) steps.push({ do: 'remove', operation });
    } else if (!current[operation]) {
      steps.push({ do: 'add', operation, screen });
    } else if (!sameScreen(current[operation], screen)) {
      steps.push({ do: 'change', operation, screen });
    }
  }
  return steps;
}

export class ScreenAdmin {
  readonly screens: NamedAdmin;
  readonly schemes: NamedAdmin;

  constructor(private readonly pages: AdminPages) {
    this.screens = new NamedAdmin(pages, SCREEN);
    this.schemes = new NamedAdmin(pages, screenSchemeKind(pages));
  }

  /** The screen a scheme picks for each operation; null where it falls back to the default. */
  async items(schemeId: number): Promise<Record<Operation, ScreenRef>> {
    const rows = tableRows(await this.pages.read(`ConfigureFieldScreenScheme.jspa?id=${schemeId}`), 'screens-table');
    const items: Record<Operation, ScreenRef> = { default: null, create: null, edit: null, view: null };
    for (const row of rows) {
      const operationId = Number(/screen-issue-operation"[^>]*data-id="(-?\d+)"/.exec(row.html[0] ?? '')?.[1]);
      const operation = (Object.keys(OPERATIONS) as Operation[]).find((name) => OPERATIONS[name] === operationId);
      const id = idIn(row.links[1] ?? [], /ConfigureFieldScreen\.jspa/);
      if (operation && id !== undefined) items[operation] = { id, name: row.cells[1] };
    }
    return items;
  }

  async getScheme(idOrName: Target) {
    const scheme = await this.schemes.require(idOrName);
    return { ...scheme, screens: await this.items(scheme.id) };
  }

  async createScheme(values: { name: string; description?: string; defaultScreen: Target }, more: ScreenChoice = {}) {
    const scheme = await this.schemes.create(values, (form) => ({ fieldScreenId: optionValue(form, 'fieldScreenId', values.defaultScreen, 'screen') }));
    const others: ScreenChoice = { create: more.create, edit: more.edit, view: more.view };
    return Object.values(others).some((screen) => screen !== undefined) ? this.setItems(scheme.id, others) : this.getScheme(scheme.id);
  }

  /** Picks the screens given for each operation; null takes an operation back to the default screen. */
  async setItems(idOrName: Target, wanted: ScreenChoice, dryRun = false) {
    const scheme = await this.schemes.require(idOrName);
    const steps = planItems(await this.items(scheme.id), wanted);
    if (!dryRun) for (const step of steps) await this.runStep(scheme.id, step);
    return { ...(dryRun ? { dryRun } : { done: true }), changes: steps.length, steps, ...scheme, screens: await this.items(scheme.id) };
  }

  private async runStep(schemeId: number, step: ItemStep): Promise<void> {
    const operationId = OPERATIONS[step.operation];
    if (step.do === 'remove') {
      await this.pages.follow('DeleteFieldScreenSchemeItem.jspa', { id: schemeId, issueOperationId: operationId }, `take the ${step.operation} screen off the scheme`);
      return;
    }
    const where = step.do === 'add'
      ? `AddFieldScreenSchemeItem!input.jspa?id=${schemeId}`
      : `EditFieldScreenSchemeItem!default.jspa?id=${schemeId}${step.operation === 'default' ? '' : `&issueOperationId=${operationId}`}`;
    const action = step.do === 'add' ? /AddFieldScreenSchemeItem\.jspa/ : /EditFieldScreenSchemeItem\.jspa/;
    const form = await this.pages.form(where, action, `${step.operation} screen`);
    const values: Record<string, string> = { fieldScreenId: optionValue(form, 'fieldScreenId', step.screen ?? '', 'screen') };
    if (step.do === 'add') values.issueOperationId = String(operationId);
    await this.pages.submit(form, values, `pick the ${step.operation} screen`);
  }
}
