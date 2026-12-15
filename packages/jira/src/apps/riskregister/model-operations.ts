import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { isJiraAdministrator } from '../admin-access.js';
import { callRiskRegister } from './client.js';
import { contextOf, defined, shapeModel, text, type Entry } from './model-shape.js';

/*
 * The models are read from the routes the app's pages call. Each model is compared with the projects Jira lists for
 * the caller: see client.ts for what is shown.
 */

const NOT_SHOWN = (id: number) => `Risk model ${id} applies only to projects you can't browse, so it isn't shown.`;

async function browsableProjects(): Promise<Map<string, Entry>> {
  const projects = asArray(await ProjectService.getAllProjects()).map(asRecord);
  return new Map(projects.map((project) => [String(project.id), project]));
}

/** What the caller may see of a model's context: whether it is shown at all, and the projects to name. */
function visibleContext(model: Entry, browsable: Map<string, Entry>) {
  const { isDefault, projects } = contextOf(model);
  const seen = projects.map((project) => browsable.get(String(project.id))).filter((project): project is Entry => !!project);
  return {
    isDefault,
    inView: isDefault || seen.length > 0,
    projects: seen.map((project) => defined({ key: text(project.key), name: text(project.name) })),
    otherProjects: projects.length - seen.length,
  };
}

const describeContext = (context: ReturnType<typeof visibleContext>) => defined({
  default: context.isDefault || undefined,
  projects: context.projects.length ? context.projects : undefined,
  otherProjects: context.otherProjects || undefined,
});

export async function getRiskModels() {
  const [models, browsable] = await Promise.all([
    callRiskRegister({ method: 'GET', url: '/models' }, 'The risk models'), browsableProjects(),
  ]);
  const entries = asArray(models).map(asRecord).map((model) => ({ model, context: visibleContext(model, browsable) }));
  const admin = entries.some((entry) => !entry.context.inView) && await isJiraAdministrator();
  const shown = entries.filter((entry) => entry.context.inView || admin);
  const hidden = entries.length - shown.length;
  return defined({
    total: shown.length,
    models: shown.map(({ model, context }) => defined({
      id: model.id, name: text(model.name), ...describeContext(context), health: text(model.health)?.toLowerCase(),
    })),
    note: hidden ? `${hidden} more risk model(s) apply only to projects you can't browse, and aren't shown.` : undefined,
  });
}

async function modelById(modelId: number) {
  const model = asRecord(await callRiskRegister({ method: 'GET', url: `/models/${modelId}`, query: { expand: 'context' } }, `Risk model ${modelId}`));
  const context = visibleContext(model, await browsableProjects());
  if (!context.inView && !(await isJiraAdministrator())) throw new Error(NOT_SHOWN(modelId));
  return { id: model.id, name: text(model.name), ...describeContext(context), ...shapeModel(model) };
}

/** The model that scores a project's risks: its own, or else the default. */
export const relevantModel = (projectId: unknown): Promise<unknown> =>
  callRiskRegister({ method: 'GET', url: '/models/relevant', query: { project: projectId } }, 'The project\'s risk model');

async function modelForProject(projectKey: string) {
  const project = asRecord(await ProjectService.getProject(projectKey));
  const model = asRecord(await relevantModel(project.id));
  const { isDefault } = contextOf(model);
  return defined({
    id: model.id, name: text(model.name), default: isDefault || undefined, project: text(project.key), ...shapeModel(model),
  });
}

export async function getRiskModel({ modelId, projectKey }: { modelId?: number; projectKey?: string }) {
  if (modelId !== undefined && projectKey === undefined) return modelById(modelId);
  if (projectKey !== undefined && modelId === undefined) return modelForProject(projectKey.toUpperCase());
  throw new Error('Give either a modelId or a projectKey.');
}
