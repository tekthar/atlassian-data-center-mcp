import { inflateSync } from 'node:zlib';
import { ProjectService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId } from '../browse-access.js';
import { MAX_MILESTONES } from './schemas.js';
import { defined, milestoneOf, positive } from './shape.js';

/*
 * Planyway keeps a project's milestones in the project's `pwMilestone` property as `{"v1": text}`, the text being the
 * milestones' JSON list deflated and base64-encoded, as the app's own code reads and writes it. Jira gives the
 * property only to someone who may browse the project, and the tools ask that first. The list is unpacked to at most
 * 1 MB, as the app does.
 */
const PROPERTY = 'pwMilestone';
const MAX_UNPACKED = 1048576;

/** The project's milestones as Planyway stored them; an empty list when it has none. */
async function storedMilestones(projectId: string, projectKey: string): Promise<unknown[]> {
  let value: unknown;
  try {
    value = asRecord(await ProjectService.getProperty5(PROPERTY, projectId)).value;
  } catch (error) {
    if (asRecord(error).status === 404) return [];
    throw error;
  }
  const packed = asRecord(value).v1;
  if (typeof packed !== 'string') return [];
  try {
    const unpacked = inflateSync(Buffer.from(packed, 'base64'), { maxOutputLength: MAX_UNPACKED });
    return asArray(JSON.parse(unpacked.toString('utf8')));
  } catch {
    throw new Error(`Planyway's milestones for project ${projectKey} couldn't be read: `
      + 'they aren\'t stored as expected.');
  }
}

export async function listProjectMilestones(args: { projectKey: string }) {
  const projectKey = args.projectKey.toUpperCase();
  const projectId = await browsableProjectId(projectKey);
  const stored = await storedMilestones(projectId, projectKey);
  const milestones = stored.map(milestoneOf).filter((milestone) => milestone.name || milestone.date)
    .sort((left, right) => String(left.date ?? '').localeCompare(String(right.date ?? '')));
  return defined({
    projectKey, total: milestones.length, milestones: milestones.slice(0, MAX_MILESTONES),
    milestonesNotListed: positive(milestones.length - MAX_MILESTONES),
  });
}
