import { OpenAPI } from '../jira-client/core/OpenAPI.js';
import { request as __request } from '../jira-client/core/request.js';
import { StatusService } from '../jira-client/index.js';
import { asArray, asRecord } from './context.js';
import {
  DESIGNER_MISSING, DESIGNER_WORKFLOWS, designerReason, groupTransitions, readLayout, type DesignerLayout, type JsonRecord,
} from './workflow-designer.js';
import { isRefusal, statusOf, textOrUndefined } from './workflow-operations.js';

/*
 * Changes to a workflow through the workflow designer's REST API, which a personal access token may use: form posts
 * under /rest/workflowDesigner/latest/workflows, read from the plugin bundled with Jira Software 11.3.13. Jira's XSRF
 * check lets them through with `X-Atlassian-Token: no-check`. Jira changes an active workflow through its draft and
 * creates the draft on the first change; an inactive workflow is changed directly. Creating and changing a status are
 * marked WebSudoRequired, which Jira waives for personal access tokens. A refused change answers 400 with Jira's reason.
 */

type FormValue = string | number | boolean | undefined;
type Method = 'POST' | 'PUT' | 'DELETE';
type Problem = { status?: unknown; transition?: unknown; severity: unknown; message: unknown };

const NO_XSRF_CHECK = { 'X-Atlassian-Token': 'no-check' };
const WHO_MAY_EDIT = 'Changing a workflow needs a Jira administrator; Jira\'s own "jira" workflow can\'t be changed.';
const DRAFT_NOTE = 'The workflow is active, so the change is in its draft: projects keep using the published workflow ' +
  'until jira_publishWorkflowDraft publishes the draft. jira_discardWorkflowDraft throws the draft away.';

function explainEditError(workflowName: string, error: unknown): unknown {
  const status = statusOf(error);
  if (isRefusal(error)) return new Error(`Jira refused to change workflow "${workflowName}" (${status}). ${WHO_MAY_EDIT}`);
  if (status === 400) return new Error(`Jira didn't change workflow "${workflowName}": ${designerReason(error) ?? 'no reason given'}.`);
  if (status === 404) return new Error(DESIGNER_MISSING);
  return error;
}

async function send<T>(workflowName: string, method: Method, path: string, body: unknown, mediaType?: string): Promise<T> {
  try {
    return await __request<T>(OpenAPI, { method, url: `${DESIGNER_WORKFLOWS}${path}`, body, mediaType, headers: NO_XSRF_CHECK });
  } catch (error) {
    throw explainEditError(workflowName, error);
  }
}

/** Sends the designer's form fields, leaving out those not given, as its own page does. */
export function sendForm<T = unknown>(method: Method, path: string, form: Record<string, FormValue> & { workflowName: string }) {
  const fields = Object.entries(form).flatMap(([key, value]) => (value === undefined ? [] : [[key, String(value)]]));
  return send<T>(form.workflowName, method, path, new URLSearchParams(fields).toString(), 'application/x-www-form-urlencoded');
}

export const sendJson = <T = unknown>(workflowName: string, path: string, body: unknown) =>
  send<T>(workflowName, 'POST', path, body, 'application/json');

/** discardDraft reads its body as the bare workflow name, sent as JSON without quotes, as the designer's page sends it. */
export const sendBareName = (workflowName: string, path: string) =>
  send(workflowName, 'POST', path, new Blob([workflowName], { type: 'application/json' }));

const sameName = (value: unknown, wanted: string) => typeof value === 'string' && value.trim().toLowerCase() === wanted.trim().toLowerCase();

/** A status on the workflow, by its status id or its name. */
export function stepFor(layout: DesignerLayout, workflowName: string, status: string): JsonRecord {
  const step = layout.statuses.find((node) => String(node.statusId) === status.trim())
    ?? layout.statuses.find((node) => sameName(node.name, status));
  if (step) return step;
  const names = layout.statuses.map((node) => node.name).join(', ');
  throw new Error(`Workflow "${workflowName}" has no status "${status}". Its statuses: ${names || 'none'}.`);
}

/** The step id of the layout node an edge leaves from or goes to. */
export const stepIdOf = (layout: DesignerLayout, nodeId: unknown) => layout.nodes.get(String(nodeId))?.stepId;

/** A status of the instance, by its id or its name, for adding to a workflow. */
export async function statusIdFor(status: string): Promise<string> {
  if (/^\d+$/.test(status.trim())) return status.trim();
  const match = asArray(await StatusService.getStatuses()).map(asRecord).find((candidate) => sameName(candidate.name, status));
  if (!match) throw new Error(`No status is named "${status}". jira_getStatuses lists them; give newStatus to create one.`);
  return String(match.id);
}

/** A transition's edges, one for each status it leaves from. */
export function edgesFor(layout: DesignerLayout, workflowName: string, transitionId: number): JsonRecord[] {
  const edges = layout.transitions.filter((edge) => Number(edge.actionId) === transitionId);
  if (edges.length > 0) return edges;
  throw new Error(`Workflow "${workflowName}" has no transition ${transitionId}. jira_getWorkflow lists its transitions with their ids.`);
}

/** The transition as jira_getWorkflow shows it, from its edges in a layout. */
export const shapeEdges = (layout: DesignerLayout, edges: JsonRecord[]) => groupTransitions(edges, layout.nodes)[0];

export const shapeStep = (node: JsonRecord) => ({ id: node.statusId, name: node.name, description: textOrUndefined(node.description) });

function shapeProblems(entries: unknown, names: Map<string, unknown>, key: 'status' | 'transition'): Problem[] {
  return Object.entries(asRecord(entries)).flatMap(([id, problems]) =>
    asArray(problems).map(asRecord).map((problem) => ({ [key]: names.get(id) ?? id, severity: problem.severity, message: problem.message })));
}

/**
 * The problems Jira's diagram editor shows: statuses no transition reaches, and the like, each MINOR, MAJOR or
 * CRITICAL. The designer validates the workflow it would change, so for an active workflow without a draft this would
 * create one; it is only called once a draft exists or the workflow is inactive.
 */
export async function validate(workflowName: string, layout: DesignerLayout): Promise<Problem[]> {
  const result = asRecord(await sendJson(workflowName, '/validation', { workflowName }));
  const steps = new Map(layout.statuses.map((node) => [String(node.stepId), node.name]));
  const edges = new Map(layout.transitions.map((edge) => [String(edge.id), edge.name]));
  return [...shapeProblems(result.nodeProblems, steps, 'status'), ...shapeProblems(result.edgeProblems, edges, 'transition')];
}

/**
 * Re-reads the workflow after a change and checks that the change is there; `check` answers what changed, or
 * undefined when the layout doesn't show it. Adds the designer's problems and, for a draft, how to publish it.
 */
export async function confirmEdit<T extends object>(workflowName: string, change: string, check: (layout: DesignerLayout) => T | undefined) {
  const layout = await readLayout(workflowName, true);
  const changed = check(layout);
  if (!changed) {
    throw new Error(`Jira accepted the change (${change}) to workflow "${workflowName}", but reading the workflow back doesn't ` +
      'show it. Check it with jira_getWorkflow and draft true.');
  }
  const problems = await validate(workflowName, layout).catch(() => undefined);
  return { workflowName, draft: layout.isDraft, ...changed, problems: problems?.length ? problems : undefined, next: layout.isDraft ? DRAFT_NOTE : undefined };
}
