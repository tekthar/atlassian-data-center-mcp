import { readLayout, transitionKind, type DesignerLayout, type JsonRecord } from './workflow-designer.js';
import { confirmEdit, edgesFor, sendForm, shapeEdges, stepFor, stepIdOf } from './workflow-edit-requests.js';

/*
 * A workflow's transitions, through the workflow designer: normal ones from one status to another, global ones that
 * every status can take to one status, and looped ones that take any status back to itself. The designer addresses a
 * status by its step id when adding, changing or deleting a normal transition and by its status id otherwise; both come
 * from the layout. A transition shared by several statuses ("common") is one transition id with an edge for each.
 */

export type TransitionKind = 'normal' | 'global' | 'looped';

export interface NewTransition {
  kind: TransitionKind;
  name: string;
  description?: string;
  screenId?: number;
  from?: string;
  to?: string;
}

export interface TransitionChanges {
  name?: string;
  description?: string;
  /** A screen id, or null for no screen. */
  screenId?: number | null;
  to?: string;
  addFrom?: string;
  moveFrom?: { from: string; to: string };
}

interface ExistingTransition {
  transitionId: number;
  edges: JsonRecord[];
  kind: TransitionKind;
}

const KIND_PATHS: Record<TransitionKind, string> = { normal: '/transitions', global: '/globalTransitions', looped: '/loopedTransitions' };

function need(value: string | undefined, what: string): string {
  if (value) return value;
  throw new Error(`${what} Nothing was changed.`);
}

function addForm(layout: DesignerLayout, workflowName: string, transition: NewTransition) {
  const { kind, name, description = '', screenId } = transition;
  const common = { name, description, screenId, workflowName };
  if (kind === 'looped') return common;
  const to = stepFor(layout, workflowName, need(transition.to, `A ${kind} transition needs the status it goes to.`));
  if (kind === 'global') return { ...common, statusId: String(to.statusId) };
  const from = stepFor(layout, workflowName, need(transition.from, 'A normal transition needs the status it leaves from.'));
  return { ...common, sourceStepId: Number(from.stepId), targetStepId: Number(to.stepId) };
}

/** Adds a transition and answers it with the id Jira gave it. */
export async function addWorkflowTransition(workflowName: string, transition: NewTransition) {
  const before = await readLayout(workflowName, true);
  const form = addForm(before, workflowName, transition);
  // The designer's page adds a global transition through /simple, which answers the transition, not the whole layout.
  await sendForm('POST', transition.kind === 'global' ? '/globalTransitions/simple' : KIND_PATHS[transition.kind], form);
  const known = new Set(before.transitions.map((edge) => String(edge.actionId)));
  return confirmEdit(workflowName, `add transition ${transition.name}`, (layout) => {
    const added = layout.transitions.filter((edge) => !known.has(String(edge.actionId)) && transitionKind(edge) === transition.kind);
    return added.length ? { added: shapeEdges(layout, added) } : undefined;
  });
}

function existingTransition(layout: DesignerLayout, workflowName: string, transitionId: number): ExistingTransition {
  const edges = edgesFor(layout, workflowName, transitionId);
  const kind = transitionKind(edges[0]);
  if (kind === 'initial') throw new Error('The initial transition, which creates the issue, can\'t be changed here. Nothing was changed.');
  return { transitionId, edges, kind };
}

/** Keeps each detail the caller didn't give, since the designer clears what isn't sent. */
function detailsForm(edge: JsonRecord, changes: TransitionChanges) {
  const currentScreen = Number(edge.screenId) > 0 ? Number(edge.screenId) : undefined;
  return {
    name: changes.name ?? String(edge.name),
    description: changes.description ?? (typeof edge.description === 'string' ? edge.description : ''),
    screenId: changes.screenId === null ? undefined : changes.screenId ?? currentScreen,
  };
}

async function updateDetails(layout: DesignerLayout, workflowName: string, transition: ExistingTransition, changes: TransitionChanges) {
  const { edges, kind, transitionId } = transition;
  const sourceStepId = kind === 'normal' ? stepIdOf(layout, edges[0].sourceId) as number : undefined;
  await sendForm('PUT', KIND_PATHS[kind], { transitionId, ...detailsForm(edges[0], changes), sourceStepId, workflowName });
}

