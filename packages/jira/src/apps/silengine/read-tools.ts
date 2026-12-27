import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { findFieldUsage, getFieldAliases } from './fields.js';
import { getHelpArticle, getScriptFile, listScriptFiles, searchHelp } from './operations.js';
import { silEngineToolSchemas as schemas } from './schemas.js';

const ADMINS = 'SIL Engine answers only Jira administrators.';

export function registerSilEngineReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('silengine_listScriptFiles', {
    description: `List the SIL Manager's script files in the ${context.instanceType}: without arguments, the trees it shows (such as kepler.home); with a tree, its top directories, or the directories and files in one of them, a page at a time, each by its path on the Jira server. A directory must be in the tree, as this tool lists it. ${ADMINS} silengine_getScriptFile reads a file.`,
    inputSchema: z.object(schemas.listScriptFiles),
  }, async (args) => respond(() => listScriptFiles(args), 'Error listing the SIL Manager files'));

  tools.registerTool('silengine_getScriptFile', {
    description: `Read a SIL script file from the SIL Manager in the ${context.instanceType}, by its tree and its path as silengine_listScriptFiles gives it; a path outside the tree is refused. It gives the text as stored, how many lines it has and when it last changed. ${ADMINS} SIL Engine's own security settings can keep a file even from them. Nothing is run or checked.`,
    inputSchema: z.object(schemas.getScriptFile),
  }, async (args) => respond(() => getScriptFile(args), 'Error reading the SIL script file'));

  tools.registerTool('silengine_searchHelp', {
    description: `Look up SIL Engine's documentation in the ${context.instanceType} by one word, such as a routine name or a topic: the matching articles' ids and titles. Routines' ids start with routines:. It covers the routines of SIL Engine and of the Power apps installed with it. ${ADMINS} silengine_getHelpArticle reads an article.`,
    inputSchema: z.object(schemas.searchHelp),
  }, async (args) => respond(() => searchHelp(args), 'Error searching the SIL documentation'));

  tools.registerTool('silengine_getHelpArticle', {
    description: `Read a SIL documentation article in the ${context.instanceType} by id: for a routine, its syntax with its parameters, return type, description and example, and the version it is available since; for a topic, its sections. ${ADMINS}`,
    inputSchema: z.object(schemas.getHelpArticle),
  }, async (args) => respond(() => getHelpArticle(args), 'Error reading the SIL documentation article'));

  tools.registerTool('silengine_getFieldAliases', {
    description: `List the aliases SIL scripts in the ${context.instanceType} can name custom fields by, for each custom field that has any, with the field's name, optionally only those whose id, name or alias contains a text. ${ADMINS} silengine_findFieldUsage finds where scripts use a field.`,
    inputSchema: z.object(schemas.getFieldAliases),
  }, async (args) => respond(() => getFieldAliases(args), 'Error listing the SIL custom field aliases'));

  tools.registerTool('silengine_findFieldUsage', {
    description: `Find where SIL scripts in the ${context.instanceType} use a custom field, by its id or any of its aliases, a page at a time: each script file by path with the line, or the integration point a script is kept in, as SIL Engine's index of its scripts has them. ${ADMINS} silengine_getScriptFile reads a file.`,
    inputSchema: z.object(schemas.findFieldUsage),
  }, async (args) => respond(() => findFieldUsage(args), 'Error finding where SIL scripts use the field'));
}
