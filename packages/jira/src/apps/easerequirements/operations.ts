import { asArray, asRecord } from '../../tools/context.js';
import { mayBrowse } from '../browse-access.js';
import { browsableIssue } from '../issue-access.js';
import { callEaseRequirements } from './client.js';
import { DEFAULT_PROJECTS } from './schemas.js';
import { defined, idOf, text } from './shape.js';

/*
 * The app lists the projects it is on for that Jira lets the caller browse, and finds where an issue sits in the
 * trees of the projects the caller may browse. The tools still ask Jira about each project before naming it, and ask
 * the app only about an issue Jira's issue API shows the caller, by its id. Projects left out are counted.
 */

type Json = Record<string, unknown>;

/** Which of the projects Jira lets the caller browse, each asked once. */
async function browsable(keys: string[]): Promise<Set<string>> {
  const distinct = [...new Set(keys)];
  const answers = await Promise.all(distinct.map((key) => mayBrowse({ key })));
  return new Set(distinct.filter((_, index) => answers[index]));
}

export interface ListProjectsArgs { startAt?: number; maxResults?: number }

const projectOf = (project: Json) =>
  defined({ projectKey: text(project.prjKey)?.toUpperCase(), name: text(project.prjName), id: idOf(project.prjID) });

/** The projects easeRequirements is on for that the caller may browse, a page at a time. */
export async function listProjects({ startAt = 0, maxResults = DEFAULT_PROJECTS }: ListProjectsArgs) {
  const answer = await callEaseRequirements('/projects', undefined, 'The projects easeRequirements is on for');
  const projects = asArray(answer).map(asRecord).filter((project) => text(project.prjKey));
  const page = projects.slice(startAt, startAt + maxResults);
  const allowed = await browsable(page.map((project) => String(project.prjKey).toUpperCase()));
  const listed = page.filter((project) => allowed.has(String(project.prjKey).toUpperCase())).map(projectOf);
  const next = startAt + page.length < projects.length ? startAt + page.length : undefined;
  return defined({
    total: projects.length, startAt, projects: listed, projectsHidden: page.length - listed.length || undefined,
    nextStartAt: next,
  });
}

/** A tree's paths to the issue, from `{prjKey, path: [...]}`, or `{projectKey, path: "..."}` as the docs show. */
function treeOf(entry: Json) {
  const projectKey = (text(entry.prjKey) ?? text(entry.projectKey))?.toUpperCase();
  const paths = Array.isArray(entry.path) ? entry.path.map(text) : [text(entry.path)];
  return { projectKey, paths: paths.filter((path): path is string => Boolean(path)) };
}

/** Where an issue sits in the requirements trees of the projects the caller may browse. */
export async function getRequirementPaths({ issueKey }: { issueKey: string }) {
  const issue = await browsableIssue(issueKey);
  const answer = await callEaseRequirements('/issue/req-path/{jql}', { jql: `id = ${issue.id}` },
    `The requirement paths of ${issue.key}`);
  const entry = asArray(answer).map(asRecord)
    .find((item) => text(item.issueKey)?.toUpperCase() === issue.key) ?? {};
  const trees = asArray(entry.paths).map(asRecord).map(treeOf);
  const allowed = await browsable(trees.map((tree) => tree.projectKey ?? '').filter(Boolean));
  const listed = trees.filter((tree) => tree.projectKey && allowed.has(tree.projectKey));
  return defined({
    issueKey: issue.key, summary: issue.summary, trees: listed, treesHidden: trees.length - listed.length || undefined,
  });
}