/** The statuses the changes name, found in the workflow before anything is sent. */
function endsOf(layout: DesignerLayout, workflowName: string, kind: TransitionKind, changes: TransitionChanges) {
  const step = (status: string | undefined, what: string) => {
    if (!status) return undefined;
    if (kind !== 'normal') throw new Error(`Only a normal transition can ${what}; this one is ${kind}. Nothing was changed.`);
    return stepFor(layout, workflowName, status);
  };
  return {
    to: step(changes.to, 'change the status it goes to'),
    addFrom: step(changes.addFrom, 'leave from more statuses'),
    moveFrom: step(changes.moveFrom?.from, 'move the status it leaves from'),
    moveTo: step(changes.moveFrom?.to, 'move the status it leaves from'),
  };
}

type Ends = ReturnType<typeof endsOf>;

async function updateEnds(workflowName: string, transitionId: number, ends: Ends) {
  const statusId = (node: JsonRecord) => String(node.statusId);
  if (ends.to) await sendForm('POST', '/transitions/target', { transitionId, targetStatusId: statusId(ends.to), workflowName });
  if (ends.addFrom) await sendForm('POST', '/transitions/common', { sourceStatusId: statusId(ends.addFrom), transitionId, workflowName });
  if (ends.moveFrom && ends.moveTo) {
    const form = { transitionId, originalSourceStatusId: statusId(ends.moveFrom), newSourceStatusId: statusId(ends.moveTo), workflowName };
    await sendForm('POST', '/transitions/source', form);
  }
}

const hasDetails = (changes: TransitionChanges) => [changes.name, changes.description, changes.screenId].some((value) => value !== undefined);
const hasEnds = (ends: Ends) => Object.values(ends).some(Boolean);

function showsChanges(transition: { name: unknown; to?: unknown; from?: unknown[] }, name: string | undefined, ends: Ends): boolean {
  const from = transition.from ?? [];
  return (!name || transition.name === name)
    && (!ends.to || transition.to === ends.to.name)
    && (!ends.addFrom || from.includes(ends.addFrom.name))
    && (!ends.moveTo || from.includes(ends.moveTo.name));
}

/** Changes a transition's name, description or screen, the status it goes to, or the statuses it leaves from. */
export async function updateWorkflowTransition(workflowName: string, transitionId: number, changes: TransitionChanges) {
  const before = await readLayout(workflowName, true);
  const transition = existingTransition(before, workflowName, transitionId);
  const ends = endsOf(before, workflowName, transition.kind, changes);
  if (!hasDetails(changes) && !hasEnds(ends)) throw new Error('Give something to change. Nothing was changed.');
  if (hasDetails(changes)) await updateDetails(before, workflowName, transition, changes);
  if (hasEnds(ends)) await updateEnds(workflowName, transitionId, ends);
  return confirmEdit(workflowName, `change transition ${transitionId}`, (layout) => {
    const edges = layout.transitions.filter((edge) => Number(edge.actionId) === transitionId);
    const updated = edges.length ? shapeEdges(layout, edges) : undefined;
    return updated && showsChanges(updated, changes.name, ends) ? { updated } : undefined;
  });
}

function sourceEdge(layout: DesignerLayout, workflowName: string, edges: JsonRecord[], from?: string): JsonRecord {
  if (from) {
    const step = stepFor(layout, workflowName, from);
    const edge = edges.find((candidate) => String(candidate.sourceId) === String(step.id));
    if (edge) return edge;
    throw new Error(`Transition ${String(edges[0].actionId)} doesn't leave from "${from}". Nothing was changed.`);
  }
  if (edges.length === 1) return edges[0];
  const sources = edges.map((edge) => layout.nodes.get(String(edge.sourceId))?.name).join(', ');
  throw new Error(`Transition ${String(edges[0].actionId)} leaves from several statuses (${sources}). ` +
    'Give from to remove it from one of them. Nothing was changed.');
}

/** Deletes a transition; for one that leaves from several statuses, from the status given in `from`. */
export async function deleteWorkflowTransition(workflowName: string, transitionId: number, from?: string) {
  const before = await readLayout(workflowName, true);
  const { edges, kind } = existingTransition(before, workflowName, transitionId);
  const edge = kind === 'normal' ? sourceEdge(before, workflowName, edges, from) : undefined;
  const sourceStepId = edge ? stepIdOf(before, edge.sourceId) as number : undefined;
  await sendForm('DELETE', KIND_PATHS[kind], { transitionId, sourceStepId, workflowName });
  const deleted = shapeEdges(before, edge ? [edge] : edges);
  return confirmEdit(workflowName, `delete transition ${transitionId}`, (layout) => {
    const left = layout.transitions.filter((candidate) => Number(candidate.actionId) === transitionId);
    const gone = edge ? !left.some((candidate) => String(candidate.sourceId) === String(edge.sourceId)) : left.length === 0;
    return gone ? { deleted } : undefined;
  });
}
