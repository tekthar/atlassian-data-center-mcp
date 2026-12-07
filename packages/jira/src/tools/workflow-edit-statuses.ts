import { asArray, asRecord } from './context.js';
import { readLayout, statusCategories, type DesignerLayout, type JsonRecord } from './workflow-designer.js';
import {
  confirmEdit, sendBareName, sendForm, sendJson, shapeStep, statusIdFor, stepFor, validate,
} from './workflow-edit-requests.js';

/*
 * A workflow's statuses and its draft, through the workflow designer. Adding an existing status, creating a new one,
 * changing a status, removing one after Jira's own check (validateRemove: no issues in it, not the initial status),
 * and publishing or discarding an active workflow's draft. Publishing replaces the published workflow for every
 * project that uses it and keeps no copy of the old one; Jira's admin page offers a backup, this route doesn't.
 */

export const STATUS_CATEGORIES = ['To Do', 'In Progress', 'Done'] as const;

export interface NewStatus {
  name: string;
  description?: string;
  category: (typeof STATUS_CATEGORIES)[number];
}

export interface StatusChanges {
  name?: string;
  description?: string;
  category?: (typeof STATUS_CATEGORIES)[number];
}

async function categoryIdFor(category: string): Promise<string> {
  const wanted = category.toLowerCase();
  const match = [...(await statusCategories()).values()].find((known) =>
    [known.name, known.key].some((value) => typeof value === 'string' && value.toLowerCase() === wanted));
  if (!match) throw new Error(`Jira has no status category "${category}". Use To Do, In Progress or Done.`);
  return String(match.id);
}

const nodeWithStatus = (layout: DesignerLayout, statusId: string) => layout.statuses.find((node) => String(node.statusId) === statusId);
const addedStep = (node: JsonRecord | undefined) => (node ? { added: shapeStep(node) } : undefined);

/** Adds an existing status, or creates a status and adds it; with `globalTransition`, every status can move to it. */
export async function addWorkflowStatus(workflowName: string, options: { status?: string; newStatus?: NewStatus; globalTransition?: boolean }) {
  const { status, newStatus, globalTransition = false } = options;
  if (Boolean(status) === Boolean(newStatus)) throw new Error('Give either status, to add an existing status, or newStatus, to create one.');
  const before = await readLayout(workflowName, true);
  if (status) {
    const statusId = await statusIdFor(status);
    if (nodeWithStatus(before, statusId)) throw new Error(`Workflow "${workflowName}" already has status "${status}". Nothing was changed.`);
    await sendForm('POST', '/statuses', { statusId, workflowName, createGlobalTransition: globalTransition });
    return confirmEdit(workflowName, `add status ${status}`, (layout) => addedStep(nodeWithStatus(layout, statusId)));
  }
  const { name, description = '', category } = newStatus as NewStatus;
  const statusCategoryId = await categoryIdFor(category);
  await sendForm('POST', '/statuses/create', { name, description, statusCategoryId, workflowName, createGlobalTransition: globalTransition });
  const known = new Set(before.statuses.map((node) => String(node.statusId)));
  return confirmEdit(workflowName, `create status ${name}`, (layout) =>
    addedStep(layout.statuses.find((node) => !known.has(String(node.statusId)) && node.name === name)));
}

/** Removes a status from the workflow, with its transitions, once Jira's own check allows it. */
export async function removeWorkflowStatus(workflowName: string, status: string) {
  const step = stepFor(await readLayout(workflowName, true), workflowName, status);
  const statusId = String(step.statusId);
  await sendForm('POST', '/statuses/validateRemove', { statusId, workflowName });
  await sendForm('DELETE', '/statuses', { statusId, workflowName });
  return confirmEdit(workflowName, `remove status ${status}`, (layout) =>
    (nodeWithStatus(layout, statusId) ? undefined : { removed: shapeStep(step) }));
}

/** Renames a status, or changes its description or category, everywhere Jira uses it, not only in this workflow. */
export async function updateStatus(workflowName: string, status: string, changes: StatusChanges) {
  if (changes.name === undefined && changes.description === undefined && changes.category === undefined) {
    throw new Error('Give a new name, description or category. Nothing was changed.');
  }
  const step = stepFor(await readLayout(workflowName, true), workflowName, status);
  const statusId = String(step.statusId);
  const name = changes.name ?? String(step.name);
  const statusCategoryId = changes.category ? await categoryIdFor(changes.category) : String(asRecord(step.statusCategory).id);
  const description = changes.description ?? (typeof step.description === 'string' ? step.description : '');
  await sendForm('PUT', '/statuses', { statusId, name, description, statusCategoryId, workflowName });
  return confirmEdit(workflowName, `change status ${status}`, (layout) => {
    const node = nodeWithStatus(layout, statusId);
    return node?.name === name ? { updated: shapeStep(node), note: 'Statuses are shared: this changed it in every workflow that uses it.' } : undefined;
  });
}

/** The layout the designer stores, from the one it shows: positions only, as its page saves it before publishing. */
function storedLayout(layout: DesignerLayout) {
  const statuses = asArray(layout.raw.statuses).map(asRecord).map((node) => ({ id: node.id, x: node.x, y: node.y }));
  const transitions = layout.transitions.map((edge) => {
    const angles = { id: edge.id, sourceAngle: edge.sourceAngle, targetAngle: edge.targetAngle };
    if (edge.loopedTransition === true) return angles;
    return { ...angles, sourceId: edge.globalTransition === true ? edge.targetId : edge.sourceId, targetId: edge.targetId };
  });
  return { statuses, transitions, loopedTransitionContainer: layout.raw.loopedTransitionContainer };
}

async function draftOf(workflowName: string): Promise<DesignerLayout> {
  const layout = await readLayout(workflowName, true);
  if (layout.isDraft) return layout;
  throw new Error(`Workflow "${workflowName}" has no draft. Nothing was changed. Only an active workflow has one, made by its first change.`);
}

async function expectNoDraft(workflowName: string, change: string): Promise<void> {
  if ((await readLayout(workflowName, true)).isDraft) {
    throw new Error(`Jira accepted ${change} of workflow "${workflowName}", but it still has a draft. Check it with jira_getWorkflow and draft true.`);
  }
}

/** Publishes an active workflow's draft, unless the designer finds a critical problem and `ignoreProblems` isn't set. */
export async function publishWorkflowDraft(workflowName: string, ignoreProblems = false) {
  const draft = await draftOf(workflowName);
  const problems = await validate(workflowName, draft);
  if (!ignoreProblems && problems.some((problem) => problem.severity === 'CRITICAL')) {
    return { workflowName, published: false, problems, next: 'Nothing was published: the draft has critical problems. Fix them, or publish with ignoreProblems.' };
  }
  await sendJson(workflowName, '/publishDraft', { name: workflowName, draft: true, layout: storedLayout(draft) });
  await expectNoDraft(workflowName, 'publishing the draft');
  return { workflowName, published: true, problems: problems.length ? problems : undefined };
}

/** Throws an active workflow's draft away, leaving the published workflow as it was. */
export async function discardWorkflowDraft(workflowName: string) {
  await draftOf(workflowName);
  await sendBareName(workflowName, '/discardDraft');
  await expectNoDraft(workflowName, 'discarding the draft');
  return { workflowName, discarded: true };
}
