import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId } from '../browse-access.js';
import { issueKeysShown } from '../issue-access.js';
import { displayNames } from '../people.js';
import { callReleaseNotes } from './client.js';
import { executionOf, spotlightKeyOf, templateOf, templateSummaryOf } from './record-shape.js';
import { ruleOf, rulePeopleOf, ruleSummaryOf } from './rule-shape.js';
import { EXECUTION_STATUSES, TEMPLATE_TYPES, TRIGGERS } from './schemas.js';
import { changedByOf, count, defined, idOf, type Json } from './shape.js';

/*
 * The tools ask Jira first whether the caller may browse the project, then the app, which checks its own project
 * permission or Administer Projects. Lists and reads are sent with the project's id and never as the app's
 * cross-project view, and the tools keep only what belongs to that project (a template may also be global or
 * shared across projects, which the app offers every project). A rule's or template's id is read with the project,
 * which the app checks, and refused unless the answer belongs to it.
 */
type Trigger = keyof typeof TRIGGERS;
export interface Paging { page?: number; limit?: number }
export interface RuleListArgs extends Paging { projectKey: string; name?: string; trigger?: Trigger; enabled?: boolean }
export interface TemplateListArgs extends Paging {
  projectKey: string; name?: string; type?: keyof typeof TEMPLATE_TYPES;
}
export interface ExecutionListArgs extends Paging {
  projectKey: string; rule?: string; status?: (typeof EXECUTION_STATUSES)[number]; trigger?: Trigger;
}

interface Project { key: string; id: string }

async function projectOf(projectKey: string): Promise<Project> {
  const key = projectKey.toUpperCase();
  return { key, id: await browsableProjectId(key) };
}

const pageQuery = ({ page, limit }: Paging, pageSize: number) =>
  ({ pageNumber: (page ?? 1) - 1, pageSize: limit ?? pageSize, isCrossProject: false });

/** A page of the app's answer: its rows, which belong to the project, and how many it holds in all. */
async function pageOf(url: string, project: Project, query: Json, subject: string, belongs: (row: Json) => boolean) {
  const options = { query: defined({ projectId: project.id, ...query }) };
  const answer = asRecord(await callReleaseNotes(url, options, subject));
  const rows = asArray(answer.content).map(asRecord);
  const kept = rows.filter(belongs);
  return { kept, hidden: rows.length - kept.length || undefined, total: count(answer.totalElements),
    pages: count(answer.totalPages) };
}

const inProject = (project: Project) => (row: Json) => idOf(row.projectId) === project.id;
const offeredTo = (project: Project) => (row: Json) => inProject(project)(row) || [2, 3].includes(row.level as number);
const keys = (values: string[][]) => values.flat();

export async function listRules(args: RuleListArgs, pageSize: number) {
  const project = await projectOf(args.projectKey);
  const query = { ...pageQuery(args, pageSize), name: args.name,
    triggerIds: args.trigger ? String(TRIGGERS[args.trigger]) : undefined,
    enableIds: args.enabled === undefined ? undefined : String(args.enabled) };
  const { kept, hidden, total, pages } = await pageOf('/rule/list', project, query, `The rules of ${project.key}`,
    (row) => inProject(project)(row) && row.crossProject !== true);
  const people = await displayNames(keys(kept.map((rule) => changedByOf(rule))));
  return defined({ projectKey: project.key, page: args.page ?? 1, pages, total,
    rules: kept.map((rule) => ruleSummaryOf(rule, people)), rulesHidden: hidden });
}

/** One of the project's rules or templates, read with the project, refused unless it belongs there. */
async function itemOf(what: 'rule' | 'template', id: number, project: Project, belongs: (row: Json) => boolean) {
  const answer = asRecord(await callReleaseNotes(`/${what}/{${what}Id}`,
    { path: { [`${what}Id`]: id }, query: { projectId: project.id } }, `The ${what} ${id}`));
  if (idOf(answer.id) !== String(id) || !belongs(answer)) {
    const list = what === 'rule' ? 'releasenotes_listRules' : 'releasenotes_listTemplates';
    throw new Error(`No ${what} ${id} belongs to ${project.key}. List them with ${list}.`);
  }
  return answer;
}

export async function getRule({ projectKey, ruleId }: { projectKey: string; ruleId: number }) {
  const project = await projectOf(projectKey);
  const rule = await itemOf('rule', ruleId, project, (row) => inProject(project)(row) && row.crossProject !== true);
  return { projectKey: project.key, ...ruleOf(rule, await displayNames(rulePeopleOf(rule))) };
}

export async function listTemplates(args: TemplateListArgs, pageSize: number) {
  const project = await projectOf(args.projectKey);
  const query = { ...pageQuery(args, pageSize), name: args.name,
    types: args.type ? String(TEMPLATE_TYPES[args.type]) : undefined };
  const { kept, hidden, total, pages } = await pageOf('/template/list', project, query,
    `The templates of ${project.key}`, offeredTo(project));
  const people = await displayNames(keys(kept.map((template) => changedByOf(template))));
  return defined({ projectKey: project.key, page: args.page ?? 1, pages, total,
    templates: kept.map((template) => templateSummaryOf(template, people)), templatesHidden: hidden });
}

export async function getTemplate({ projectKey, templateId }: { projectKey: string; templateId: number }) {
  const project = await projectOf(projectKey);
  const template = await itemOf('template', templateId, project, offeredTo(project));
  return { projectKey: project.key, ...templateOf(template, await displayNames(changedByOf(template))) };
}

/** The runs of the project's rules, newest first, with a highlighted issue only when Jira shows it to the caller. */
export async function listExecutions(args: ExecutionListArgs, pageSize: number) {
  const project = await projectOf(args.projectKey);
  const query = { ...pageQuery(args, pageSize), sortBy: 'id', sortDirection: 'DESC', rule: args.rule,
    triggers: args.trigger ? String(TRIGGERS[args.trigger]) : undefined, actions: args.status };
  const { kept, hidden, total, pages } = await pageOf('/log/list', project, query,
    `The rule runs of ${project.key}`, inProject(project));
  const spotlights = kept.map(spotlightKeyOf).filter((key): key is string => key !== undefined);
  const shown = await issueKeysShown(spotlights);
  return defined({ projectKey: project.key, page: args.page ?? 1, pages, total,
    runs: kept.map((run) => executionOf(run, shown)), runsHidden: hidden });
}
