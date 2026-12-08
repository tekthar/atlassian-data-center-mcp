import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@mcp-dc/common';
import type { JiraToolContext } from '../tools/context.js';
import { ELEVATED, elevated, gated } from './gate.js';
import { FieldLayoutAdmin } from './field-layouts.js';
import { FieldOptionsAdmin } from './field-options.js';
import type { AdminPages } from './pages.js';
import type { AdminSession } from './session.js';

/*
 * Elevated tools for field configurations and their schemes, a field's description and renderer, and a custom
 * field's options one by one and its default. Which fields a configuration requires or hides, and a field's contexts,
 * change with the token (tools/field-admin.ts, toolset jira_admin_fields).
 */

const CONFIGURATIONS = 'jira_admin_field_configurations';
const FIELDS = 'jira_admin_fields';

export const FIELD_TOOLS_CATALOG: ToolCatalog = {
  toolsets: {
    [CONFIGURATIONS]: {
      description: 'Field configurations and field configuration schemes: add, copy, rename and delete them, a field\'s description and renderer, and which configuration each issue type gets (elevated: needs a Jira administrator\'s approval)',
      default: false,
    },
  },
  tools: {
    jira_getFieldConfigurations: elevated(CONFIGURATIONS, 'read'),
    jira_createFieldConfiguration: elevated(CONFIGURATIONS, 'write'),
    jira_updateFieldConfiguration: elevated(CONFIGURATIONS, 'write'),
    jira_deleteFieldConfiguration: elevated(CONFIGURATIONS, 'destructive'),
    jira_setFieldDescriptionAndRenderer: elevated(CONFIGURATIONS, 'write'),
    jira_getFieldConfigurationSchemes: elevated(CONFIGURATIONS, 'read'),
    jira_createFieldConfigurationScheme: elevated(CONFIGURATIONS, 'write'),
    jira_updateFieldConfigurationScheme: elevated(CONFIGURATIONS, 'write'),
    jira_deleteFieldConfigurationScheme: elevated(CONFIGURATIONS, 'destructive'),
    // Options left out are disabled, not deleted, so issues keep their values.
    jira_setCustomFieldOptions: elevated(FIELDS, 'write'),
    jira_setCustomFieldDefault: elevated(FIELDS, 'write'),
  },
};

const ref = (what: string) => z.union([z.string().min(1), z.number().int()]).describe(`The ${what}'s id or exact name`);
const configuration = ref('field configuration').describe('The field configuration\'s id or exact name; -1 is the default field configuration');
const named = { name: z.string().min(1).max(255).optional().describe('A new name'), description: z.string().max(1000).optional() };
const creating = { name: z.string().min(1).max(255).describe('The name'), description: z.string().max(1000).optional() };
const dryRun = z.boolean().optional().describe('Only return the steps it would take; change nothing');
const issueTypes = z.record(z.string(), configuration.nullable()).optional()
  .describe('Field configuration by issue type name or id, e.g. {"Bug": "Bug fields"}; null takes an issue type back to the default. Issue types not named stay as they are');
const customFieldId = z.string().min(1).describe('The custom field, as customfield_10001 or 10001');
const contextId = z.number().int().min(1).optional().describe('The context, from jira_getCustomFieldContexts; may be left out when the field has only one');

