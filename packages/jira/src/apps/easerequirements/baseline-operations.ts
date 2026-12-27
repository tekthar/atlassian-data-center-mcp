import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId } from '../browse-access.js';
import { issueIdOf, issuesShown } from '../issue-access.js';
import { displayNames } from '../people.js';
import { baselineIssue, baselineOf, fieldsLeftOut } from './baseline-shape.js';
import { callEaseRequirements } from './client.js';
import { DEFAULT_PAGE } from './schemas.js';
import { defined, idOf, text } from './shape.js';

/*
 * The app lists a project's baselines, and reads one, only for those Jira lets browse the project and its own baseline
 * permission lets in. It reads a baseline's issues as they were, without asking whether the caller may see each one
 * now, and a tree can hold issues of other projects. So the tools ask Jira about the project first, read a baseline
 * only once the project's list gives it, and show an issue of it only when Jira's search finds it for the caller,
 * counting the others.
 */

type Json = Record<string, unknown>;

/** The project's baselines, and how many the app gave for another project. */
async function projectBaselines(project: string) {
  const answer = await callEaseRequirements('/baselines/project/{prjKey}', { prjKey: project },
    `The baselines of ${project}`);
  const all = asArray(answer).map(asRecord);
  const baselines = all.filter((baseline) => text(baseline.prjKey)?.toUpperCase() === project);
  return { baselines, hidden: all.length - baselines.length };
}

const creators = (baselines: Json[]) => displayNames(baselines.map((baseline) => text(baseline.userId) ?? ''));

/** A project's baselines, newest as the app gives them, with who took each one. */
export async function listBaselines({ projectKey }: { projectKey: string }) {
  const project = projectKey.toUpperCase();
  await browsableProjectId(project);
  const { baselines, hidden } = await projectBaselines(project);
  const people = await creators(baselines);
  return defined({
    projectKey: project, baselines: baselines.map((baseline) => baselineOf(baseline, people)),
    baselinesHidden: hidden || undefined,
  });
}

export interface GetBaselineArgs { projectKey: string; baselineId: string; startAt?: number; maxResults?: number }

/** A baseline of the project and the issues it froze, with their fields as they were, a page at a time. */
export async function getBaseline({ projectKey, baselineId, startAt = 0, maxResults = DEFAULT_PAGE }: GetBaselineArgs) {
  const project = projectKey.toUpperCase();
  await browsableProjectId(project);
  const listed = (await projectBaselines(project)).baselines.find((baseline) => idOf(baseline.id) === baselineId);
  if (!listed) {
    throw new Error(`Project ${project} has no baseline ${baselineId} you may see; `
      + 'list them with easereq_listBaselines.');
  }
  const content = asRecord(await callEaseRequirements('/baseline/{id}', { id: baselineId }, `Baseline ${baselineId}`));
  const issues = asArray(content.issues).map(asRecord);
  const page = issues.slice(startAt, startAt + maxResults);
  const [shown, people] = await Promise.all([issuesShown(page.map((issue) => issue.id)), creators([listed])]);
  const items = page.flatMap((issue) => baselineIssue(issue, shown));
  const next = startAt + page.length < issues.length ? startAt + page.length : undefined;
  const leftOut = fieldsLeftOut(page.filter((issue) => shown.has(issueIdOf(issue.id) ?? '')));
  return defined({
    projectKey: project, ...baselineOf(listed, people), total: issues.length, startAt, issues: items,
    issuesHidden: page.length - items.length || undefined, nextStartAt: next,
    fieldsLeftOut: leftOut.length ? leftOut : undefined,
  });
}
