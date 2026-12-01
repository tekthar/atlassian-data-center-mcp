import { z } from 'zod';
import { boxId } from '../bigpicture/schemas.js';

export const SCOPES = ['global', 'project', 'program'] as const;
export type Scope = typeof SCOPES[number];

const scope = {
  scope: z.enum(SCOPES)
    .describe('global: templates for every project and program (needs a Jira administrator); project: one Jira project\'s; program: one BigPicture program box\'s'),
  projectKey: z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as PROJ').optional()
    .describe('The Jira project, for scope project'),
  boxId: boxId.optional().describe('The program box, for scope program, from bigpicture_getBoxHierarchy'),
};

export const bigTemplateToolSchemas = {
  getTemplates: scope,
  getTemplate: {
    ...scope,
    templateId: z.number().int().positive().describe('The template id, from bigtemplate_getTemplates'),
  },
  getConfiguration: {},
};
