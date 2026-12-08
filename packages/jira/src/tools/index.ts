import { mergeToolCatalogs, type PolicyRegistrar, type ToolCatalog } from '@mcp-dc/common';
import type { JiraToolContext } from './context.js';
import { AGILE_CATALOG, registerAgileTools } from './agile.js';
import { ANALYTICS_CATALOG, registerAnalyticsTools } from './analytics.js';
import { FIELD_ADMIN_CATALOG, registerFieldAdminTools } from './field-admin.js';
import { FIELDS_PROJECTS_CATALOG, registerFieldsProjectsTools } from './fields-projects.js';
import { ISSUE_CONSTANTS_CATALOG, registerIssueConstantTools } from './issue-constants.js';
import { ISSUE_MANAGEMENT_CATALOG, registerIssueManagementTools } from './issue-management.js';
import { PROJECT_SCHEMES_CATALOG, registerProjectSchemeTools } from './project-schemes.js';
import { SCREENS_CATALOG, registerScreenTools } from './screens.js';
import { SERVICE_DESK_CATALOG, registerServiceDeskTools } from './service-desk.js';
import { SERVICE_DESK_REQUESTS_CATALOG, registerServiceDeskRequestTools } from './service-desk-requests.js';
import { USER_DIRECTORY_CATALOG, registerUserDirectoryTools } from './user-directory.js';
import { USERS_CATALOG, registerUserTools } from './users.js';
import { WORKFLOW_EDITOR_CATALOG, registerWorkflowEditorTools } from './workflow-editor.js';
import { WORKFLOWS_CATALOG, registerWorkflowsTools } from './workflows.js';
import { WORKLOG_LINKS_CATALOG, registerWorklogLinksTools } from './worklog-links.js';

interface JiraToolModule {
  catalog: ToolCatalog;
  register: (tools: PolicyRegistrar, context: JiraToolContext) => void;
}

/** Tool modules beyond the core tools in index.ts, each with its own catalog fragment. */
const MODULES: JiraToolModule[] = [
  { catalog: ISSUE_MANAGEMENT_CATALOG, register: registerIssueManagementTools },
  { catalog: USERS_CATALOG, register: registerUserTools },
  { catalog: USER_DIRECTORY_CATALOG, register: registerUserDirectoryTools },
  { catalog: FIELDS_PROJECTS_CATALOG, register: registerFieldsProjectsTools },
  { catalog: WORKFLOWS_CATALOG, register: registerWorkflowsTools },
  { catalog: WORKFLOW_EDITOR_CATALOG, register: registerWorkflowEditorTools },
  { catalog: FIELD_ADMIN_CATALOG, register: registerFieldAdminTools },
  { catalog: SCREENS_CATALOG, register: registerScreenTools },
  { catalog: ISSUE_CONSTANTS_CATALOG, register: registerIssueConstantTools },
  { catalog: PROJECT_SCHEMES_CATALOG, register: registerProjectSchemeTools },
  { catalog: AGILE_CATALOG, register: registerAgileTools },
  { catalog: WORKLOG_LINKS_CATALOG, register: registerWorklogLinksTools },
  { catalog: SERVICE_DESK_CATALOG, register: registerServiceDeskTools },
  { catalog: SERVICE_DESK_REQUESTS_CATALOG, register: registerServiceDeskRequestTools },
  { catalog: ANALYTICS_CATALOG, register: registerAnalyticsTools },
];

export const JIRA_MODULES_CATALOG = mergeToolCatalogs(...MODULES.map((module) => module.catalog));

export function registerJiraModuleTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  for (const module of MODULES) {
    module.register(tools, context);
  }
}
