import { adminRequest } from '../tools/admin-requests.js';
import { asRecord } from '../tools/context.js';
import { statusOf } from '../tools/workflow-operations.js';
import type { HtmlForm } from './html.js';
import { optionsOf, optionValue, type AdminPages } from './pages.js';

/*
 * The issue type screen scheme and the field configuration scheme a project uses, which only the project's admin
 * pages show and change. Its other schemes go through the REST API with the token (tools/project-schemes.ts).
 */

type Target = string | number;

export interface ProjectFieldSchemes {
  issueTypeScreenScheme?: Target;
  /** "default" (or -1) is the system default field configuration. */
  fieldConfigurationScheme?: Target;
}

const PAGES = {
  issueTypeScreenScheme: ['SelectIssueTypeScreenScheme', /SelectIssueTypeScreenScheme\.jspa/, 'issue type screen scheme'],
  fieldConfigurationScheme: ['SelectFieldLayoutScheme', /SelectFieldLayoutScheme\.jspa/, 'field configuration scheme'],
} as const;

type Kind = keyof typeof PAGES;

function chosen(form: HtmlForm) {
  const option = optionsOf(form, 'schemeId').find((item) => item.value === form.values.schemeId);
  return option ? { id: option.value === '' ? null : Number(option.value), name: option.label } : null;
}

export class ProjectSchemeAdmin {
  /** Pages under /secure/project/. */
  constructor(private readonly pages: AdminPages) {}

  private async projectId(projectKey: string): Promise<number> {
    const project = asRecord(await adminRequest({ method: 'GET', url: `/api/2/project/${encodeURIComponent(projectKey)}` }, (error) =>
      (statusOf(error) === 404 ? new Error(`Jira has no project "${projectKey}", or you may not see it.`) : error)));
    return Number(project.id);
  }

  private form(kind: Kind, projectId: number) {
    const [page, action, what] = PAGES[kind];
    return this.pages.form(`${page}!default.jspa?projectId=${projectId}`, action, what);
  }

  async get(projectKey: string) {
    const id = await this.projectId(projectKey);
    const [screens, fields] = await Promise.all([this.form('issueTypeScreenScheme', id), this.form('fieldConfigurationScheme', id)]);
    return {
      project: projectKey,
      issueTypeScreenScheme: chosen(screens),
      fieldConfigurationScheme: chosen(fields),
      offered: { issueTypeScreenSchemes: optionsOf(screens, 'schemeId'), fieldConfigurationSchemes: optionsOf(fields, 'schemeId') },
    };
  }

  async set(projectKey: string, wanted: ProjectFieldSchemes) {
    if (wanted.issueTypeScreenScheme === undefined && wanted.fieldConfigurationScheme === undefined) {
      throw new Error('Give issueTypeScreenScheme, fieldConfigurationScheme or both.');
    }
    const id = await this.projectId(projectKey);
    for (const kind of Object.keys(PAGES) as Kind[]) {
      const target = wanted[kind];
      if (target === undefined) continue;
      const form = await this.form(kind, id);
      const option = kind === 'fieldConfigurationScheme' && ['default', '-1'].includes(String(target).toLowerCase()) ? '' : target;
      await this.pages.submit(form, { schemeId: optionValue(form, 'schemeId', option, PAGES[kind][2]) }, `choose the ${PAGES[kind][2]} of ${projectKey}`);
    }
    const after = await this.get(projectKey);
    return { done: true, project: after.project, issueTypeScreenScheme: after.issueTypeScreenScheme, fieldConfigurationScheme: after.fieldConfigurationScheme };
  }

  /**
   * Chooses the workflow scheme of a project with no issues. With issues, Jira moves each one to its new workflow in a
   * background task, mapping statuses on the way; that stays on Jira's own page.
   */
  async setWorkflowScheme(projectKey: string, scheme: Target) {
    const id = await this.projectId(projectKey);
    await refuseWithIssues(projectKey);
    const form = await this.pages.form(`SelectProjectWorkflowScheme!default.jspa?projectId=${id}`, /SelectProjectWorkflowSchemeStep2!default/, 'workflow scheme');
    const option = ['default', '-1'].includes(String(scheme).toLowerCase()) ? '' : scheme;
    const doing = `choose the workflow scheme of ${projectKey}`;
    const confirm = await this.pages.step(form, { schemeId: optionValue(form, 'schemeId', option, 'workflow scheme') }, /SelectProjectWorkflowSchemeStep2\.jspa/, doing);
    if (confirm.fields.length) throw new Error(`Jira asks how to move ${projectKey}'s issues to the new workflows, so it has issues. ${ON_JIRA_PAGE}`);
    await this.pages.submit(confirm, {}, doing);
    const after = asRecord(await adminRequest({ method: 'GET', url: `/api/2/project/${encodeURIComponent(projectKey)}/workflowscheme` }, (error) => error));
    return { done: true, project: projectKey, workflowScheme: { id: after.id ?? null, name: after.name, defaultWorkflow: after.defaultWorkflow, issueTypeWorkflows: after.issueTypeMappings } };
  }
}

const ON_JIRA_PAGE = 'Moving issues to another workflow takes Jira\'s own page: Project settings > Workflows > Switch scheme. Nothing was changed.';

async function refuseWithIssues(projectKey: string): Promise<void> {
  const found = asRecord(await adminRequest({ method: 'GET', url: '/api/2/search', query: { jql: `project = "${projectKey}"`, maxResults: 0, fields: 'key' } }, (error) => error));
  const total = Number(found.total ?? 0);
  if (total > 0) throw new Error(`${projectKey} has ${total} issue${total === 1 ? '' : 's'}, and Jira would move each to the new workflows. ${ON_JIRA_PAGE}`);
}
