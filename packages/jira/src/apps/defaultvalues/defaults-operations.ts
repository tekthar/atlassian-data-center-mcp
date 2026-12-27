import { FieldService } from '../../jira-client/services/FieldService.js';
import { MypermissionsService } from '../../jira-client/services/MypermissionsService.js';
import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callCreateDefaults } from './client.js';
import { assignee, customFields, defined, list, named, text, type Names } from './values.js';

/*
 * Default Values gives any signed-in user the defaults of any project: its REST resource checks only its license. The
 * create screen shows them only to those who may create issues in the project, so the tool first asks Jira, as the
 * caller, for the project and their Create Issues permission there, and reads nothing from the app without it.
 */

const NO_DEFAULTS = 'Nothing is filled in: no Default Values scheme applies to this project, or its template for this issue type sets no field.';

async function requireCreateIssues(projectKey: string): Promise<{ id: string; key: string }> {
  const project = asRecord(await ProjectService.getProject(projectKey));
  const id = String(project.id);
  const key = text(project.key) ?? projectKey;
  const permissions = asRecord(asRecord(await MypermissionsService.getPermissions(undefined, undefined, undefined, id)).permissions);
  if (asRecord(permissions.CREATE_ISSUES).havePermission !== true) {
    throw new Error(`You may not create issues in ${key}, so its create screen's default values aren't shown. Default Values itself doesn't check this, but shows its defaults only on the create screen.`);
  }
  return { id, key };
}

/** Ids and names from a Jira list, when `needed`; an empty map when not, or when Jira refuses. */
async function namesOf(needed: boolean, load: () => Promise<unknown>): Promise<Names> {
  if (!needed) return new Map();
  try {
    return new Map(asArray(await load()).map(asRecord).map((entry) => [String(entry.id), String(entry.name)]));
  } catch {
    return new Map();
  }
}

/** The values the create screen fills in, from the app's answer. */
export function shapeCreateDefaults(value: unknown, versions: Names, components: Names, fields: Names) {
  const model = asRecord(value);
  return defined({
    summary: text(model.summary), description: text(model.description), environment: text(model.environment),
    dueDate: text(model.duedate), labels: list(model.labels),
    fixVersions: named(list(model.fixVersions), versions), affectsVersions: named(list(model.versions), versions),
    components: named(list(model.components), components), assignee: assignee(model.assignee ?? model.assignee2),
    securityLevel: text(model.security ?? model.securityLevel),
    originalEstimate: text(model.originalEsitmate ?? model.originalEstimate),
    remainingEstimate: text(model.remainingEsitmate ?? model.remainingEstimate),
    customFields: customFields(model.fieldid, model.fieldvalue, fields),
  });
}

export async function getCreateDefaults(projectKey: string, issueTypeId: string) {
  const project = await requireCreateIssues(projectKey);
  const answer = asRecord(await callCreateDefaults(project.id, issueTypeId));
  const [versions, components, fields] = await Promise.all([
    namesOf(Boolean(answer.fixVersions || answer.versions), () => ProjectService.getProjectVersions(project.id)),
    namesOf(Boolean(answer.components), () => ProjectService.getProjectComponents(project.id)),
    namesOf(Boolean(answer.fieldid), () => FieldService.getFields()),
  ]);
  const defaults = shapeCreateDefaults(answer, versions, components, fields);
  const found = Object.keys(defaults).length > 0;
  return defined({ projectKey: project.key, issueTypeId, defaults: found ? defaults : undefined, note: found ? undefined : NO_DEFAULTS });
}
