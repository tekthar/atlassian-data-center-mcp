import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import { easyDropdownToolSchemas as schemas } from './schemas.js';
import { findPages } from './search.js';
import { getSet, getSetHistory, listSets } from './sets.js';

export function registerEasyDropdownReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('easydropdown_findPages', {
    description: `Find the pages in the ${context.instanceType} by the option chosen in an Easy Dropdown Menu dropdown or status menu on them, or both, newest change first, optionally in one space. Only pages you may see are found. List the options to search for with easydropdown_getSet.`,
    inputSchema: z.object(schemas.findPages),
  }, async (search) =>
    respond(() => findPages(search, context.getPageSize()), 'Error finding pages by Easy Dropdown Menu option'));

  tools.registerTool('easydropdown_listSets', {
    description: `List the Easy Dropdown Menu option sets in the ${context.instanceType} that dropdown and status menus choose from: those kept for everyone, and a space's when you name one you may see, each by id, name and kind.`,
    inputSchema: z.object(schemas.listSets),
  }, async (args) =>
    respond(() => listSets(args), 'Error listing the Easy Dropdown Menu option sets'));

  tools.registerTool('easydropdown_getSet', {
    description: `Read an Easy Dropdown Menu option set's options in the ${context.instanceType}, in the order its menus offer them, with each status option's colour. Name the space a set is kept for; a set kept for a space you may not see is refused.`,
    inputSchema: z.object(schemas.getSet),
  }, async (args) =>
    respond(() => getSet(args), 'Error reading the Easy Dropdown Menu option set'));

  tools.registerTool('easydropdown_getSetHistory', {
    description: `Read the history of an Easy Dropdown Menu option set in the ${context.instanceType}: each option added, renamed, recoloured, deleted or restored, by whom (display name) and when, in the server's time zone. Name the space a set is kept for; a set kept for a space you may not see is refused.`,
    inputSchema: z.object(schemas.getSetHistory),
  }, async (args) =>
    respond(() => getSetHistory(args), 'Error reading the Easy Dropdown Menu option set\'s history'));
}
