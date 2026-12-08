import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS } from '../permissions.js';
import type { JiraToolContext } from './context.js';
import { addScreenField, getScreen, listScreens, removeScreenField, setScreenLayout } from './screen-operations.js';

/*
 * A screen's tabs and fields, with the token. Creating, copying and deleting screens, and their schemes, are elevated
 * tools in this toolset (admin/screen-tools.ts).
 */

export const SCREENS_TOOLSET = 'jira_admin_screens';
const read = { toolset: SCREENS_TOOLSET, access: 'read' as const };
const write = { toolset: SCREENS_TOOLSET, access: 'write' as const, anyOfPermissions: JIRA_ADMIN_PERMISSIONS };

export const SCREENS_CATALOG: ToolCatalog = {
  toolsets: {
    [SCREENS_TOOLSET]: {
      description: 'Screens with their tabs and fields, screen schemes and issue type screen schemes (Jira administrators; creating, copying and deleting them is elevated)',
      default: false,
    },
  },
  tools: {
    jira_getScreens: read,
    jira_getScreen: read,
    jira_addScreenField: write,
    jira_removeScreenField: write,
    jira_setScreenLayout: write,
  },
};

const screenId = z.number().int().min(1).describe('The screen\'s id, from jira_getScreens');
const fieldId = z.string().min(1).describe('The field\'s id, e.g. summary, duedate or customfield_10001 (jira_searchFields finds it)');

export const screenSchemas = {
  getScreens: {
    search: z.string().max(255).optional().describe('Only screens whose name contains this'),
    startAt: z.number().int().min(0).optional().describe('Where to start, from 0'),
    maxResults: z.number().int().min(1).max(500).optional().describe('Screens per page (default 100)'),
  },
  getScreen: { screenId },
  addScreenField: {
    screenId,
    fieldId,
    tab: z.union([z.string().min(1), z.number().int()]).optional().describe('The tab\'s name or id (default: the first tab)'),
    after: z.string().min(1).optional().describe('Put it right after this field of the tab (default: at the end)'),
  },
  removeScreenField: { screenId, fieldId },
  setScreenLayout: {
    screenId,
    tabs: z.array(z.object({
      name: z.string().min(1).max(255).describe('The tab\'s name'),
      fields: z.array(z.string().min(1)).max(500).describe('The tab\'s field ids, in order'),
    })).min(1).max(50).describe('Every tab the screen should have, in order, each with every field it should show, in order'),
    dryRun: z.boolean().optional().describe('Only return the steps it would take; change nothing'),
  },
};

export function registerScreenTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jira_getScreens', {
    description: `List the screens on the ${context.instanceType}, with the screen schemes and workflow transitions that use each and whether it can be deleted.`,
    inputSchema: z.object(screenSchemas.getScreens),
  }, async (options) => respond(() => listScreens(options), 'Error listing screens'));

  tools.registerTool('jira_getScreen', {
    description: `Read a screen's tabs on the ${context.instanceType}, each with its fields in order.`,
    inputSchema: z.object(screenSchemas.getScreen),
  }, async ({ screenId: id }) => respond(() => getScreen(id), 'Error reading the screen'));

  tools.registerTool('jira_addScreenField', {
    description: `Add a field to a screen on the ${context.instanceType}: to a tab (the first unless named), at its end or after another field. A field can be on one tab of a screen.`,
    inputSchema: z.object(screenSchemas.addScreenField),
  }, async ({ screenId: id, fieldId: field, ...options }) => respond(() => addScreenField(id, field, options), 'Error adding the field'));

  tools.registerTool('jira_removeScreenField', {
    description: `Take a field off a screen on the ${context.instanceType}. Issues keep their values; the screen just stops showing the field.`,
    inputSchema: z.object(screenSchemas.removeScreenField),
  }, async ({ screenId: id, fieldId: field }) => respond(() => removeScreenField(id, field), 'Error removing the field'));

  tools.registerTool('jira_setScreenLayout', {
    description: `Make a screen's tabs and fields on the ${context.instanceType} exactly the layout given, in order: adds, renames, moves and deletes tabs, and adds, moves and removes fields, then reads the screen back. Fields left out are taken off the screen (issues keep their values). Call with dryRun first to see the steps; unknown fields are refused before anything changes.`,
    inputSchema: z.object(screenSchemas.setScreenLayout),
  }, async ({ screenId: id, tabs, dryRun }) => respond(() => setScreenLayout(id, tabs, dryRun), 'Error setting the screen layout'));
}
