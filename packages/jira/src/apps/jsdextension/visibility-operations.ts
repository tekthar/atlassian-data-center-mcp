import { asArray, asRecord } from '../../tools/context.js';
import { callJsdExtension } from './client.js';
import { defined, listOrNothing, nameOf, projectIdOf, rowsOf } from './shape.js';

/*
 * Visibility rules are rows of the app's own table (Visibility, written out by Gson): `groups`, `projectId`,
 * `serviceDeskId`, an `id`, and for a request type rule `requestTypesIds`. GET /visibility/requesttype with
 * withDetails adds `additionalData.requestTypes` (the request types those ids resolve to) and `projectName`.
 * GET /visibility/servicedesk lists every portal's rule. GET /visibility/sla/{projectId} answers SLAVisibility beans:
 * `slaName`, `slaCustomFieldId`, `groups` and `showOnMyRequestsList`. Each handler only queries its table.
 */

const requestTypesOf = (row: Record<string, unknown>) => {
  const named = asArray(asRecord(row.additionalData).requestTypes).map(nameOf);
  return listOrNothing(named.length ? named : asArray(row.requestTypesIds));
};

/** Which groups each request type of a service desk is restricted to on the customer portal. */
export async function getRequestTypeVisibility(projectKey: string) {
  const projectId = await projectIdOf(projectKey);
  const rows = rowsOf(await callJsdExtension({
    method: 'GET', url: '/visibility/requesttype', query: { projectId, withDetails: true },
  }, `Project ${projectKey}`));
  return defined({
    projectKey,
    rules: rows.map((row) => defined({
      id: row.id,
      requestTypes: requestTypesOf(row),
      requestTypeIds: listOrNothing(asArray(row.requestTypesIds)),
      groups: listOrNothing(asArray(row.groups)),
    })),
    note: rows.length ? undefined : 'Extension for JSM restricts none of this service desk\'s request types.',
  });
}

/** Which groups each customer portal is restricted to, for one service desk or all that have a rule. */
export async function getPortalVisibility(projectKey?: string) {
  const projectId = projectKey ? Number(await projectIdOf(projectKey)) : undefined;
  const rows = rowsOf(await callJsdExtension({ method: 'GET', url: '/visibility/servicedesk' }, 'Portal visibility'))
    .filter((row) => projectId === undefined || Number(row.projectId) === projectId);
  return defined({
    projectKey,
    rules: rows.map((row) => defined({
      id: row.id, projectId: row.projectId, serviceDeskId: row.serviceDeskId, groups: listOrNothing(asArray(row.groups)),
    })),
    note: rows.length ? undefined : 'Extension for JSM restricts no customer portal here.',
  });
}

/** Which SLAs customers in which groups see on a service desk's requests, and whether My Requests shows them. */
export async function getSlaVisibility(projectKey: string) {
  const projectId = await projectIdOf(projectKey);
  const rows = rowsOf(await callJsdExtension({
    method: 'GET', url: '/visibility/sla/{projectId}', path: { projectId },
  }, `Project ${projectKey}`));
  return defined({
    projectKey,
    slas: rows.map((row) => defined({
      id: row.id,
      sla: row.slaName,
      slaFieldId: row.slaCustomFieldId,
      groups: listOrNothing(asArray(row.groups)),
      showOnMyRequests: row.showOnMyRequestsList,
    })),
    note: rows.length ? undefined : 'Extension for JSM shows customers none of this service desk\'s SLAs.',
  });
}
