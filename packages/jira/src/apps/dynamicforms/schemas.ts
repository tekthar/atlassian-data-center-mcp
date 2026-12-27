import { z } from 'zod';

const fieldId = z.string().trim().regex(/^(customfield_)?\d+$/, 'A custom field id such as customfield_10100');
const contextId = z.number().int().min(1);

export const dynamicFormsToolSchemas = {
  getFields: {
    query: z.string().trim().max(255).optional().describe('Only fields whose name contains this'),
  },
  getVisibilityRules: {
    fieldId: fieldId.describe('The Dynamic Forms select, checkbox or radio button field whose options show other fields, such as customfield_10100, from dynamicforms_getFields'),
    contextId: contextId.optional().describe('Only this context of the field, by id; without it every context is read, up to 10'),
  },
  getTabRules: {
    fieldId: fieldId.describe('The Tabs Visibility Control field, such as customfield_10200, from dynamicforms_getFields'),
    contextId: contextId.optional().describe('Only this context of the field, by id; without it every context is read, up to 10'),
  },
  getRuleGraph: {
    contextId: contextId.describe('A context of a Dynamic Forms select field, by id, from dynamicforms_getVisibilityRules'),
  },
  getRuleProblems: {},
};
