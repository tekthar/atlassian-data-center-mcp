import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS } from '../permissions.js';
import type { JiraToolContext } from './context.js';
import { getFieldConfiguration, updateConfiguredField } from './field-configuration-operations.js';
import { createCustomFieldContext, deleteCustomFieldContext, updateCustomFieldContext } from './field-context-operations.js';
import { getCustomFieldContexts, getCustomFieldOptions, replaceCustomFieldOptions } from './field-option-operations.js';

/*
 * Field administration with the token, through the REST resources behind Jira's field configuration and custom field
 * pages: which fields a field configuration requires or hides, and a custom field's contexts and options. Jira
 * answers all of them only for Jira administrators.
 */

const TOOLSET = 'jira_admin_fields';
// Reads stay ungated like every other read tool (see #106); Jira itself answers them only for administrators.
const read = { toolset: TOOLSET, access: 'read' as const };
const admin = (access: 'write' | 'destructive') => ({ toolset: TOOLSET, access, anyOfPermissions: JIRA_ADMIN_PERMISSIONS });

export const FIELD_ADMIN_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Field configurations (make a field required or optional, hide or show it) and custom field contexts and options, with your own token (Jira administrators)',
      default: false,
    },
  },
  tools: {
    jira_getFieldConfiguration: read,
    jira_updateFieldConfigurationItem: admin('write'),
    jira_getCustomFieldContexts: read,
    jira_getCustomFieldOptions: read,
    // Every option of the context is deleted and created again with a new id, so issues lose the options they hold.
    jira_replaceCustomFieldOptions: admin('destructive'),
    jira_createCustomFieldContext: admin('write'),
    jira_updateCustomFieldContext: admin('write'),
    // The context's options go with it, and issues in its projects lose the values they held.
    jira_deleteCustomFieldContext: admin('destructive'),
  },
};

const configurationId = z.number().int().min(-1)
  .describe('The field configuration\'s id; -1 is the default field configuration. Others are in the address of their page under Jira administration > Issues > Field configurations');
const customFieldId = z.string().min(1).describe('The custom field, as customfield_10001 or 10001 (jira_searchFields finds it)');
const contextId = z.number().int().min(1).optional()
  .describe('The context, from jira_getCustomFieldContexts; may be left out when the field has only one');
const page = z.number().int().min(1).optional().describe('Which page, from 1 (default 1)');
const scope = {
  projects: z.array(z.string().min(1)).max(500).optional().describe('Project keys or ids the context applies to; an empty list means every project'),
  issueTypes: z.array(z.string().min(1)).max(200).optional().describe('Issue type names or ids the context applies to; an empty list means every issue type'),
};
const contextName = z.string().min(1).max(255);

export const fieldAdminSchemas = {
  getFieldConfiguration: {
    configurationId,
    query: z.string().max(255).optional().describe('Only fields whose name contains this'),
    page,
    maxResults: z.number().int().min(1).max(200).optional().describe('Fields per page (default 50, up to 200)'),
  },
  updateFieldConfigurationItem: {
    configurationId,
    fieldId: z.string().min(1).describe('The field\'s id as jira_getFieldConfiguration lists it, e.g. duedate or customfield_10001'),
    required: z.boolean().optional().describe('true to make the field required, false to make it optional'),
    hidden: z.boolean().optional().describe('true to hide the field, false to show it'),
  },
  getCustomFieldContexts: { customFieldId },
  getCustomFieldOptions: {
    customFieldId,
    contextId,
    query: z.string().max(255).optional().describe('Only options whose value contains this'),
    page,
    maxResults: z.number().int().min(1).max(1000).optional().describe('Options per page (default 100, up to 1000)'),
  },
  replaceCustomFieldOptions: {
    customFieldId,
    contextId,
    options: z.array(z.string().min(1).max(255)).min(1).max(1000).describe('Every option the context should have, in order'),
    issuesMayLoseValues: z.boolean().optional()
      .describe('Replace the options even when issues hold a value of the field; those issues lose the options they hold (default false)'),
  },
  createCustomFieldContext: { customFieldId, name: contextName.describe('The context\'s name'), description: z.string().max(1000).optional(), ...scope },
  updateCustomFieldContext: {
    customFieldId,
    contextId: z.number().int().min(1).describe('The context, from jira_getCustomFieldContexts'),
    name: contextName.optional(),
    description: z.string().max(1000).optional(),
    ...scope,
  },
  deleteCustomFieldContext: { customFieldId, contextId: z.number().int().min(1).describe('The context, from jira_getCustomFieldContexts') },
};

