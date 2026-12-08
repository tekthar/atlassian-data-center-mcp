import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS } from '../permissions.js';
import { adminRequest, jiraReason } from './admin-requests.js';
import { asArray, asRecord, type JiraToolContext } from './context.js';
import { isRefusal, statusOf, textOrUndefined } from './workflow-operations.js';

/*
 * The schemes a project uses, read and chosen with the token: permission, notification, issue security and priority
 * schemes through the project's REST resources, and its workflow scheme for reading. The issue type screen scheme and
 * field configuration scheme are chosen on Jira's admin pages, by the elevated tools in this toolset.
 */

export const PROJECTS_TOOLSET = 'jira_admin_projects';

export const PROJECT_SCHEMES_CATALOG: ToolCatalog = {
  toolsets: {
    [PROJECTS_TOOLSET]: {
      description: 'The schemes a project uses (permissions, notifications, issue security, priorities, workflows, screens, field configurations), read and changed (Jira administrators; screens and field configurations are elevated)',
      default: false,
    },
  },
  tools: {
    jira_getProjectSchemes: { toolset: PROJECTS_TOOLSET, access: 'read' },
    jira_setProjectSchemes: { toolset: PROJECTS_TOOLSET, access: 'write', anyOfPermissions: JIRA_ADMIN_PERMISSIONS },
  },
};

type SchemeKind = 'permission' | 'notification' | 'issueSecurity' | 'priority';

/** Each kind's project resource, the list of all schemes and where that list keeps them. */
const KINDS: Record<SchemeKind, { project: string; list: string; key: string; label: string }> = {
  permission: { project: 'permissionscheme', list: '/api/2/permissionscheme', key: 'permissionSchemes', label: 'permission scheme' },
  notification: { project: 'notificationscheme', list: '/api/2/notificationscheme?maxResults=1000', key: 'values', label: 'notification scheme' },
  issueSecurity: { project: 'issuesecuritylevelscheme', list: '/api/2/issuesecurityschemes', key: 'issueSecuritySchemes', label: 'issue security scheme' },
  priority: { project: 'priorityscheme', list: '/api/2/priorityschemes?maxResults=1000', key: 'schemes', label: 'priority scheme' },
};

const named = (value: unknown) => {
  const scheme = asRecord(value);
  return { id: Number(scheme.id), name: String(scheme.name ?? ''), description: textOrUndefined(scheme.description) };
};

function explain(project: string, doing: string, error: unknown, outcome = 'Nothing was changed.'): unknown {
  const status = statusOf(error);
  if (isRefusal(error)) return new Error(`Jira refused to ${doing} of ${project} (${status}). Choosing a project's schemes needs a Jira administrator.`);
  if (status === 404) return new Error(`Jira has no project "${project}" (404), or you may not see it.`);
  if (status === 400) return new Error(`Jira didn't ${doing} of ${project}: ${jiraReason(error) ?? 'it gave no reason'}. ${outcome}`);
  return error;
}

const get = (url: string, explainError: (error: unknown) => unknown) => adminRequest({ method: 'GET', url }, explainError);

/** A project's scheme of one kind, or null when it has none (Jira answers 404 then). */
async function projectScheme(project: string, kind: SchemeKind) {
  try {
    return named(await get(`/api/2/project/${encodeURIComponent(project)}/${KINDS[kind].project}`, (error) => error));
  } catch (error) {
    if (statusOf(error) === 404 && kind !== 'permission' && kind !== 'priority') return null;
    throw explain(project, `read the ${KINDS[kind].label}`, error);
  }
}

export async function getProjectSchemes(project: string) {
  const [permission, notification, issueSecurity, priority, workflow] = await Promise.all([
    projectScheme(project, 'permission'), projectScheme(project, 'notification'), projectScheme(project, 'issueSecurity'), projectScheme(project, 'priority'),
    get(`/api/2/project/${encodeURIComponent(project)}/workflowscheme`, (error) => explain(project, 'read the workflow scheme', error)),
  ]);
  const scheme = asRecord(workflow);
  return {
    project,
    permissionScheme: permission,
    notificationScheme: notification,
    issueSecurityScheme: issueSecurity,
    priorityScheme: priority,
    workflowScheme: { ...named(scheme), defaultWorkflow: scheme.defaultWorkflow, issueTypeWorkflows: scheme.issueTypeMappings },
    more: 'The issue type screen scheme and field configuration scheme: jira_getProjectScreenAndFieldSchemes (elevated).',
  };
}

