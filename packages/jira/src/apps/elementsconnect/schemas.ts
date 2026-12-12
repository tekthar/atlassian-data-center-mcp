import { z } from 'zod';

export const MAX_OPTIONS = 100;
export const VIEWS = ['VIEW', 'NAVIGATOR', 'EXPORT', 'REST'] as const;

const fieldId = z.string().trim().regex(/^(customfield_)?\d+$/, 'A custom field id such as customfield_10100')
  .describe('The connected field\'s id, such as customfield_10100, from elementsconnect_getConnectedFields');
const issueKey = z.string().trim().min(1).max(255).describe('The issue\'s key, such as SUP-12, or its id');

export const elementsConnectToolSchemas = {
  getConnectedFields: {
    query: z.string().trim().max(255).optional().describe('Only fields whose name contains this'),
  },
  getFieldValue: {
    issueKey,
    fieldId,
    view: z.enum(VIEWS).optional().describe('Which of the field\'s templates to render the values with: VIEW, as on the issue (default); NAVIGATOR, as in the issue navigator\'s column; EXPORT, as in an XML export; or REST, the view an administrator may set up for API calls'),
  },
  searchFieldOptions: {
    fieldId,
    issueKey: issueKey.optional().describe('The issue being edited, such as SUP-12; its other fields feed the query. Needs permission to edit or transition it'),
    projectKey: z.string().trim().min(1).max(255).optional()
      .describe('The project an issue is being created in, when there is no issue yet. Needs permission to browse it'),
    issueTypeId: z.string().trim().regex(/^\d+$/).optional().describe('The type of the issue being created, by id, with projectKey'),
    search: z.string().max(255).optional().describe('Only options matching this, as typed into the field'),
    parentValues: z.record(z.string().regex(/^customfield_\d+$|^[a-z]+$/), z.array(z.string().max(255)).max(50)).optional()
      .describe('Values of the fields this field depends on, by field id, such as {"customfield_10100": ["FR"]}, when they differ from the issue\'s'),
    forSearch: z.boolean().optional().describe('Give the options offered when searching issues by this field, rather than when editing it (default false)'),
    maxResults: z.number().int().min(1).max(MAX_OPTIONS).optional().describe(`How many options to give (default 25, up to ${MAX_OPTIONS})`),
    startAt: z.number().int().min(0).optional().describe('How many to skip, for the next page (default 0)'),
  },
  getFieldConfigurations: {
    query: z.string().trim().max(255).optional().describe('Only fields whose name contains this'),
  },
  getFieldConfiguration: { fieldId },
  getDataSources: {},
};
