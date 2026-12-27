import { asArray, asRecord } from '../../tools/context.js';
import { callBackbone } from './client.js';
import { defined, shapeSynchronization, text } from './shape.js';

/*
 * GET /integrations lists synchronizations, all of them for a Jira administrator or a project's with `projectKey`,
 * which project administrators must give. GET /integrations/{key} adds the status and each side's settings, and
 * GET /integrations/{key}/conflicts validates the configuration against both Jiras and lists what is wrong.
 */

/** The synchronizations Backbone keeps, every one or a project's, as JaxbIntegration gives them. */
export async function listSynchronizations(projectKey?: string): Promise<Record<string, unknown>[]> {
  const subject = projectKey ? `Project ${projectKey.toUpperCase()}'s synchronizations` : 'Backbone\'s synchronizations';
  const answer = await callBackbone({ method: 'GET', url: '/integrations', query: { projectKey: projectKey?.toUpperCase() } }, subject);
  return asArray(answer).map(asRecord);
}

/** One synchronization as Backbone gives it, status and settings included. */
export const readSynchronization = async (synchronizationKey: string): Promise<Record<string, unknown>> => asRecord(await callBackbone({
  method: 'GET', url: '/integrations/{integrationKey}', path: { integrationKey: synchronizationKey },
}, `Synchronization ${synchronizationKey}`));

export async function getSynchronizations(projectKey?: string) {
  const synchronizations = (await listSynchronizations(projectKey)).map((sync) => shapeSynchronization(sync));
  return { total: synchronizations.length, synchronizations };
}

export async function getSynchronization(synchronizationKey: string) {
  return shapeSynchronization(await readSynchronization(synchronizationKey), true);
}

/** MessageCollection.PathMessage: the level, where in the configuration, and what is wrong. */
export async function getConflicts(synchronizationKey: string) {
  const answer = await callBackbone({
    method: 'GET', url: '/integrations/{integrationKey}/conflicts', path: { integrationKey: synchronizationKey },
  }, `Synchronization ${synchronizationKey}`);
  const conflicts = asArray(answer).map(asRecord).map((conflict) => defined({
    level: text(conflict.level), path: text(conflict.path), message: text(conflict.message),
  }));
  return { synchronizationKey, total: conflicts.length, conflicts };
}
