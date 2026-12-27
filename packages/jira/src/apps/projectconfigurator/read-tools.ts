import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { listExportSettings, listHistory, listImportSettings } from './operations.js';
import { projectConfiguratorToolSchemas as schemas } from './schemas.js';

const APP = 'Project Configurator for Jira';
const ADMINS = 'Project Configurator answers system administrators only.';
const READS = 'Nothing is exported, imported or simulated, and no setting is changed.';

export function registerProjectConfiguratorReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('projectconfigurator_listHistory', {
    description: `Read the history of the configuration exports and imports ${APP} ran in the ${context.instanceType}, newest first, a page at a time: each run's id and task id, when it ran (server time), what it was (a configuration or complete export or import), its result, who ran it (display name), and the kinds of files it kept, such as a summary, the exported file or an import trace. Files' paths on the server are left out. ${ADMINS} ${READS}`,
    inputSchema: z.object(schemas.listHistory),
  }, async (args) => respond(() => listHistory(args), 'Error reading Project Configurator\'s history'));

  tools.registerTool('projectconfigurator_listExportSettings', {
    description: `List the export settings saved in ${APP} in the ${context.instanceType} for reuse: each setting's id, name, the projects it exports, its scope, the file name it exports to, and how it treats unused custom fields, attachments, users, groups, filters, dashboards and agile boards. Optionally only settings whose name contains some text. Projects Jira doesn't list for you are counted in projectsHidden, without naming them. ${ADMINS} ${READS}`,
    inputSchema: z.object(schemas.listExportSettings),
  }, async (args) => respond(() => listExportSettings(args), 'Error listing Project Configurator\'s export settings'));

  tools.registerTool('projectconfigurator_listImportSettings', {
    description: `List the import settings saved in ${APP} in the ${context.instanceType} for reuse: each setting's id, name, import mode and upload type, whether it only simulates, and whether it creates extra projects, uses smart custom field contexts, publishes workflow drafts, skips loading some objects or accepts data from another Jira version. Whether attachments come from a folder on the server is said, but the folder is not named. Optionally only settings whose name contains some text. ${ADMINS} ${READS}`,
    inputSchema: z.object(schemas.listImportSettings),
  }, async (args) => respond(() => listImportSettings(args), 'Error listing Project Configurator\'s import settings'));
}
