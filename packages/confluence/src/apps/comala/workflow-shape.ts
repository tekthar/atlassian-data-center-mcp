import { asArray, asRecord } from '../../tools/context.js';
import { defined, flag, isoTime, names, onlyTrue, person, scalar, text, transitions } from './shape.js';

/*
 * A page's workflow status (version 1) and a space's workflow definitions (version 2). The status route answers
 * 204 for a page without a workflow, which the request core reads as no body.
 */

const NO_WORKFLOW = 'This page has no Comala workflow, or you may not see it.';

const currentState = (value: unknown) => {
  const state = asRecord(value);
  if (!state.name) return undefined;
  return defined({
    name: scalar(state.name),
    description: text(state.description),
    initial: onlyTrue(state.initial),
    final: flag(state.final),
    dueDate: isoTime(state.dueDate),
    transitions: transitions(state.transitions),
  });
};

const vote = (approver: Record<string, unknown>) =>
  (approver.approved === true ? 'approved' : approver.rejected === true ? 'rejected' : 'pending');

const pageApproval = (value: unknown) => {
  const approval = asRecord(value);
  return defined({
    name: scalar(approval.name),
    minimumApprovers: scalar(approval.minimumRequiredApprovers),
    approvers: asArray(approval.approvers).map(asRecord).map((approver) => defined({
      user: person(approver.user),
      vote: vote(approver),
      comment: text(approver.comment),
    })),
  });
};

const pageTask = (value: unknown) => {
  const task = asRecord(value);
  return defined({
    id: scalar(task.id),
    name: scalar(task.name),
    assignee: person(task.assignee),
    dueDate: isoTime(task.dueDate),
    completed: flag(task.completed),
    date: isoTime(task.date),
    description: text(task.description),
    comment: text(task.comment),
  });
};

const workflowStateOutline = (value: unknown) => {
  const state = asRecord(value);
  return defined({
    name: scalar(state.name),
    final: flag(state.final),
    dueDate: scalar(state.dueDate),
    transitions: transitions(state.transitions),
    approvals: names(asArray(state.approvals).map((approval) => asRecord(approval).name)),
  });
};

/** The page's parameters come with the action that edits them; the other actions are what the reader may do now. */
const parameters = (actions: Record<string, unknown>[]) =>
  actions.filter((action) => action.type === 'parameters').flatMap((action) => asArray(action.inputFields)).map(asRecord)
    .map((field) => defined({ name: scalar(field.name ?? field.id), type: scalar(field.type), value: scalar(field.value), description: text(field.description) }));

const availableActions = (actions: Record<string, unknown>[]) =>
  actions.filter((action) => action.type !== 'parameters').map((action) => defined({
    type: scalar(action.type),
    actions: names(action.actions),
    approval: scalar(action.name),
    states: names(action.states),
    requiresComment: onlyTrue(action.requiresComment),
  }));

/** A page's workflow: its state, approvals with each approver's vote, tasks, parameters and the workflow's states. */
export function documentStatus(pageId: string, value: unknown) {
  const status = asRecord(value);
  if (!status.workflowName && !status.state) return { pageId, workflow: null, note: NO_WORKFLOW };
  const actions = asArray(status.actions).map(asRecord);
  return defined({
    pageId,
    workflow: scalar(status.workflowName),
    state: currentState(status.state),
    publishedState: scalar(asRecord(status.publishedState).name),
    approvals: asArray(status.approvals).map(pageApproval),
    tasks: asArray(status.tasks).map(pageTask),
    parameters: parameters(actions),
    availableActions: availableActions(actions),
    states: asArray(status.states).map(workflowStateOutline),
  });
}

const itemList = (value: unknown) => names(asRecord(value).items);

const approvalRule = (value: unknown) => {
  const approval = asRecord(value);
  return defined({
    name: scalar(approval.name),
    final: flag(approval.final),
    minimum: scalar(approval.minimum),
    users: itemList(approval.users),
    groups: itemList(approval.groups),
    assignable: onlyTrue(approval.assignable),
    description: text(approval.description),
  });
};

const stateRule = (value: unknown) => {
  const state = asRecord(value);
  return defined({
    name: scalar(state.name),
    description: text(state.description),
    final: flag(state.final),
    dueDate: scalar(state.dueDate),
    transitions: transitions(state.transitions),
    approvals: asArray(state.approvals).map(approvalRule),
    tasks: names(asArray(state.tasks).map((task) => asRecord(task).name)),
    readConfirmations: state.readAck ? true : undefined,
  });
};

/** One of a space's workflows: whether it is active, the labels that start it, its parameters and its states. */
export function spaceWorkflow(value: unknown) {
  const workflow = asRecord(value);
  return defined({
    key: scalar(workflow.key),
    name: scalar(workflow.name),
    description: text(workflow.description),
    active: flag(workflow.active),
    labels: names(workflow.labels),
    parameters: asArray(workflow.parameters).map(asRecord).map((parameter) => defined({
      name: scalar(parameter.name), type: scalar(parameter.type), value: scalar(parameter.value),
    })),
    readConfirmations: onlyTrue(workflow.pageReadConfirmation),
    states: asArray(workflow.states).map(stateRule),
  });
}
