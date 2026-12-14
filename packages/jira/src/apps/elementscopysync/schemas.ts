import { z } from 'zod';

const id = z.number().int().min(1);

export const copySyncToolSchemas = {
  getOperations: {
    query: z.string().trim().max(255).optional().describe('Only operations whose name contains this'),
  },
  getOperation: {
    operationId: id.describe('The operation\'s id, from elementscopysync_getOperations'),
  },
  getSynchronisations: {
    query: z.string().trim().max(255).optional().describe('Only synchronisations whose name contains this'),
  },
  getFieldMappings: {
    mappingId: id.optional().describe('Only this mapping, by id, as an operation or synchronisation names it'),
    kind: z.enum(['jira', 'confluence']).optional()
      .describe('Only Jira field mappings (jira), or only Confluence page mappings (confluence); both by default'),
  },
  getDataPanels: {},
};
