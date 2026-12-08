import { adminRequest, jiraReason, type AdminMethod } from './admin-requests.js';
import { asArray, asRecord } from './context.js';
import { isRefusal, statusOf, textOrUndefined } from './workflow-operations.js';

/*
 * Screens through Jira's REST API (/rest/api/2/screens), with the token: list them, read their tabs and fields, and
 * add, move and remove fields and tabs. Listing screens is for Jira administrators. A screen itself is created, copied
 * and deleted on Jira's admin pages (the elevated tools).
 */

const WHO = 'Screens need a Jira administrator.';
const PAGE = 100;

export interface ScreenTab {
  id: number;
  name: string;
  fields: { id: string; name: string }[];
}

function explain(doing: string, error: unknown): unknown {
  const status = statusOf(error);
  if (isRefusal(error)) return new Error(`Jira refused to ${doing} (${status}). ${WHO}`);
  if (status === 404) return new Error(`Jira didn't find that while trying to ${doing} (404). jira_getScreens lists screens; jira_getScreen a screen's tabs.`);
  if (status === 400) return new Error(`Jira didn't ${doing}: ${jiraReason(error) ?? 'it gave no reason'}.`);
  return error;
}

const call = <T = unknown>(method: AdminMethod, url: string, doing: string, body?: unknown, query?: Record<string, unknown>) =>
  adminRequest<T>({ method, url: `/api/2/screens${url}`, body, query, mediaType: body === undefined ? undefined : 'application/json' }, (error) => explain(doing, error));

const named = (items: unknown) => asArray(items).map(asRecord).map((item) => ({ id: item.id, name: item.name }));

export async function listScreens(options: { search?: string; startAt?: number; maxResults?: number } = {}) {
  const page = asRecord(await call('GET', '', 'list the screens', undefined, {
    startAt: options.startAt ?? 0, maxResults: options.maxResults ?? PAGE, search: options.search || undefined, expand: 'fieldScreenSchemes,fieldScreenWorkflows,deletable',
  }));
  const screens = asArray(page.screens).map(asRecord).map((screen) => ({
    id: screen.id,
    name: screen.name,
    description: textOrUndefined(screen.description),
    screenSchemes: named(screen.fieldScreenSchemes),
    workflows: asArray(screen.fieldScreenWorkflows).map(asRecord).map((item) => item.workflowName ?? item.name),
    deletable: screen.deletable,
  }));
  return { total: page.total, startAt: page.startAt, screens };
}

export async function screenTabs(screenId: number): Promise<ScreenTab[]> {
  const tabs = asArray(await call('GET', `/${screenId}/tabs`, `read the tabs of screen ${screenId}`)).map(asRecord);
  return Promise.all(tabs.map(async (tab) => ({
    id: Number(tab.id),
    name: String(tab.name),
    fields: asArray(await call('GET', `/${screenId}/tabs/${String(tab.id)}/fields`, `read the fields of screen ${screenId}`)).map(asRecord)
      .map((field) => ({ id: String(field.id), name: String(field.name) })),
  })));
}

export async function getScreen(screenId: number) {
  return { screenId, tabs: await screenTabs(screenId) };
}

function tabIn(tabs: ScreenTab[], tab: string | number | undefined, screenId: number): ScreenTab {
  if (tab === undefined) {
    if (!tabs[0]) throw new Error(`Screen ${screenId} has no tab.`);
    return tabs[0];
  }
  const found = tabs.find((item) => item.id === Number(tab)) ?? tabs.find((item) => item.name === String(tab));
  if (!found) throw new Error(`Screen ${screenId} has no tab "${tab}". Its tabs: ${tabs.map((item) => `${item.name} (${item.id})`).join(', ')}.`);
  return found;
}

/** Adds a field to a tab (the first unless named), at its end or after another field of that tab. */
export async function addScreenField(screenId: number, fieldId: string, options: { tab?: string | number; after?: string } = {}) {
  const tabs = await screenTabs(screenId);
  const holder = tabs.find((tab) => tab.fields.some((field) => field.id === fieldId));
  if (holder) throw new Error(`${fieldId} is already on screen ${screenId}, on the tab "${holder.name}". A field can be on one tab of a screen.`);
  const tab = tabIn(tabs, options.tab, screenId);
  await call('POST', `/${screenId}/tabs/${tab.id}/fields`, `add ${fieldId} to screen ${screenId}`, { fieldId });
  if (options.after) await call('POST', `/${screenId}/tabs/${tab.id}/fields/${fieldId}/move`, `move ${fieldId}`, { after: options.after });
  return { done: true, screenId, tab: tabIn(await screenTabs(screenId), tab.id, screenId) };
}

