import { OpenAPI } from '../jira-client/core/OpenAPI.js';
import { request as __request } from '../jira-client/core/request.js';
import { StatuscategoryService } from '../jira-client/index.js';
import { asArray, asRecord } from './context.js';
import { isRefusal, statusOf, textOrUndefined } from './workflow-operations.js';

/*
 * A workflow's statuses and transitions, from the workflow designer behind Jira's diagram editor:
 * GET /rest/workflowDesigner/latest/workflows?name=&draft=. Atlassian doesn't document it; the route and the shape of
 * its layout (statuses with ids such as "S<3>", transitions with an actionId, a source and a target, and global, looped
 * and initial flags) were read from the workflow designer plugin bundled with Jira Software 11.3.13. The designer shows a
 * workflow to Jira administrators, and to the administrators of a project that uses it or the users given View
 * Read-Only Workflow there; anyone else, and a name no workflow has, gets a 400 with Jira's reason.
 */

type JsonRecord = Record<string, unknown>;
type TransitionKind = 'initial' | 'global' | 'looped' | 'normal';

const DESIGNER_WORKFLOWS = '/workflowDesigner/latest/workflows';
const WHO_MAY_READ = 'Reading a workflow needs a Jira administrator, or a project administrator (or a user with the View ' +
  'Read-Only Workflow permission) of a project that uses it. jira_getProjectWorkflowScheme names the workflows a project uses.';

function designerReason(error: unknown): string | undefined {
  const body = asRecord(error).body;
  if (typeof body === 'string') return textOrUndefined(body.replace(/^"|"$/g, ''));
  const record = asRecord(body);
  return textOrUndefined(asArray(record.errorMessages)[0]) ?? textOrUndefined(record.message);
}

function explainDesignerError(workflowName: string, error: unknown): unknown {
  const status = statusOf(error);
  if (isRefusal(error)) return new Error(`Jira refused to show workflow "${workflowName}" (${status}). ${WHO_MAY_READ}`);
  if (status === 400) {
    return new Error(`Jira didn't show workflow "${workflowName}": ${designerReason(error) ?? 'no reason given'}. ` +
      `It answers this way when no workflow has that name (names are case-sensitive) or you may not read it. ${WHO_MAY_READ}`);
  }
  if (status === 404) return new Error('The workflow designer REST API was not found (404). It is bundled with Jira Data Center; check that it is enabled.');
  return error;
}

async function fetchLayout(workflowName: string, draft: boolean): Promise<JsonRecord> {
  try {
    return asRecord(await __request<unknown>(OpenAPI, {
      method: 'GET', url: DESIGNER_WORKFLOWS, query: { name: workflowName, draft }, mediaType: 'application/json',
    }));
  } catch (error) {
    throw explainDesignerError(workflowName, error);
  }
}

/** The designer gives each status's category as an id and colour only; Jira's list adds its key and name. */
async function statusCategories(): Promise<Map<string, JsonRecord>> {
  const categories = await Promise.resolve(StatuscategoryService.getStatusCategories()).catch(() => []);
  return new Map(asArray(categories).map(asRecord).map((category) => [String(category.id), category]));
}

function shapeDesignerCategory(value: unknown, categories: Map<string, JsonRecord>) {
  const category = asRecord(value);
  const known = categories.get(String(category.id));
  if (known) return { key: known.key, name: known.name };
  return category.id === undefined ? undefined : { id: category.id, colour: category.colourName };
}

function shapeWorkflowStatus(node: JsonRecord, categories: Map<string, JsonRecord>) {
  return {
    id: node.statusId,
    name: node.name,
    description: textOrUndefined(node.description),
    category: shapeDesignerCategory(node.statusCategory, categories),
  };
}

function transitionKind(edge: JsonRecord): TransitionKind {
  if (edge.initial === true) return 'initial';
  if (edge.loopedTransition === true) return 'looped';
  return edge.globalTransition === true ? 'global' : 'normal';
}

function shapeTransition(edge: JsonRecord, sources: unknown[], nodes: Map<string, JsonRecord>) {
  const kind = transitionKind(edge);
  return {
    id: edge.actionId,
    name: edge.name,
    description: textOrUndefined(edge.description),
    kind,
    from: kind === 'normal' ? [...new Set(sources.filter((name) => name !== undefined))] : undefined,
    to: kind === 'looped' ? undefined : nodes.get(String(edge.targetId))?.name,
    screen: textOrUndefined(edge.screenName),
  };
}

/** A transition shared by several statuses comes once per source; list it once, with all of them. */
function groupTransitions(edges: JsonRecord[], nodes: Map<string, JsonRecord>) {
  const byAction = new Map<string, { edge: JsonRecord; sources: unknown[] }>();
  for (const edge of edges) {
    const key = String(edge.actionId ?? edge.id);
    const entry = byAction.get(key) ?? { edge, sources: [] };
    entry.sources.push(nodes.get(String(edge.sourceId))?.name);
    byAction.set(key, entry);
  }
  return [...byAction.values()].map(({ edge, sources }) => shapeTransition(edge, sources, nodes));
}

/** A workflow's statuses with their categories, and its transitions with their source and target statuses. */
export async function getWorkflow(workflowName: string, draft = false) {
  const [response, categories] = await Promise.all([fetchLayout(workflowName, draft), statusCategories()]);
  const layout = asRecord(response.layout);
  const nodes = asArray(layout.statuses).map(asRecord);
  const byLayoutId = new Map(nodes.map((node) => [String(node.id), node]));
  return {
    workflowName,
    draft: response.isDraft === true || response.draft === true,
    // The initial node is the diagram's start dot, not a status.
    statuses: nodes.filter((node) => node.initial !== true).map((node) => shapeWorkflowStatus(node, categories)),
    transitions: groupTransitions(asArray(layout.transitions).map(asRecord), byLayoutId),
  };
}
