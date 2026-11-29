import { asArray, asRecord } from './context.js';
import { callServiceDeskApi, EXPERIMENTAL_API_HEADERS, shapeCustomerRequest, shapePage } from './service-desk.js';
import { shapeUser } from './users.js';

/*
 * Working a Jira Service Management request through /rest/servicedeskapi, as Atlassian documents it for Data Center
 * (JSM REST 5.x): request search, SLAs, comments with their public or internal visibility, approvals, participants,
 * customer transitions and organizations. Approvals, customer transitions and organizations are marked experimental
 * there, so those calls opt in with X-ExperimentalApi.
 */

type JsonRecord = Record<string, unknown>;

export interface Page {
  start: number;
  limit: number;
}

export const STATUS_FILTERS = { open: 'OPEN_REQUESTS', closed: 'CLOSED_REQUESTS', all: 'ALL_REQUESTS' } as const;
export const OWNERSHIP_FILTERS = { owned: 'OWNED_REQUESTS', participated: 'PARTICIPATED_REQUESTS', all: 'ALL_REQUESTS' } as const;

const requestPath = (issueKey: string, rest = '') => ({ url: `/servicedeskapi/request/{issueIdOrKey}${rest}`, path: { issueIdOrKey: issueKey } });
const time = (value: unknown) => asRecord(value).iso8601;
const duration = (value: unknown) => asRecord(value).friendly;

export interface RequestSearch extends Page {
  serviceDeskId?: string;
  requestTypeId?: string;
  status?: keyof typeof STATUS_FILTERS;
  ownership?: keyof typeof OWNERSHIP_FILTERS;
  searchTerm?: string;
}

function shapeRequestRow(value: unknown) {
  const summary = asArray(asRecord(value).requestFieldValues).map(asRecord).find((field) => field.fieldId === 'summary');
  return { ...shapeCustomerRequest(value), summary: summary?.value };
}

/** The customer requests the signed-in user raised or takes part in, newest activity first. */
export async function searchCustomerRequests({ serviceDeskId, requestTypeId, status, ownership, searchTerm, start, limit }: RequestSearch) {
  const page = await callServiceDeskApi({
    method: 'GET',
    url: '/servicedeskapi/request',
    query: {
      serviceDeskId, requestTypeId, searchTerm, start, limit,
      requestStatus: status ? STATUS_FILTERS[status] : undefined,
      requestOwnership: ownership ? OWNERSHIP_FILTERS[ownership] : undefined,
    },
  }, 'Customer requests');
  return shapePage(page, 'requests', shapeRequestRow);
}

function shapeCycle(value: unknown) {
  const cycle = asRecord(value);
  return {
    breached: cycle.breached,
    paused: cycle.paused,
    withinCalendarHours: cycle.withinCalendarHours,
    goal: duration(cycle.goalDuration),
    elapsed: duration(cycle.elapsedTime),
    remaining: duration(cycle.remainingTime),
    started: time(cycle.startTime),
    stopped: time(cycle.stopTime),
    breachTime: time(cycle.breachTime),
  };
}

/** A request's SLAs as JSM computes them: each goal with its ongoing cycle and completed cycles. */
export async function getRequestSlas(issueKey: string) {
  const page = await callServiceDeskApi({ method: 'GET', ...requestPath(issueKey, '/sla') }, `Request ${issueKey}`);
  return {
    issueKey,
    slas: asArray(page.values).map(asRecord).map((sla) => ({
      name: sla.name,
      ongoing: sla.ongoingCycle ? shapeCycle(sla.ongoingCycle) : undefined,
      completed: asArray(sla.completedCycles).map(shapeCycle),
    })),
  };
}

function shapeComment(value: unknown) {
  const comment = asRecord(value);
  return {
    id: comment.id,
    visibility: comment.public === false ? 'internal' : 'public',
    author: asRecord(comment.author).displayName ?? asRecord(comment.author).name,
    created: time(comment.created),
    body: comment.body,
  };
}

/** A request's comments, public replies and internal notes, each marked. */
export async function getRequestComments(issueKey: string, visibility: 'public' | 'internal' | 'all', { start, limit }: Page) {
  const page = await callServiceDeskApi({
    method: 'GET',
    ...requestPath(issueKey, '/comment'),
    query: { public: visibility !== 'internal', internal: visibility !== 'public', start, limit },
  }, `Request ${issueKey}`);
  return shapePage(page, 'comments', shapeComment);
}

