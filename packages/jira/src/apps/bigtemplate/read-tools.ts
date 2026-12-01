import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import * as templates from './operations.js';
import { bigTemplateToolSchemas as schemas } from './schemas.js';

export function registerBigTemplateReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('bigtemplate_getTemplates', {
    description: `List BigTemplate's document templates in the ${context.instanceType}: the Word, Excel, MS Project and CSV files BigPicture fills when it exports a module (Gantt, Board, Risks, Overview and so on) or an issue. For every project and program (global, which needs a Jira administrator), one Jira project, or one BigPicture program box. Each with its kind, the module it exports, and whether it is turned on there.`,
    inputSchema: z.object(schemas.getTemplates),
  }, async (target) => respond(() => templates.getTemplates(target), 'Error fetching BigTemplate templates'));

  tools.registerTool('bigtemplate_getTemplate', {
    description: `Get one BigTemplate document template in the ${context.instanceType}, by scope and id from bigtemplate_getTemplates: its name, kind, module, file name, whether it is turned on and the default, and when it changed.`,
    inputSchema: z.object(schemas.getTemplate),
  }, async (target) => respond(() => templates.getTemplate(target), 'Error fetching BigTemplate template'));

  tools.registerTool('bigtemplate_getConfiguration', {
    description: `Get BigTemplate's configuration in the ${context.instanceType}: which Jira projects it is turned on for, and which BigPicture modules and file types each scope (global, project, program) can have templates for.`,
    inputSchema: z.object(schemas.getConfiguration),
  }, async () => respond(() => templates.getConfiguration(), 'Error fetching BigTemplate configuration'));
}
