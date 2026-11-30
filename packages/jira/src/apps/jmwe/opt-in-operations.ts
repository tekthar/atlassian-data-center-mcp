import { asRecord } from '../../tools/context.js';
import { callJmwe } from './client.js';

/*
 * JMWE runs a scheduled action through GET /scheduled-actions/{actionId}/run, a GET that changes things: it
 * queues a manual run (ScheduledActionJobManager.createActionManualJobSchedule) and answers at once, while the
 * action works through its issues in the background. This is the only tool that calls that route. The run
 * route answers 200 for any id, so the action is read first, which answers 404 for an unknown one.
 */
export async function runScheduledAction(actionId: string) {
  const action = await callJmwe({ method: 'GET', url: '/scheduled-actions/{actionId}', path: { actionId } }, `Scheduled action ${actionId}`);
  await callJmwe({ method: 'GET', url: '/scheduled-actions/{actionId}/run', path: { actionId } }, `Scheduled action ${actionId}`);
  return { started: true, actionId, name: asRecord(action).name, followWith: 'jmwe_getScheduledActionStatus' };
}
