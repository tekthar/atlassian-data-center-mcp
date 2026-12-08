import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@mcp-dc/common';
import type { JiraToolContext } from '../tools/context.js';
import { SCREENS_TOOLSET } from '../tools/screens.js';
import { ELEVATED, elevated, gated } from './gate.js';
import { IssueTypeScreenSchemeAdmin } from './issue-type-screen-schemes.js';
import type { AdminPages } from './pages.js';
import { ScreenAdmin, type ScreenChoice } from './screens.js';
import type { AdminSession } from './session.js';

/*
 * Elevated tools for screens, screen schemes and issue type screen schemes. A screen's tabs and fields change with
 * the token tools in the same toolset (tools/screens.ts).
 */

export const SCREEN_TOOLS_CATALOG: ToolCatalog = {
  toolsets: {},
  tools: {
    jira_createScreen: elevated(SCREENS_TOOLSET, 'write'),
    jira_updateScreen: elevated(SCREENS_TOOLSET, 'write'),
    jira_deleteScreen: elevated(SCREENS_TOOLSET, 'destructive'),
    jira_getScreenSchemes: elevated(SCREENS_TOOLSET, 'read'),
    jira_createScreenScheme: elevated(SCREENS_TOOLSET, 'write'),
    jira_updateScreenScheme: elevated(SCREENS_TOOLSET, 'write'),
    jira_deleteScreenScheme: elevated(SCREENS_TOOLSET, 'destructive'),
    jira_getIssueTypeScreenSchemes: elevated(SCREENS_TOOLSET, 'read'),
    jira_createIssueTypeScreenScheme: elevated(SCREENS_TOOLSET, 'write'),
    jira_updateIssueTypeScreenScheme: elevated(SCREENS_TOOLSET, 'write'),
    jira_deleteIssueTypeScreenScheme: elevated(SCREENS_TOOLSET, 'destructive'),
  },
};

const ref = (what: string) => z.union([z.string().min(1), z.number().int()]).describe(`The ${what}'s id or exact name`);
const named = { name: z.string().min(1).max(255).optional().describe('A new name'), description: z.string().max(1000).optional() };
const creating = { name: z.string().min(1).max(255).describe('The name'), description: z.string().max(1000).optional() };
const dryRun = z.boolean().optional().describe('Only return the steps it would take; change nothing');
const screenOrNull = ref('screen').nullable().optional();
const screens = {
  defaultScreen: ref('screen').optional().describe('The screen for every operation not given its own'),
  createScreen: screenOrNull.describe('The screen for creating issues; null falls back to the default'),
  editScreen: screenOrNull.describe('The screen for editing issues; null falls back to the default'),
  viewScreen: screenOrNull.describe('The screen for viewing issues; null falls back to the default'),
};
const issueTypes = z.record(z.string(), ref('screen scheme').nullable()).optional()
  .describe('Screen scheme by issue type name or id, e.g. {"Bug": "Bug screens"}; null takes an issue type back to the default. Issue types not named stay as they are');

export const screenToolSchemas = {
  createScreen: { ...creating, copyFrom: ref('screen').optional().describe('Copy this screen, tabs and fields included') },
  updateScreen: { screen: ref('screen'), ...named },
  deleteScreen: { screen: ref('screen') },
  getScreenSchemes: { screenScheme: ref('screen scheme').optional().describe('Read this one, with its screen for each operation; leave out to list them all') },
  createScreenScheme: { ...creating, copyFrom: ref('screen scheme').optional().describe('Copy this screen scheme'), ...screens },
  updateScreenScheme: { screenScheme: ref('screen scheme'), ...named, ...screens, dryRun },
  deleteScreenScheme: { screenScheme: ref('screen scheme') },
  getIssueTypeScreenSchemes: { scheme: ref('issue type screen scheme').optional().describe('Read this one, with its screen scheme for each issue type; leave out to list them all') },
  createIssueTypeScreenScheme: {
    ...creating,
    copyFrom: ref('issue type screen scheme').optional().describe('Copy this issue type screen scheme'),
    defaultScreenScheme: ref('screen scheme').optional().describe('The screen scheme for issue types not mapped; needed unless copying'),
    issueTypes,
  },
  updateIssueTypeScreenScheme: { scheme: ref('issue type screen scheme'), ...named, defaultScreenScheme: ref('screen scheme').optional(), issueTypes, dryRun },
  deleteIssueTypeScreenScheme: { scheme: ref('issue type screen scheme') },
};

const choiceOf = (given: { defaultScreen?: string | number; createScreen?: string | number | null; editScreen?: string | number | null; viewScreen?: string | number | null }): ScreenChoice =>
  ({ default: given.defaultScreen, create: given.createScreen, edit: given.editScreen, view: given.viewScreen });

const renaming = (given: { name?: string; description?: string }) => given.name !== undefined || given.description !== undefined;

function registerScreenTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, admin: ScreenAdmin): void {
  tools.registerTool('jira_createScreen', {
    description: `Add a screen to the ${context.instanceType}, empty or as a copy of another with its tabs and fields. Lay out its tabs and fields with jira_setScreenLayout; a screen scheme makes it used. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.createScreen),
  }, async ({ copyFrom, ...given }) => respond(gated(session, `add the screen "${given.name}"`, () =>
    (copyFrom === undefined ? admin.screens.create(given) : admin.screens.copy(copyFrom, given))), 'Error adding the screen'));

  tools.registerTool('jira_updateScreen', {
    description: `Rename a screen on the ${context.instanceType} or change its description. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.updateScreen),
  }, async ({ screen, ...given }) => respond(gated(session, `change the screen "${screen}"`, () => admin.screens.update(screen, given)), 'Error changing the screen'));

  tools.registerTool('jira_deleteScreen', {
    description: `Delete a screen on the ${context.instanceType}. Refused while a screen scheme or a workflow transition uses it (jira_getScreens shows which). Nothing undoes it. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.deleteScreen),
  }, async ({ screen }) => respond(gated(session, `delete the screen "${screen}"`, () => admin.screens.remove(screen)), 'Error deleting the screen'));
}

function registerScreenSchemeTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, admin: ScreenAdmin): void {
  tools.registerTool('jira_getScreenSchemes', {
    description: `List the screen schemes on the ${context.instanceType} with the issue type screen schemes that use each, or read one: its screen for the default, create, edit and view operations. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.getScreenSchemes),
  }, async ({ screenScheme }) => respond(gated(session, 'read the screen schemes', async () =>
    (screenScheme === undefined ? { screenSchemes: await admin.schemes.kind.list() } : admin.getScheme(screenScheme))), 'Error reading the screen schemes'));

  tools.registerTool('jira_createScreenScheme', {
    description: `Add a screen scheme to the ${context.instanceType}: a default screen, and optionally its own screen for creating, editing or viewing issues. Or copy one. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.createScreenScheme),
  }, async ({ copyFrom, name, description, ...given }) => respond(gated(session, `add the screen scheme "${name}"`, async () => {
    if (copyFrom !== undefined) {
      const copy = await admin.schemes.copy(copyFrom, { name, description });
      return admin.setItems(copy.id, choiceOf(given));
    }
    if (given.defaultScreen === undefined) throw new Error('A new screen scheme needs defaultScreen.');
    return admin.createScheme({ name, description, defaultScreen: given.defaultScreen }, choiceOf(given));
  }), 'Error adding the screen scheme'));

  tools.registerTool('jira_updateScreenScheme', {
    description: `Change a screen scheme on the ${context.instanceType}: its name or description, and which screen it uses for the default, create, edit and view operations (null takes one back to the default). Others stay as they are. dryRun shows the steps. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.updateScreenScheme),
  }, async ({ screenScheme, name, description, dryRun: dry, ...given }) => respond(gated(session, `change the screen scheme "${screenScheme}"`, async () => {
    const scheme = renaming({ name, description }) && !dry ? await admin.schemes.update(screenScheme, { name, description }) : await admin.schemes.require(screenScheme);
    return admin.setItems(scheme.id, choiceOf(given), dry);
  }), 'Error changing the screen scheme'));

  tools.registerTool('jira_deleteScreenScheme', {
    description: `Delete a screen scheme on the ${context.instanceType}. Jira refuses while an issue type screen scheme uses it. Nothing undoes it. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.deleteScreenScheme),
  }, async ({ screenScheme }) => respond(gated(session, `delete the screen scheme "${screenScheme}"`, () => admin.schemes.remove(screenScheme)), 'Error deleting the screen scheme'));
}

function registerIssueTypeScreenSchemeTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, admin: IssueTypeScreenSchemeAdmin): void {
  tools.registerTool('jira_getIssueTypeScreenSchemes', {
    description: `List the issue type screen schemes on the ${context.instanceType} with the projects that use each, or read one: the screen scheme each issue type gets, and the default. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.getIssueTypeScreenSchemes),
  }, async ({ scheme }) => respond(gated(session, 'read the issue type screen schemes', async () =>
    (scheme === undefined ? { issueTypeScreenSchemes: await admin.schemes.kind.list() } : admin.get(scheme))), 'Error reading the issue type screen schemes'));

  tools.registerTool('jira_createIssueTypeScreenScheme', {
    description: `Add an issue type screen scheme to the ${context.instanceType}, with a default screen scheme and optionally one per issue type, or copy one. A project uses it once chosen with jira_setProjectScreenAndFieldSchemes. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.createIssueTypeScreenScheme),
  }, async ({ defaultScreenScheme, issueTypes: types, ...given }) => respond(gated(session, `add the issue type screen scheme "${given.name}"`, () =>
    admin.create(given, { default: defaultScreenScheme, issueTypes: types })), 'Error adding the issue type screen scheme'));

  tools.registerTool('jira_updateIssueTypeScreenScheme', {
    description: `Change an issue type screen scheme on the ${context.instanceType}: its name or description, its default screen scheme, and the screen scheme of the issue types given (null takes one back to the default). Others stay as they are. Every project using it sees the change. dryRun shows the steps. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.updateIssueTypeScreenScheme),
  }, async ({ scheme, name, description, defaultScreenScheme, issueTypes: types, dryRun: dry }) => respond(gated(session, `change the issue type screen scheme "${scheme}"`, async () => {
    const current = renaming({ name, description }) && !dry ? await admin.schemes.update(scheme, { name, description }) : await admin.schemes.require(scheme);
    return admin.setMappings(current.id, { default: defaultScreenScheme, issueTypes: types }, dry);
  }), 'Error changing the issue type screen scheme'));

  tools.registerTool('jira_deleteIssueTypeScreenScheme', {
    description: `Delete an issue type screen scheme on the ${context.instanceType}. Jira refuses while a project uses it. Nothing undoes it. ${ELEVATED}`,
    inputSchema: z.object(screenToolSchemas.deleteIssueTypeScreenScheme),
  }, async ({ scheme }) => respond(gated(session, `delete the issue type screen scheme "${scheme}"`, () => admin.schemes.remove(scheme)), 'Error deleting the issue type screen scheme'));
}

export function registerScreenAdminTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, pages: AdminPages): void {
  const screens = new ScreenAdmin(pages);
  registerScreenTools(tools, context, session, screens);
  registerScreenSchemeTools(tools, context, session, screens);
  registerIssueTypeScreenSchemeTools(tools, context, session, new IssueTypeScreenSchemeAdmin(pages));
}
