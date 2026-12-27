import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getTemplate, listTemplates } from './operations.js';
import { easyTemplatesToolSchemas as schemas } from './schemas.js';

const SHOWN = 'Only templates open to all projects or kept to a project you may browse. '
  + 'People are named by display name only.';

export function registerEasyTemplatesReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('easytemplates_listTemplates', {
    description: `List the Easy Templates issue templates in the ${context.instanceType}, a page at a time, optionally those offered in one project or by name: each template's id, name, issue type, how many issues it creates, the projects it is offered in, the issue types it is the default for, its variables, who created it and when it was last used. ${SHOWN} easytemplates_getTemplate reads one with its issues.`,
    inputSchema: z.object(schemas.listTemplates),
  }, async (args) => respond(() => listTemplates(args), 'Error listing Easy Templates templates'));

  tools.registerTool('easytemplates_getTemplate', {
    description: `Read an Easy Templates issue template in the ${context.instanceType} by id: what easytemplates_listTemplates gives, the variables it asks for when used with their types, options and defaults, and the tree of issues it creates, a page at a time, each with its summary, issue type, project and the field values it fills in, named as Jira names the fields. ${SHOWN} Issues created in a project you may not browse are left out and counted, as are fields that point at other issues or projects.`,
    inputSchema: z.object(schemas.getTemplate),
  }, async (args) => respond(() => getTemplate(args), 'Error reading the Easy Templates template'));
}
