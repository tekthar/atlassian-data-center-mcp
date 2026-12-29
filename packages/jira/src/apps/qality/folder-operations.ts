import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId } from '../browse-access.js';
import { issuesShown } from '../issue-access.js';
import { callQality } from './client.js';
import { LISTED_TEST_CASES } from './schemas.js';
import { byPosition, count, defined, folderSummaryOf, idOf, nonEmpty, positive, type Json } from './shape.js';

/*
 * The app keeps its folders to the projects the caller may browse, across all of them. The tools ask Jira first
 * whether the caller may browse the project and keep only that project's folders; a folder read by id must belong to
 * it. A folder's test cases are named only when Jira's search finds them for the caller; the rest are counted.
 */
interface Project { key: string; id: string }

const byName = (left: Json, right: Json) => String(left.name ?? '').localeCompare(String(right.name ?? ''));

/** A folder's test cases in the app's order, the first LISTED_TEST_CASES named as Jira's search shows them. */
async function folderTestCasesOf(folder: Json) {
  const rows = asArray(folder.testCases).map(asRecord).sort(byPosition);
  const listed = rows.slice(0, LISTED_TEST_CASES);
  const shown = await issuesShown(listed.map((row) => row.testCaseId));
  const issues = listed.map((row) => shown.get(idOf(row.testCaseId) ?? '')).filter((issue) => issue !== undefined);
  return {
    testCases: nonEmpty(issues.map((issue) => defined({ key: issue.key, summary: issue.summary }))),
    testCasesHidden: positive(listed.length - issues.length), testCasesNotListed: positive(rows.length - listed.length),
  };
}

async function folderOf(project: Project, folderId: number) {
  const folder = asRecord(await callQality('/folders/{folderId}', { path: { folderId } }, `folder ${folderId}`,
    'it may not exist, or you may not browse its project'));
  if (count(folder.id) !== folderId || idOf(folder.projectId) !== project.id) {
    throw new Error(`No folder ${folderId} belongs to ${project.key}. List them with qality_listFolders.`);
  }
  const subfolders = asArray(folder.subfolders).map(asRecord);
  const kept = subfolders.filter((row) => idOf(row.projectId) === project.id).sort(byName);
  return defined({
    projectKey: project.key, ...folderSummaryOf(folder), parentId: count(folder.parentId),
    folders: nonEmpty(kept.map(folderSummaryOf)), foldersHidden: positive(subfolders.length - kept.length),
    ...(await folderTestCasesOf(folder)),
  });
}

export async function listFolders({ projectKey, folderId }: { projectKey: string; folderId?: number }) {
  const project = { key: projectKey.toUpperCase(), id: await browsableProjectId(projectKey) };
  if (folderId !== undefined) return folderOf(project, folderId);
  const rows = asArray(await callQality('/folders', {}, `the folders of ${project.key}`)).map(asRecord);
  const kept = rows.filter((row) => idOf(row.projectId) === project.id).sort(byName);
  return { projectKey: project.key, folders: kept.map(folderSummaryOf) };
}
