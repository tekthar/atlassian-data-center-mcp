import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getTemplate, listTemplates } from './operations.js';
import { cannedResponsesToolSchemas as schemas } from './schemas.js';

export function registerCannedResponsesReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('cannedresponses_listTemplates', {
    description: `List the Canned Responses Pro reply templates offered to you in the ${context.instanceType}: your own personal templates, and with a project you may browse, the global templates and the project's own, as its comment editor offers them there. Each template is named by its scope and id, such as "USER:4", "GENERAL:7" or "PROJECT:SUP:12", with its name. availableInProject tells whether the app offers templates to you in that project at all; templatesHidden counts templates of other scopes that are left out.`,
    inputSchema: z.object(schemas.listTemplates),
  }, async (args) => respond(() => listTemplates(args), 'Error listing Canned Responses templates'));

  tools.registerTool('cannedresponses_getTemplate', {
    description: `Read a Canned Responses Pro reply template's text in the ${context.instanceType}, one cannedresponses_listTemplates lists for you: its name, scope and text, in Jira wiki markup with the macros the app fills in when it is used, such as $reporterName$ or $issueKey$, as written. A global template is read in a project you may browse, and a project's template in its own project. Only reads; it never adds the template to a comment.`,
    inputSchema: z.object(schemas.getTemplate),
  }, async (args) => respond(() => getTemplate(args), 'Error reading Canned Responses template'));
}
