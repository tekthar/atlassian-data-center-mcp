import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import {
  getConnectedFields, getDataSources, getFieldConfiguration, getFieldConfigurations, getFieldValue, searchFieldOptions,
} from './operations.js';
import { elementsConnectToolSchemas as schemas } from './schemas.js';

const ADMIN = 'Elements Connect answers Jira administrators only. Data source credentials are never given, and a secret written into a URL or query is masked.';

function registerFieldTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('elementsconnect_getConnectedFields', {
    description: `List the Elements Connect fields in the ${context.instanceType}, the custom fields whose values come from an external database, REST API, LDAP directory, Salesforce or Zendesk: each one's id, name and type (live text or user, read from the source whenever shown, or a snapshot stored in Jira). Start here: the other Elements Connect tools take a field id. Jira's issue tools give a connected field's stored keys; elementsconnect_getFieldValue gives what people see.`,
    inputSchema: z.object(schemas.getConnectedFields),
  }, async ({ query }) => respond(() => getConnectedFields(query), 'Error listing Elements Connect fields'));

  tools.registerTool('elementsconnect_getFieldValue', {
    description: `Read an Elements Connect field's values on an issue in the ${context.instanceType} as people see them: the field's query is run against its data source and each result is rendered with the view's template, as plain text, one entry per value. Needs permission to browse the issue.`,
    inputSchema: z.object(schemas.getFieldValue),
  }, async ({ issueKey, fieldId, view }) => respond(() => getFieldValue(issueKey, fieldId, view), 'Error reading Elements Connect field value'));

  tools.registerTool('elementsconnect_searchFieldOptions', {
    description: `List the values an Elements Connect field offers in the ${context.instanceType}, as its edit or search screen does: each option's key, the value Jira stores and sets through the issue tools, and its columns, a page at a time, with the field's query run against its data source for the issue, project and the values of the fields it depends on. Give an issue being edited (needs permission to edit or transition it), or a project an issue is being created in (needs permission to browse it). Only reads; it never sets the field.`,
    inputSchema: z.object(schemas.searchFieldOptions),
  }, async (args) => respond(() => searchFieldOptions(args), 'Error listing Elements Connect field options'));
}

function registerAdminTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('elementsconnect_getFieldConfigurations', {
    description: `List how the Elements Connect fields in the ${context.instanceType} are set up: each field's type, state (CONFIGURED, NOT_CONFIGURED, MISSING_FIELD or MISSING_DATASOURCE), data source, cache duration and the fields it depends on, with any dependency error. Use it to find why a connected field is empty or broken. ${ADMIN}`,
    inputSchema: z.object(schemas.getFieldConfigurations),
  }, async ({ query }) => respond(() => getFieldConfigurations(query), 'Error listing Elements Connect field configurations'));

  tools.registerTool('elementsconnect_getFieldConfiguration', {
    description: `Read one Elements Connect field's configuration in the ${context.instanceType}: its data source, the query and key column its edit screen runs, its widget and templates, the query and template of each display view (issue, navigator column, search summary, export, REST, comment and statistics), its search settings, and whether caching, debugging and bypassing JQL security are on. ${ADMIN}`,
    inputSchema: z.object(schemas.getFieldConfiguration),
  }, async ({ fieldId }) => respond(() => getFieldConfiguration(fieldId), 'Error reading Elements Connect field configuration'));

  tools.registerTool('elementsconnect_getDataSources', {
    description: `List the data sources Elements Connect fields read from in the ${context.instanceType}: each one's id, name, kind (such as a database, REST API, LDAP directory, Salesforce or Zendesk), response type, URL or subdomain, and whether it is switched on. ${ADMIN}`,
    inputSchema: z.object(schemas.getDataSources),
  }, async () => respond(() => getDataSources(), 'Error listing Elements Connect data sources'));
}

export function registerElementsConnectReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerFieldTools(tools, context);
  registerAdminTools(tools, context);
}