export const fieldToolSchemas = {
  getFieldConfigurations: {},
  createFieldConfiguration: { ...creating, copyFrom: configuration.optional().describe('Copy this field configuration, with every field\'s settings') },
  updateFieldConfiguration: { configuration, ...named },
  deleteFieldConfiguration: { configuration },
  setFieldDescriptionAndRenderer: {
    configuration,
    fieldId: z.string().min(1).describe('The field\'s id, e.g. description or customfield_10001'),
    description: z.string().max(5000).optional().describe('The help text shown under the field; "" clears it'),
    renderer: z.string().min(1).optional().describe('Text fields: wiki (rich text) or text (plain), or a renderer key Jira offers'),
  },
  getFieldConfigurationSchemes: { scheme: ref('field configuration scheme').optional().describe('Read this one, with its field configuration for each issue type; leave out to list them all') },
  createFieldConfigurationScheme: {
    ...creating,
    copyFrom: ref('field configuration scheme').optional().describe('Copy this field configuration scheme'),
    defaultConfiguration: configuration.optional().describe('The field configuration for issue types not mapped (default: the default field configuration)'),
    issueTypes,
  },
  updateFieldConfigurationScheme: { scheme: ref('field configuration scheme'), ...named, defaultConfiguration: configuration.optional(), issueTypes, dryRun },
  deleteFieldConfigurationScheme: { scheme: ref('field configuration scheme') },
  setCustomFieldOptions: {
    customFieldId,
    contextId,
    options: z.array(z.string().min(1).max(255)).max(1000).optional().describe('Every option that should be enabled, in order. New ones are added; ones left out are disabled (not deleted)'),
    rename: z.record(z.string(), z.string().min(1).max(255)).optional().describe('Options to rename first, old value to new, e.g. {"Hi": "High"}; issues keep them'),
    dryRun,
  },
  setCustomFieldDefault: { customFieldId, contextId, value: z.string().min(1).nullable().describe('The default option, by value or id; null for none') },
};

const renaming = (given: { name?: string; description?: string }) => given.name !== undefined || given.description !== undefined;

function registerConfigurationTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, admin: FieldLayoutAdmin): void {
  tools.registerTool('jira_getFieldConfigurations', {
    description: `List the field configurations on the ${context.instanceType} with the field configuration schemes that use each; -1 is the default. Which fields each requires or hides: jira_getFieldConfiguration. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.getFieldConfigurations),
  }, async () => respond(gated(session, 'read the field configurations', async () => ({ fieldConfigurations: await admin.configurations.kind.list() })), 'Error listing field configurations'));

  tools.registerTool('jira_createFieldConfiguration', {
    description: `Add a field configuration to the ${context.instanceType}, or copy one with every field's settings. A field configuration scheme makes it used. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.createFieldConfiguration),
  }, async ({ copyFrom, ...given }) => respond(gated(session, `add the field configuration "${given.name}"`, () =>
    (copyFrom === undefined ? admin.configurations.create(given) : admin.configurations.copy(copyFrom, given))), 'Error adding the field configuration'));

  tools.registerTool('jira_updateFieldConfiguration', {
    description: `Rename a field configuration on the ${context.instanceType} or change its description. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.updateFieldConfiguration),
  }, async ({ configuration: which, ...given }) => respond(gated(session, `change the field configuration "${which}"`, () => admin.configurations.update(which, given)), 'Error changing the field configuration'));

  tools.registerTool('jira_deleteFieldConfiguration', {
    description: `Delete a field configuration on the ${context.instanceType}. Jira refuses while a field configuration scheme uses it, and never deletes the default. Nothing undoes it. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.deleteFieldConfiguration),
  }, async ({ configuration: which }) => respond(gated(session, `delete the field configuration "${which}"`, () => admin.configurations.remove(which)), 'Error deleting the field configuration'));

  tools.registerTool('jira_setFieldDescriptionAndRenderer', {
    description: `Set a field's description (help text) or renderer (wiki or plain text) in a field configuration on the ${context.instanceType}. Every project and issue type using the configuration sees it. Without description or renderer, returns both as they are. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.setFieldDescriptionAndRenderer),
  }, async ({ configuration: which, fieldId, ...text }) => respond(gated(session, `change the field ${fieldId} in "${which}"`, () =>
    (text.description === undefined && text.renderer === undefined ? admin.fieldText(which, fieldId) : admin.setFieldText(which, fieldId, text))), 'Error changing the field'));
}

function registerSchemeTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, admin: FieldLayoutAdmin): void {
  tools.registerTool('jira_getFieldConfigurationSchemes', {
    description: `List the field configuration schemes on the ${context.instanceType} with the projects that use each, or read one: the field configuration each issue type gets, and the default. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.getFieldConfigurationSchemes),
  }, async ({ scheme }) => respond(gated(session, 'read the field configuration schemes', async () =>
    (scheme === undefined ? { fieldConfigurationSchemes: await admin.schemes.kind.list() } : admin.getScheme(scheme))), 'Error reading the field configuration schemes'));

  tools.registerTool('jira_createFieldConfigurationScheme', {
    description: `Add a field configuration scheme to the ${context.instanceType}, or copy one, with the field configuration for each issue type given. A project uses it once chosen with jira_setProjectScreenAndFieldSchemes. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.createFieldConfigurationScheme),
  }, async ({ defaultConfiguration, issueTypes: types, ...given }) => respond(gated(session, `add the field configuration scheme "${given.name}"`, () =>
    admin.createScheme(given, { default: defaultConfiguration, issueTypes: types })), 'Error adding the field configuration scheme'));

  tools.registerTool('jira_updateFieldConfigurationScheme', {
    description: `Change a field configuration scheme on the ${context.instanceType}: its name or description, its default field configuration, and the configuration of the issue types given (null takes one back to the default). Others stay as they are. Every project using it sees the change. dryRun shows the steps. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.updateFieldConfigurationScheme),
  }, async ({ scheme, name, description, defaultConfiguration, issueTypes: types, dryRun: dry }) => respond(gated(session, `change the field configuration scheme "${scheme}"`, async () => {
    const current = renaming({ name, description }) && !dry ? await admin.schemes.update(scheme, { name, description }) : await admin.schemes.require(scheme);
    return admin.setMappings(current.id, { default: defaultConfiguration, issueTypes: types }, dry);
  }), 'Error changing the field configuration scheme'));

  tools.registerTool('jira_deleteFieldConfigurationScheme', {
    description: `Delete a field configuration scheme on the ${context.instanceType}. Jira refuses while a project uses it. Nothing undoes it. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.deleteFieldConfigurationScheme),
  }, async ({ scheme }) => respond(gated(session, `delete the field configuration scheme "${scheme}"`, () => admin.schemes.remove(scheme)), 'Error deleting the field configuration scheme'));
}

function registerOptionTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, admin: FieldOptionsAdmin): void {
  tools.registerTool('jira_setCustomFieldOptions', {
    description: `Change a select, multi-select, radio or checkbox field's options in a context on the ${context.instanceType} one by one, keeping their ids so issues keep their values: add new ones, rename (rename), enable, disable the ones left out of options, and put them in the order given. Disabled options stay on the issues that hold them. dryRun shows the steps. For a field no issue uses yet, jira_replaceCustomFieldOptions is quicker. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.setCustomFieldOptions),
  }, async ({ customFieldId: id, contextId: which, dryRun: dry, ...plan }) => respond(gated(session, `change the options of ${id}`, () => admin.setOptions(id, which, plan, dry)), 'Error changing the options'));

  tools.registerTool('jira_setCustomFieldDefault', {
    description: `Set the default option of a select or radio field in a context on the ${context.instanceType}, or none with null. New issues in the context's projects start with it. ${ELEVATED}`,
    inputSchema: z.object(fieldToolSchemas.setCustomFieldDefault),
  }, async ({ customFieldId: id, contextId: which, value }) => respond(gated(session, `set the default of ${id}`, () => admin.setDefault(id, which, value)), 'Error setting the default'));
}

export function registerFieldAdminPageTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, pages: AdminPages): void {
  const layouts = new FieldLayoutAdmin(pages);
  registerConfigurationTools(tools, context, session, layouts);
  registerSchemeTools(tools, context, session, layouts);
  registerOptionTools(tools, context, session, new FieldOptionsAdmin(pages));
}
