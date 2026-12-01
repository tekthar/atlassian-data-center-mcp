import { ProjectService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callBigTemplate } from './client.js';
import { SCOPES, type Scope } from './schemas.js';

/*
 * Templates are TemplateContextDTOs: id, name, description, fileName, templateType (WORD, EXCEL, MSPROJECT, CSV),
 * contextType (the BigPicture module it exports: PROJECT, GANTT, BOARD, RISK, RESOURCE, OBJECTIVES, CALENDAR,
 * SCOPE, REPORT, OVERVIEW, CHANGELOG, CRITICAL_PATH, TASK_TYPE), isEnabled, isGlobalDefault, valid, internal (one
 * BigTemplate ships), lastModifyTs and an imageBase64 preview, which is left out. A scope's id is "0" for global,
 * the Jira project's numeric id for a project (BigTemplate looks it up with ProjectManager.getProjectObj), and the
 * box id for a program. A project's list comes as { status, templates }, with status BT_OK, BT_NOT_FOUND,
 * BT_NOT_INITIALIZED or BT_INVALID_LICENSE.
 */

export interface ScopeTarget {
  scope: Scope;
  projectKey?: string;
  boxId?: string;
}

const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null)) as Partial<T>;

const isoTime = (value: unknown) => (typeof value === 'number' && value > 0 ? new Date(value).toISOString() : undefined);

/** The path and subject for a scope's templates; asks Jira for a project's id. */
export async function scopePath({ scope, projectKey, boxId }: ScopeTarget): Promise<{ path: string; subject: string }> {
  if (scope === 'global') return { path: '/global/0/templates', subject: 'Global templates' };
  if (scope === 'project') {
    if (!projectKey) throw new Error('scope project needs projectKey.');
    const projectId = asRecord(await ProjectService.getProject(projectKey)).id;
    return { path: `/project/${encodeURIComponent(String(projectId))}/templates`, subject: `Project ${projectKey}'s templates` };
  }
  if (!boxId) throw new Error('scope program needs boxId.');
  return { path: `/exportapi/program/${encodeURIComponent(boxId)}/templates`, subject: `Program ${boxId}'s templates` };
}

export function describeTemplate(value: unknown) {
  const template = asRecord(value);
  return defined({
    id: template.id,
    name: template.name,
    description: template.description || undefined,
    kind: template.templateType,
    module: template.contextType,
    enabled: template.isEnabled,
    globalDefault: template.isGlobalDefault || undefined,
    valid: template.valid,
    builtIn: template.internal || undefined,
    fileName: template.fileName,
    lastModified: isoTime(template.lastModifyTs),
  });
}

/** A scope's templates; a project's list carries BigTemplate's status, which is passed on unless it is BT_OK. */
export async function getTemplates(target: ScopeTarget) {
  const { path, subject } = await scopePath(target);
  const answer = await callBigTemplate<unknown>({ method: 'GET', url: path }, subject);
  const status = Array.isArray(answer) ? undefined : asRecord(answer).status;
  const templates = (Array.isArray(answer) ? answer : asArray(asRecord(answer).templates)).map(describeTemplate);
  return defined({ ...target, status: status === 'BT_OK' ? undefined : status, templates });
}

/** One template of a scope. */
export async function getTemplate(target: ScopeTarget & { templateId: number }) {
  const { path, subject } = await scopePath(target);
  const answer = await callBigTemplate<unknown>({ method: 'GET', url: `${path}/${target.templateId}` }, `Template ${target.templateId} in ${subject}`);
  return describeTemplate(answer);
}

const describeScopeConfig = (value: unknown) => {
  const config = asRecord(value);
  return defined({
    modules: asArray(config.contextTypeConfigs).map(asRecord).map(({ contextType, fileTypes }) => ({ module: contextType, fileTypes })),
    maxFileSizeBytes: config.maxFileSize,
  });
};

/** Which Jira projects BigTemplate is turned on for, and what each scope can hold templates for. */
export async function getConfiguration() {
  const [global, ...scopes] = await Promise.all([
    callBigTemplate<unknown>({ method: 'GET', url: '/configuration' }, 'BigTemplate\'s configuration'),
    ...SCOPES.map((scope) => callBigTemplate<unknown>({ method: 'GET', url: `/${scope}/config` }, `BigTemplate's ${scope} configuration`)),
  ]);
  const config = asRecord(global);
  return defined({
    enabledForAllProjects: config.isEnabledForAllCatalogs,
    enabledProjectIds: config.isEnabledForAllCatalogs ? undefined : asArray(config.catalogIds),
    scopes: Object.fromEntries(SCOPES.map((scope, index) => [scope, describeScopeConfig(scopes[index])])),
  });
}