export async function removeScreenField(screenId: number, fieldId: string) {
  const tab = (await screenTabs(screenId)).find((item) => item.fields.some((field) => field.id === fieldId));
  if (!tab) throw new Error(`${fieldId} isn't on screen ${screenId}.`);
  await call('DELETE', `/${screenId}/tabs/${tab.id}/fields/${fieldId}`, `remove ${fieldId} from screen ${screenId}`);
  return { done: true, screenId, removedFrom: tab.name };
}

export interface WantedTab {
  name: string;
  fields: string[];
}

export type LayoutStep =
  | { do: 'addTab'; tab: string }
  | { do: 'renameTab'; tab: string; to: string }
  | { do: 'removeField'; field: string; from: string }
  | { do: 'addField'; field: string; to: string }
  | { do: 'orderFields'; tab: string; fields: string[] }
  | { do: 'deleteTab'; tab: string }
  | { do: 'moveTab'; tab: string; to: number };

/** Problems with the layout asked for, found before anything is sent. */
function layoutProblem(wanted: WantedTab[]): string | undefined {
  const names = new Set<string>();
  const fields = new Map<string, string>();
  for (const tab of wanted) {
    if (names.has(tab.name)) return `The tab "${tab.name}" is listed twice.`;
    names.add(tab.name);
    for (const field of tab.fields) {
      if (fields.has(field)) return `${field} is listed on "${fields.get(field)}" and "${tab.name}"; a field can be on one tab.`;
      fields.set(field, tab.name);
    }
  }
  return wanted.length ? undefined : 'A screen needs at least one tab.';
}

/** A tab wanted under a new name takes over an unwanted tab in the same place, instead of being added. */
function renamesFor(current: ScreenTab[], wanted: WantedTab[]): Map<string, string> {
  const kept = new Set(wanted.map((tab) => tab.name));
  const renamed = new Map<string, string>();
  wanted.forEach((tab, index) => {
    const old = current[index];
    if (!current.some((item) => item.name === tab.name) && old && !kept.has(old.name) && !renamed.has(old.name)) renamed.set(old.name, tab.name);
  });
  return renamed;
}

function fieldSteps(current: ScreenTab[], wanted: WantedTab[], nameNow: (tab: ScreenTab) => string): LayoutStep[] {
  const steps: LayoutStep[] = [];
  const wantedTabOf = new Map(wanted.flatMap((tab) => tab.fields.map((field) => [field, tab.name] as const)));
  for (const tab of current) {
    for (const field of tab.fields) if (wantedTabOf.get(field.id) !== nameNow(tab)) steps.push({ do: 'removeField', field: field.id, from: nameNow(tab) });
  }
  for (const tab of wanted) {
    const before = current.find((item) => nameNow(item) === tab.name)?.fields.map((field) => field.id) ?? [];
    for (const field of tab.fields) if (!before.includes(field)) steps.push({ do: 'addField', field, to: tab.name });
    const order = [...before.filter((field) => tab.fields.includes(field)), ...tab.fields.filter((field) => !before.includes(field))];
    if (tab.fields.length > 1 && order.join() !== tab.fields.join()) steps.push({ do: 'orderFields', tab: tab.name, fields: tab.fields });
  }
  return steps;
}

function tabOrderSteps(order: string[], wanted: WantedTab[]): LayoutStep[] {
  const steps: LayoutStep[] = [];
  for (const tab of wanted) if (!order.includes(tab.name)) order.push(tab.name);
  wanted.forEach((tab, index) => {
    if (order.indexOf(tab.name) === index) return;
    steps.push({ do: 'moveTab', tab: tab.name, to: index });
    order.splice(order.indexOf(tab.name), 1);
    order.splice(index, 0, tab.name);
  });
  return steps;
}

/** The steps from the current layout to the one wanted, in the order they run. */
export function planLayout(current: ScreenTab[], wanted: WantedTab[]): LayoutStep[] {
  const problem = layoutProblem(wanted);
  if (problem) throw new Error(problem);
  const kept = new Set(wanted.map((tab) => tab.name));
  const renamed = renamesFor(current, wanted);
  const nameNow = (tab: ScreenTab) => renamed.get(tab.name) ?? tab.name;
  const steps: LayoutStep[] = [...renamed].map(([tab, to]) => ({ do: 'renameTab' as const, tab, to }));
  for (const tab of wanted) if (!current.some((item) => nameNow(item) === tab.name)) steps.push({ do: 'addTab', tab: tab.name });
  steps.push(...fieldSteps(current, wanted, nameNow));
  for (const tab of current) if (!kept.has(nameNow(tab))) steps.push({ do: 'deleteTab', tab: tab.name });
  return [...steps, ...tabOrderSteps(current.map(nameNow).filter((name) => kept.has(name)), wanted)];
}