/** A scheme of the kind by id or exact name (case ignored). */
async function findScheme(kind: SchemeKind, idOrName: string | number) {
  const all = asArray(asRecord(await get(KINDS[kind].list, (error) => error))[KINDS[kind].key]).map(named);
  const found = all.find((scheme) => String(scheme.id) === String(idOrName)) ?? all.find((scheme) => scheme.name.toLowerCase() === String(idOrName).toLowerCase());
  if (!found) throw new Error(`Jira has no ${KINDS[kind].label} "${idOrName}". Its ${KINDS[kind].label}s: ${all.map((scheme) => `${scheme.name} (${scheme.id})`).join(', ') || 'none'}.`);
  return found;
}

export type ProjectSchemeChoice = Partial<Record<`${SchemeKind}Scheme`, string | number>>;

const FIELDS: Record<Exclude<SchemeKind, 'priority'>, string> = { permission: 'permissionScheme', notification: 'notificationScheme', issueSecurity: 'issueSecurityScheme' };

export async function setProjectSchemes(project: string, choice: ProjectSchemeChoice) {
  const kinds = (Object.keys(KINDS) as SchemeKind[]).filter((kind) => choice[`${kind}Scheme`] !== undefined);
  if (!kinds.length) throw new Error('Give at least one scheme to choose: permissionScheme, notificationScheme, issueSecurityScheme or priorityScheme.');
  const chosen = new Map(await Promise.all(kinds.map(async (kind) => [kind, await findScheme(kind, choice[`${kind}Scheme`] as string | number)] as const)));
  const body = Object.fromEntries([...chosen].filter(([kind]) => kind !== 'priority').map(([kind, scheme]) => [FIELDS[kind as keyof typeof FIELDS], scheme.id]));
  const where = `/api/2/project/${encodeURIComponent(project)}`;
  if (Object.keys(body).length) {
    await adminRequest({ method: 'PUT', url: where, body, mediaType: 'application/json' }, (error) => explain(project, 'change the schemes', error));
  }
  const priority = chosen.get('priority');
  if (priority) {
    const others = [...chosen.keys()].filter((kind) => kind !== 'priority').map((kind) => KINDS[kind].label);
    const outcome = others.length ? `The ${others.join(' and ')} change went through before it.` : undefined;
    await adminRequest({ method: 'PUT', url: `${where}/priorityscheme`, body: { id: priority.id }, mediaType: 'application/json' }, (error) => explain(project, 'change the priority scheme', error, outcome));
  }
  return { done: true, ...(await getProjectSchemes(project)) };
}

const projectKey = z.string().min(1).describe('The project\'s key, e.g. ACS');
const scheme = (label: string) => z.union([z.string().min(1), z.number().int()]).optional().describe(`The ${label} to use, by id or exact name`);

export const projectSchemeSchemas = {
  getProjectSchemes: { projectKey },
  setProjectSchemes: {
    projectKey,
    permissionScheme: scheme('permission scheme'),
    notificationScheme: scheme('notification scheme'),
    issueSecurityScheme: scheme('issue security scheme'),
    priorityScheme: scheme('priority scheme'),
  },
};

export function registerProjectSchemeTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jira_getProjectSchemes', {
    description: `The schemes a project uses on the ${context.instanceType}: permission, notification, issue security, priority and workflow schemes (with the workflow of each issue type). null means the project has none of that kind.`,
    inputSchema: z.object(projectSchemeSchemas.getProjectSchemes),
  }, async ({ projectKey: key }) => respond(() => getProjectSchemes(key), 'Error reading the project\'s schemes'));

  tools.registerTool('jira_setProjectSchemes', {
    description: `Choose a project's permission, notification, issue security or priority scheme on the ${context.instanceType}, by id or name; schemes not given stay as they are. Takes effect at once for everyone in the project. Jira refuses an issue security scheme change while issues hold security levels the new scheme lacks. The schemes are read back before the tool answers.`,
    inputSchema: z.object(projectSchemeSchemas.setProjectSchemes),
  }, async ({ projectKey: key, ...choice }) => respond(() => setProjectSchemes(key, choice), 'Error choosing the project\'s schemes'));
}