const CONFIRMED = 'The change is read back from Jira before the tool answers.';

function registerConfigurationTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jira_getFieldConfiguration', {
    description: `Read a field configuration on the ${context.instanceType}: each field with whether it is required or hidden, whether it may be, its renderer and the screens that show it, plus the projects that use the configuration. -1 is the default field configuration.`,
    inputSchema: z.object(fieldAdminSchemas.getFieldConfiguration),
  }, async ({ configurationId: id, ...options }) => respond(() => getFieldConfiguration(id, options), 'Error reading the field configuration'));

  tools.registerTool('jira_updateFieldConfigurationItem', {
    description: `Make a field required or optional, or hide or show it, in a field configuration on the ${context.instanceType}. Every project and issue type that uses the configuration sees the change. Jira won't hide or make optional the fields it always needs, or change fields an app locks. ${CONFIRMED}`,
    inputSchema: z.object(fieldAdminSchemas.updateFieldConfigurationItem),
  }, async ({ configurationId: id, fieldId, ...changes }) => respond(() => updateConfiguredField(id, fieldId, changes), 'Error changing the field'));
}

function registerOptionTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jira_getCustomFieldContexts', {
    description: `List a custom field's contexts on the ${context.instanceType}: the projects and issue types each applies to, and its default value. Each context has its own options.`,
    inputSchema: z.object(fieldAdminSchemas.getCustomFieldContexts),
  }, async ({ customFieldId: id }) => respond(() => getCustomFieldContexts(id), 'Error reading the contexts'));

  tools.registerTool('jira_getCustomFieldOptions', {
    description: `List the options of a select, multi-select, radio, checkbox or cascading custom field's context on the ${context.instanceType}, in order, with their ids and which are disabled.`,
    inputSchema: z.object(fieldAdminSchemas.getCustomFieldOptions),
  }, async ({ customFieldId: id, ...options }) => respond(() => getCustomFieldOptions(id, options), 'Error reading the options'));

  tools.registerTool('jira_replaceCustomFieldOptions', {
    description: `Replace every option of a custom field's context on the ${context.instanceType} with the list given, in order. Jira deletes the context's options and creates the list with new ids: issues that held the old options lose those values, and every option comes back enabled. It refuses while issues hold a value of the field unless issuesMayLoseValues is set, and always for a cascading field's child options. Suited to a new field or one no issue uses yet. ${CONFIRMED}`,
    inputSchema: z.object(fieldAdminSchemas.replaceCustomFieldOptions),
  }, async ({ customFieldId: id, ...request }) => respond(() => replaceCustomFieldOptions(id, request), 'Error replacing the options'));
}

function registerContextTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jira_createCustomFieldContext', {
    description: `Add a context to a custom field on the ${context.instanceType}: the projects and issue types where it has its own options and default. Leave projects (or issueTypes) out for all. A project can be in only one context of a field. The new context starts without options.`,
    inputSchema: z.object(fieldAdminSchemas.createCustomFieldContext),
  }, async ({ customFieldId: id, ...values }) => respond(() => createCustomFieldContext(id, values), 'Error adding the context'));

  tools.registerTool('jira_updateCustomFieldContext', {
    description: `Rename a custom field's context on the ${context.instanceType}, or change its description, projects or issue types. What isn't given stays as it is; an empty projects (or issueTypes) list means all. ${CONFIRMED}`,
    inputSchema: z.object(fieldAdminSchemas.updateCustomFieldContext),
  }, async ({ customFieldId: id, contextId, ...values }) => respond(() => updateCustomFieldContext(id, contextId, values), 'Error changing the context'));

  tools.registerTool('jira_deleteCustomFieldContext', {
    description: `Delete a custom field's context on the ${context.instanceType}, with its options and default. Issues in its projects and issue types fall back to another context, if one applies, and lose option values that context doesn't have. Nothing undoes it.`,
    inputSchema: z.object(fieldAdminSchemas.deleteCustomFieldContext),
  }, async ({ customFieldId: id, contextId }) => respond(() => deleteCustomFieldContext(id, contextId), 'Error deleting the context'));
}

export function registerFieldAdminTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerConfigurationTools(tools, context);
  registerOptionTools(tools, context);
  registerContextTools(tools, context);
}
