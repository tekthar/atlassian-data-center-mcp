import { adminRequest } from './admin-requests.js';
import { asArray, asRecord } from './context.js';
import { textOrUndefined } from './workflow-operations.js';

/*
 * Statuses, resolutions and priorities, as Jira's REST API lists them to anyone signed in. It leaves out statuses that
 * no workflow uses yet. Jira's REST API can't add, change or delete them; the elevated tools do that on Jira's admin
 * pages and read the result back.
 */

export type ConstantKind = 'status' | 'resolution' | 'priority';

export const CONSTANT_KINDS = ['status', 'resolution', 'priority'] as const;

export interface IssueConstant {
  id: string;
  name: string;
  description?: string;
  /** A status's category: To Do, In Progress or Done. */
  category?: string;
  /** A priority's icon. */
  iconUrl?: string;
  /** A priority's colour, e.g. #ff7452. */
  color?: string;
}

const PATHS: Record<ConstantKind, string> = { status: '/api/2/status', resolution: '/api/2/resolution', priority: '/api/2/priority' };

function shape(kind: ConstantKind, value: unknown): IssueConstant {
  const item = asRecord(value);
  return {
    id: String(item.id),
    name: String(item.name ?? ''),
    description: textOrUndefined(item.description),
    category: kind === 'status' ? textOrUndefined(asRecord(item.statusCategory).name) : undefined,
    iconUrl: kind === 'priority' ? textOrUndefined(item.iconUrl) : undefined,
    color: kind === 'priority' ? textOrUndefined(item.statusColor) : undefined,
  };
}

export async function getIssueConstants(kind: ConstantKind): Promise<IssueConstant[]> {
  const items = await adminRequest({ method: 'GET', url: PATHS[kind] }, (error) => error);
  return asArray(items).map((item) => shape(kind, item));
}

/** One by id, or by its exact name; names are compared without case, as Jira does. */
export async function findIssueConstant(kind: ConstantKind, idOrName: string, all?: IssueConstant[]): Promise<IssueConstant | undefined> {
  all ??= await getIssueConstants(kind);
  return all.find((item) => item.id === idOrName) ?? all.find((item) => item.name.toLowerCase() === idOrName.toLowerCase());
}

export async function requireIssueConstant(kind: ConstantKind, idOrName: string, all?: IssueConstant[]): Promise<IssueConstant> {
  const found = await findIssueConstant(kind, idOrName, all);
  if (!found) throw new Error(`Jira has no ${kind} "${idOrName}". jira_getIssueConstants lists them.`);
  return found;
}
