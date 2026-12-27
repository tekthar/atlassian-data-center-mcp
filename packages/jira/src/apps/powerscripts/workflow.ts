import { htmlToPlainText } from '@mcp-dc/common';
import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callPowerScripts } from './client.js';
import { matches, text } from './shape.js';

/*
 * The Workflow Viewer's report, GET /wfviewer/report, gives the workflow a project uses for one issue type: each
 * transition with its screen, conditions, validators and post functions, Jira's own and Power Scripts' SIL ones with
 * the script's path. The tools ask it neither to load the scripts nor to check them (lc and cs false), so it only
 * reads the workflow. Jira's functions come described as the workflow editor shows them, in HTML, turned into text.
 */
export interface WorkflowScriptsArgs { projectKey: string; issueType: string; draft?: boolean; transition?: string }

type Step = { description?: string; script?: string } | { all: Step[] } | { any: Step[] };

const plainText = (value: unknown) => {
  const typed = text(value);
  return typed && /<[a-z/!]/i.test(typed) ? text(htmlToPlainText(typed)) : typed;
};

/** A function, or a group of conditions that must all pass (AND) or of which one must (OR). */
function stepOf(value: unknown): Step {
  const action = asRecord(value);
  if (Array.isArray(action.actions)) {
    const steps = action.actions.map(stepOf);
    return text(action.description)?.toUpperCase() === 'OR' ? { any: steps } : { all: steps };
  }
  return { description: plainText(action.description), script: text(action.path) };
}

/** A transition's conditions, validators or post functions, which must all pass, unless one group says otherwise. */
function stepsOf(value: unknown): Step[] | undefined {
  if (value === null || typeof value !== 'object') return undefined;
  const step = stepOf(value);
  if ('any' in step) return step.any.length > 0 ? [step] : undefined;
  const steps = 'all' in step ? step.all : [step];
  return steps.length > 0 ? steps : undefined;
}

const scriptsOf = (step: Step): string[] => ('all' in step ? step.all.flatMap(scriptsOf)
  : 'any' in step ? step.any.flatMap(scriptsOf) : step.script ? [step.script] : []);

function transitionOf(value: unknown) {
  const transition = asRecord(value);
  return {
    id: typeof transition.transitionId === 'number' ? transition.transitionId : undefined,
    name: text(transition.transition),
    from: text(transition.initialState),
    to: text(transition.finalState),
    screen: text(asRecord(transition.screenBean).name),
    conditions: stepsOf(transition.conditions),
    validators: stepsOf(transition.validators),
    postFunctions: stepsOf(transition.postFunctions),
  };
}

type Transition = ReturnType<typeof transitionOf>;

const scriptsIn = (transitions: Transition[]) => [...new Set(transitions
  .flatMap((t) => [...(t.conditions ?? []), ...(t.validators ?? []), ...(t.postFunctions ?? [])])
  .flatMap(scriptsOf))];

/** The project's key as Jira writes it and the issue type's id, by its id or name, as the project has it. */
async function issueTypeIn(projectKey: string, issueType: string) {
  let project: Record<string, unknown>;
  try {
    project = asRecord(await ProjectService.getProject(projectKey));
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`Project ${projectKey} was not found.`);
    throw error;
  }
  const types = asArray(project.issueTypes).map(asRecord);
  const found = types.find((type) => String(type.id) === issueType
    || text(type.name)?.toLowerCase() === issueType.toLowerCase());
  if (!found) {
    const names = types.map((type) => text(type.name)).filter(Boolean).join(', ');
    throw new Error(`Project ${projectKey} has no issue type ${issueType}. Its issue types: ${names || 'none'}.`);
  }
  return { key: text(project.key) ?? projectKey, id: String(found.id) };
}

export async function getWorkflowScripts({ projectKey, issueType, draft = false, transition }: WorkflowScriptsArgs) {
  const type = await issueTypeIn(projectKey, issueType);
  const notFound = `Power Scripts found no ${draft ? 'draft of the ' : ''}workflow for issue type ${issueType} in `
    + `project ${projectKey}.`;
  const report = asRecord(await callPowerScripts('/wfviewer/report', {
    query: { pkey: type.key, it: type.id, d: draft, lc: false, cs: false },
  }, notFound));
  if (!Array.isArray(report.transitions)) throw new Error(notFound);
  const transitions = report.transitions.map(transitionOf).filter((found) => matches(found.name, transition));
  return {
    project: text(report.projectKey) ?? type.key,
    issueType: text(report.issueTypeName),
    workflow: text(report.workflowName),
    workflowScheme: text(report.wfSchemeName),
    draft: report.draft === true,
    hasDraft: report.hasDraft === true,
    scripts: scriptsIn(transitions),
    transitions,
  };
}
