import { asArray, asRecord } from '../../tools/context.js';
import { mayBrowse } from '../browse-access.js';
import { callCannedResponses } from './client.js';
import { DEFAULT_TEMPLATES } from './schemas.js';
import { defined, isGlobal, shapeEntry, templateText, type TemplateEntry } from './shape.js';

/*
 * The app lists the templates its comment editor offers: always the caller's own, and for a project it lets them use
 * templates in, the global ones and the project's. The tools ask Jira whether the caller may browse a project before
 * asking the app about it, and keep only those scopes from the answer. The global ones are listed only for a project,
 * as the comment editor offers them on an issue. A template's text is read only once it is in that list, from the
 * route that gives it unfilled.
 */

interface Offered {
  project?: string;
  availableInProject?: boolean;
  templates: TemplateEntry[];
  hidden: number;
}

const refusal = (key: string) => `Project ${key} was not found, or you may not browse it.`;

/** The templates the app offers the caller, on their own or in a project they may browse. */
async function offeredTemplates(projectKey?: string): Promise<Offered> {
  const project = projectKey?.toUpperCase();
  if (project && !(await mayBrowse({ key: project }))) throw new Error(refusal(project));
  const query = project ? { projectKey: project } : {};
  const answer = asRecord(await callCannedResponses('/templates', query, 'The template list'));
  const listed = asArray(answer.templates).filter((entry) => project || !isGlobal(entry));
  const templates = listed.map((entry) => shapeEntry(entry, project))
    .filter((entry): entry is TemplateEntry => Boolean(entry));
  const availableInProject = project ? answer.shouldUserSeePlugin === true : undefined;
  return { project, availableInProject, templates, hidden: listed.length - templates.length };
}

export interface ListTemplatesArgs {
  projectKey?: string;
  search?: string;
  startAt?: number;
  maxResults?: number;
}

export async function listTemplates(args: ListTemplatesArgs) {
  const { projectKey, search, startAt = 0, maxResults = DEFAULT_TEMPLATES } = args;
  const offered = await offeredTemplates(projectKey);
  const wanted = search?.toLowerCase();
  const matching = offered.templates.filter((entry) => !wanted || entry.name.toLowerCase().includes(wanted));
  const page = matching.slice(startAt, startAt + maxResults);
  const nextStartAt = startAt + page.length < matching.length ? startAt + page.length : undefined;
  return defined({
    project: offered.project, availableInProject: offered.availableInProject, total: matching.length, startAt,
    templates: page, nextStartAt, templatesHidden: offered.hidden || undefined,
  });
}

/** The project a template is read in: the one given, or the one a project's template is kept to. */
function contextFor(template: string, projectKey?: string): string | undefined {
  const scope = template.slice(0, template.lastIndexOf(':'));
  const keptTo = scope.startsWith('PROJECT:') ? scope.slice('PROJECT:'.length) : undefined;
  const project = projectKey?.toUpperCase() ?? keptTo;
  if (keptTo && project !== keptTo) {
    throw new Error(`Template ${template} is kept to project ${keptTo}: give that project, or none.`);
  }
  if (scope === 'GENERAL' && !project) {
    throw new Error('A global template is offered only in a project: give the project it is used in.');
  }
  return project;
}

export async function getTemplate({ template, projectKey }: { template: string; projectKey?: string }) {
  const project = contextFor(template, projectKey);
  const entry = (await offeredTemplates(project)).templates.find((offered) => offered.template === template);
  if (!entry) {
    const where = project ? ` in ${project}` : '';
    throw new Error(`Template ${template} was not found, or it isn't offered to you${where}.`);
  }
  const query = defined({ template, projectKey: project });
  const content = asRecord(await callCannedResponses('/template/unrendered', query, `Template ${template}`));
  const name = entry.name || (typeof content.name === 'string' ? content.name.trim() : undefined);
  return defined({ ...entry, name, project, text: templateText(content.content) });
}
