import { asArray, asRecord } from '../../tools/context.js';
import { callCmjApi } from './client.js';
import { defined, isoTime, text } from './shape.js';
import type { SNAPSHOT_TYPES } from './schemas.js';

/*
 * GET /snapshots answers { snapshotsMetadata: [...] } (GetSnapshotsMetadataResponse, from SnapshotService
 * .getSnapshotsMetadata), each with the snapshot's id, name, creationDate (epoch milliseconds), type, Jira version,
 * object and issue counts, status, what it includes, its projects and issue filter, and the app data it carries. It
 * also carries the instance's server id and license SEN, which the tools leave out. GET /deployments/{id} answers a
 * deployment operation's { id, status, reason }; CMJ keeps operations started through its API while they run.
 */

/** The include flags, in the words the tools give them. */
const INCLUDES: Record<string, string> = {
  includeAllFilters: 'all filters',
  includeAllBoards: 'all boards',
  includeAllDashboards: 'all dashboards',
  includeProjectFilters: 'project filters',
  includeProjectBoards: 'project boards',
  includeAllAutomationRules: 'all automation rules',
  includeProjectAutomationRules: 'project automation rules',
  includeGlobalAutomationRules: 'global automation rules',
  includeGlobalAppData: 'global app data',
  hasAttachmentFiles: 'attachment files',
  checkCustomFieldValues: 'custom fields used in issue values',
};

const sameKey = (a: unknown, b: string) => String(a ?? '').toUpperCase() === b.toUpperCase();
/** "ProjectWithIssues", "PROJECT_WITH_ISSUES" and "project with issues" are one type. */
const typeWords = (value: unknown) => String(value ?? '').toLowerCase().replace(/[^a-z]/g, '');

export interface SnapshotSearch {
  projectKey?: string;
  type?: typeof SNAPSHOT_TYPES[number];
  name?: string;
  limit?: number;
}

function shapeSnapshot(value: unknown) {
  const snapshot = asRecord(value);
  const includes = Object.entries(INCLUDES).filter(([flag]) => snapshot[flag] === true).map(([, words]) => words);
  const apps = asArray(snapshot.snapshotAppData).map((app) => text(asRecord(app).appId)).filter(Boolean);
  return defined({
    id: snapshot.id,
    name: text(snapshot.name),
    type: text(snapshot.type),
    status: text(snapshot.snapshotStatus),
    created: isoTime(snapshot.creationDate),
    jiraVersion: text(snapshot.jiraVersion),
    objects: snapshot.objectCount,
    issues: snapshot.issueCount,
    projects: asArray(snapshot.snapshotProjects).length ? asArray(snapshot.snapshotProjects) : undefined,
    issueFilter: text(snapshot.filter),
    includes: includes.length ? includes : undefined,
    apps: apps.length ? apps : undefined,
    recreatable: snapshot.isRecreatable,
  });
}

function matches(snapshot: Record<string, unknown>, { projectKey, type, name }: SnapshotSearch): boolean {
  if (projectKey && !asArray(snapshot.snapshotProjects).some((key) => sameKey(key, projectKey))) return false;
  if (type && typeWords(snapshot.type) !== typeWords(type)) return false;
  return !name || String(snapshot.name ?? '').toLowerCase().includes(name.toLowerCase());
}

/** CMJ's configuration snapshots, newest first, optionally only some. */
export async function getSnapshots(search: SnapshotSearch) {
  const answer = asRecord(await callCmjApi({ method: 'GET', url: '/snapshots' }, 'Snapshots'));
  const all = asArray(answer.snapshotsMetadata).map(asRecord);
  const found = all.filter((snapshot) => matches(snapshot, search))
    .sort((a, b) => Number(b.creationDate ?? 0) - Number(a.creationDate ?? 0));
  const limit = search.limit ?? 50;
  return defined({
    total: all.length,
    matching: found.length,
    snapshots: found.slice(0, limit).map(shapeSnapshot),
    more: found.length > limit ? true : undefined,
  });
}

/** A deployment operation's status: running, succeeded or failed, with the reason it failed. */
export async function getDeploymentStatus(deploymentId: number) {
  const answer = asRecord(await callCmjApi({
    method: 'GET', url: '/deployments/{id}', path: { id: deploymentId },
  }, `Deployment ${deploymentId}`));
  return defined({ id: answer.id ?? deploymentId, status: text(answer.status), reason: text(answer.reason) });
}
