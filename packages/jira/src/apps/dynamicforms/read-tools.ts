import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getFields, getRuleGraph, getRuleProblems, getTabRules, getVisibilityRules } from './operations.js';
import { dynamicFormsToolSchemas as schemas } from './schemas.js';

const ADMIN = 'For Jira administrators, as on Dynamic Forms\' administration pages.';

function registerFieldTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('dynamicforms_getFields', {
    description: `List the Dynamic Forms fields in the ${context.instanceType}: each one's id, name and type, such as a select list whose options show other fields, a Tabs Visibility Control, an options mapper or a secured select list, and which tool reads its rules. Start here: the rules tools take a field id.`,
    inputSchema: z.object(schemas.getFields),
  }, async ({ query }) => respond(() => getFields(query), 'Error listing Dynamic Forms fields'));

  tools.registerTool('dynamicforms_getVisibilityRules', {
    description: `Read a Dynamic Forms select field's visibility rules in the ${context.instanceType}, context by context: for each option, the fields it shows on the create, edit and transition screens, which of them it makes required, their tooltips and the message shown when one is left empty, and which options are picked by default or disabled. Use it to find why a field appeared, disappeared or became required. ${ADMIN}`,
    inputSchema: z.object(schemas.getVisibilityRules),
  }, async ({ fieldId, contextId }) => respond(() => getVisibilityRules(fieldId, contextId), 'Error reading Dynamic Forms visibility rules'));

  tools.registerTool('dynamicforms_getTabRules', {
    description: `Read a Dynamic Forms Tabs Visibility Control field's rules in the ${context.instanceType}, context by context: the field whose options pick the tabs, and the tabs of the issue screen each option shows. ${ADMIN}`,
    inputSchema: z.object(schemas.getTabRules),
  }, async ({ fieldId, contextId }) => respond(() => getTabRules(fieldId, contextId), 'Error reading Dynamic Forms tab rules'));
}

function registerRuleTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('dynamicforms_getRuleGraph', {
    description: `Read how Dynamic Forms' visibility rules chain in the ${context.instanceType}, starting from one context of a select field: every field the rules link, and each rule as picking an option in one field showing another, perhaps required, so a field shown by a field that is itself shown can be traced back. ${ADMIN}`,
    inputSchema: z.object(schemas.getRuleGraph),
  }, async ({ contextId }) => respond(() => getRuleGraph(contextId), 'Error reading the Dynamic Forms rule graph'));

  tools.registerTool('dynamicforms_getRuleProblems', {
    description: `Run Dynamic Forms' own consistency check in the ${context.instanceType}: the visibility rules whose option no longer exists, or no longer belongs to the field configuration the rule is kept under, as after a context was changed or an option deleted. It only reads. ${ADMIN}`,
    inputSchema: z.object(schemas.getRuleProblems),
  }, async () => respond(() => getRuleProblems(), 'Error checking Dynamic Forms rules'));
}

export function registerDynamicFormsReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerFieldTools(tools, context);
  registerRuleTools(tools, context);
}