function shapeApproval(value: unknown) {
  const approval = asRecord(value);
  return {
    id: approval.id,
    name: approval.name,
    finalDecision: approval.finalDecision,
    canAnswerApproval: approval.canAnswerApproval,
    approvers: asArray(approval.approvers).map(asRecord).map((entry) => ({
      approver: asRecord(entry.approver).displayName ?? asRecord(entry.approver).name,
      decision: entry.approverDecision,
    })),
    created: time(approval.createdDate),
    completed: time(approval.completedDate),
  };
}

/** A request's approvals, with each approver's decision. */
export async function getRequestApprovals(issueKey: string) {
  const page = await callServiceDeskApi({ method: 'GET', ...requestPath(issueKey, '/approval'), headers: EXPERIMENTAL_API_HEADERS }, `Request ${issueKey}`);
  return { issueKey, approvals: asArray(page.values).map(shapeApproval) };
}

/** A request's participants. */
export async function getRequestParticipants(issueKey: string) {
  const page = await callServiceDeskApi({ method: 'GET', ...requestPath(issueKey, '/participant') }, `Request ${issueKey}`);
  return { issueKey, participants: asArray(page.values).map(shapeUser) };
}

/** The transitions a customer sees on a request, such as Resolve this issue or Cancel request. */
export async function getCustomerTransitions(issueKey: string) {
  const page = await callServiceDeskApi({ method: 'GET', ...requestPath(issueKey, '/transition'), headers: EXPERIMENTAL_API_HEADERS }, `Request ${issueKey}`);
  return { issueKey, transitions: asArray(page.values).map(asRecord).map(({ id, name }) => ({ id, name })) };
}

/** Organizations, all or one service desk's, or one organization's customers. */
export async function getOrganizations(serviceDeskId: string | undefined, organizationId: string | undefined, { start, limit }: Page) {
  const query = { start, limit };
  if (organizationId) {
    const users = await callServiceDeskApi({
      method: 'GET', url: '/servicedeskapi/organization/{organizationId}/user', path: { organizationId }, query, headers: EXPERIMENTAL_API_HEADERS,
    }, `Organization ${organizationId}`);
    return { organizationId, ...shapePage(users, 'customers', shapeUser) };
  }
  const page = await callServiceDeskApi(serviceDeskId
    ? { method: 'GET', url: '/servicedeskapi/servicedesk/{serviceDeskId}/organization', path: { serviceDeskId }, query, headers: EXPERIMENTAL_API_HEADERS }
    : { method: 'GET', url: '/servicedeskapi/organization', query, headers: EXPERIMENTAL_API_HEADERS }, 'Organizations');
  return shapePage(page, 'organizations', (value) => ({ id: asRecord(value).id, name: asRecord(value).name }));
}

/** Adds a public reply or an internal note; the caller always says which. */
export async function addRequestComment(issueKey: string, body: string, isPublic: boolean) {
  const created = await callServiceDeskApi({ method: 'POST', ...requestPath(issueKey, '/comment'), body: { body, public: isPublic } }, `Request ${issueKey}`);
  return shapeComment(created);
}

/** Records the signed-in approver's decision on a pending approval. */
export async function answerApproval(issueKey: string, approvalId: string, decision: 'approve' | 'decline') {
  const answered = await callServiceDeskApi({
    method: 'POST', url: '/servicedeskapi/request/{issueIdOrKey}/approval/{approvalId}', path: { issueIdOrKey: issueKey, approvalId },
    body: { decision }, headers: EXPERIMENTAL_API_HEADERS,
  }, `Approval ${approvalId} on request ${issueKey}`);
  return shapeApproval(answered);
}

/** Performs a customer transition, with an optional comment the customer will see. */
export async function performCustomerTransition(issueKey: string, transitionId: string, comment?: string) {
  await callServiceDeskApi({
    method: 'POST', ...requestPath(issueKey, '/transition'), headers: EXPERIMENTAL_API_HEADERS,
    body: { id: transitionId, ...(comment ? { additionalComment: { body: comment } } : {}) },
  }, `Request ${issueKey}`);
  return { issueKey, transitionId, done: true };
}

/** Adds and removes participants by username. */
export async function updateRequestParticipants(issueKey: string, add: string[], remove: string[]) {
  let latest: JsonRecord | undefined;
  if (add.length) latest = await callServiceDeskApi({ method: 'POST', ...requestPath(issueKey, '/participant'), body: { usernames: add } }, `Request ${issueKey}`);
  if (remove.length) latest = await callServiceDeskApi({ method: 'DELETE', ...requestPath(issueKey, '/participant'), body: { usernames: remove } }, `Request ${issueKey}`);
  return { issueKey, participants: asArray(asRecord(latest).values).map(shapeUser) };
}