/** Fields Jira can't put on the screen, found before anything is sent: neither on it nor offered for it. */
async function checkFieldsExist(screenId: number, current: ScreenTab[], wanted: WantedTab[]): Promise<void> {
  const onScreen = new Set(current.flatMap((tab) => tab.fields.map((field) => field.id)));
  const missing = wanted.flatMap((tab) => tab.fields).filter((field) => !onScreen.has(field));
  if (!missing.length) return;
  const offered = new Set(asArray(await call('GET', `/${screenId}/availableFields`, `list the fields screen ${screenId} can take`)).map((field) => String(asRecord(field).id)));
  const unknown = missing.filter((field) => !offered.has(field));
  if (unknown.length) throw new Error(`Screen ${screenId} can't take ${unknown.join(', ')}: Jira has no such field, or it can't be on a screen. Field ids look like summary or customfield_10001 (jira_searchFields). Nothing was changed.`);
}

async function runStep(screenId: number, step: LayoutStep, tabId: (name: string) => Promise<number>): Promise<void> {
  const base = `/${screenId}/tabs`;
  switch (step.do) {
    case 'addTab': await call('POST', base, `add the tab "${step.tab}"`, { name: step.tab }); return;
    case 'renameTab': await call('PUT', `${base}/${await tabId(step.tab)}`, `rename the tab "${step.tab}"`, { name: step.to }); return;
    case 'removeField': await call('DELETE', `${base}/${await tabId(step.from)}/fields/${step.field}`, `remove ${step.field}`); return;
    case 'addField': await call('POST', `${base}/${await tabId(step.to)}/fields`, `add ${step.field}`, { fieldId: step.field }); return;
    case 'deleteTab': await call('DELETE', `${base}/${await tabId(step.tab)}`, `delete the tab "${step.tab}"`); return;
    case 'moveTab': await call('POST', `${base}/${await tabId(step.tab)}/move/${step.to}`, `move the tab "${step.tab}"`); return;
    case 'orderFields': {
      const id = await tabId(step.tab);
      await call('POST', `${base}/${id}/fields/${step.fields[0]}/move`, `move ${step.fields[0]}`, { position: 'First' });
      for (let i = 1; i < step.fields.length; i += 1) {
        await call('POST', `${base}/${id}/fields/${step.fields[i]}/move`, `move ${step.fields[i]}`, { after: step.fields[i - 1] });
      }
    }
  }
}

/**
 * Makes a screen's tabs and fields exactly the layout given, in order. With dryRun, returns the steps and changes
 * nothing. Fields left out are taken off the screen; their values stay on the issues.
 */
export async function setScreenLayout(screenId: number, wanted: WantedTab[], dryRun = false) {
  const before = await screenTabs(screenId);
  const steps = planLayout(before, wanted);
  await checkFieldsExist(screenId, before, wanted);
  if (dryRun || steps.length === 0) return { dryRun, screenId, changes: steps.length, steps, layout: before };
  let tabs = before;
  const tabId = async (name: string) => {
    let found = tabs.find((tab) => tab.name === name);
    if (!found) {
      tabs = await screenTabs(screenId);
      found = tabs.find((tab) => tab.name === name);
    }
    if (!found) throw new Error(`Screen ${screenId} has no tab "${name}" any more.`);
    return found.id;
  };
  for (const [index, step] of steps.entries()) {
    try {
      await runStep(screenId, step, tabId);
      if (step.do === 'renameTab' || step.do === 'addTab' || step.do === 'deleteTab') tabs = await screenTabs(screenId);
    } catch (error) {
      throw new Error(`${error instanceof Error ? error.message : String(error)} Stopped at step ${index + 1} of ${steps.length}; the steps before it were made. Read the screen with jira_getScreen.`);
    }
  }
  const after = await screenTabs(screenId);
  const left = planLayout(after, wanted);
  return { done: left.length === 0, screenId, changes: steps.length, steps, layout: after, ...(left.length ? { notMatched: left } : {}) };
}
