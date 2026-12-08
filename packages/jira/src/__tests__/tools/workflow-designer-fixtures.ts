import { createRecordingRegistrar } from '@mcp-dc/common';
import { registerWorkflowEditorTools } from '../../tools/workflow-editor.js';
import { requests, routeRequests as routeAll } from './request-routes.js';

/*
 * Shared by the workflow designer tool tests, which mock request.js themselves; request-routes.ts answers the requests.
 */

export { apiError, inTurn, type RequestOptions } from './request-routes.js';

export const WORKFLOW = 'SUP: Incident workflow';
export const DESIGNER = '/workflowDesigner/latest/workflows';
export const STATUSES = 'GET /api/2/status';
const CATEGORIES = 'GET /api/2/statuscategory';

/** The route key of a designer request, e.g. at('POST', '/statuses'). */
export const at = (method: string, path = '') => `${method} ${DESIGNER}${path}`;

const categories = [
  { id: 2, key: 'new', name: 'To Do' },
  { id: 4, key: 'indeterminate', name: 'In Progress' },
  { id: 3, key: 'done', name: 'Done' },
];

/** Answers each request by its method and URL; status categories and a validation without problems by default. */
export function routeRequests(routes: Record<string, unknown>): void {
  routeAll({ [CATEGORIES]: categories, [at('POST', '/validation')]: { nodeProblems: {}, edgeProblems: {} }, ...routes });
}

const calls = requests;

/** The changes sent to the designer, in order: every request but reads and validation. */
export const sent = () => calls().filter((options) => options.method !== 'GET' && !options.url.endsWith('/validation'))
  .map((options) => `${options.method} ${options.url}`);

export const requestTo = (method: string, path = '') => calls().find((options) => options.method === method && options.url === `${DESIGNER}${path}`);

/** The form fields of a designer request. */
export const formOf = (method: string, path: string) => Object.fromEntries(new URLSearchParams(String(requestTo(method, path)?.body)));

/** The query of every read of the workflow. */
export const designerReads = () => calls().filter((options) => options.method === 'GET' && options.url === DESIGNER).map((options) => options.query);

export const node = (stepId: number, statusId: string, name: string, categoryId: number, description = '') => ({
  id: `S<${stepId}>`, stepId, statusId, name, description, initial: false, x: stepId * 100, y: 50, statusCategory: { id: categoryId, colourName: 'blue' },
});

export const edge = (actionId: number, name: string, sourceId: string, targetId: string, extra: Record<string, unknown> = {}) => ({
  id: `A<${actionId}:${sourceId}:${targetId}>`, actionId, name, description: '', sourceId, targetId, initial: false, globalTransition: false,
  loopedTransition: false, screenId: 0, screenName: '', sourceAngle: 90, targetAngle: 270, transitionOptions: [], ...extra,
});

const resolveScreen = { screenId: 10001, screenName: 'Resolve Issue Screen' };

export const BASE_STATUSES = [node(1, '1', 'Open', 2), node(3, '3', 'In Progress', 4, 'Work'), node(6, '6', 'Closed', 3)];
export const BASE_TRANSITIONS = [
  edge(1, 'Create', 'I<1>', 'S<1>', { id: 'IA<1:I<1>:S<1>>', initial: true }),
  edge(4, 'Start Progress', 'S<1>', 'S<3>'),
  edge(2, 'Close Issue', 'S<1>', 'S<6>', resolveScreen),
  edge(2, 'Close Issue', 'S<3>', 'S<6>', resolveScreen),
  edge(11, 'Reopen', 'S<1>', 'S<1>', { globalTransition: true }),
  edge(21, 'Add note', 'S<-1>', 'S<-1>', { globalTransition: true, loopedTransition: true }),
];

type Node = ReturnType<typeof node>;
type Edge = ReturnType<typeof edge>;

/** What the designer answers for the workflow: the start dot, the statuses and the transitions. */
export function layoutOf(options: { isDraft?: boolean; statuses?: Node[]; transitions?: Edge[] } = {}) {
  const { isDraft = false, statuses = BASE_STATUSES, transitions = BASE_TRANSITIONS } = options;
  const start = { id: 'I<1>', name: 'Create', initial: true, x: 0, y: 0 };
  return {
    isDraft,
    liveStepIds: [1, 3, 6],
    workflowPermissions: { administrator: true },
    layout: { statuses: [start, ...statuses], transitions, loopedTransitionContainer: { x: 400, y: 20 } },
  };
}

/** The base transitions with the ones matching `actionId` replaced by what `change` makes of them. */
export const changeTransition = (actionId: number, change: (current: Edge) => Edge[]) =>
  BASE_TRANSITIONS.flatMap((current) => (current.actionId === actionId ? change(current) : [current]));

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerWorkflowEditorTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}
