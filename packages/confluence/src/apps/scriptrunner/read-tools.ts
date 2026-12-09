import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import * as scriptRunner from './operations.js';
import { scriptRunnerToolSchemas as schemas } from './schemas.js';

function registerScriptEditorTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('scriptrunner_listScriptFiles', {
    description: `List ScriptRunner's script roots in the ${context.instanceType}, the folders its script editor shows, with the path of every file in each. Read a file with scriptrunner_getScriptFile.`,
    inputSchema: z.object(schemas.listScriptFiles),
  }, async ({ groovyOnly, includeDirectories }) =>
    respond(() => scriptRunner.listScriptFiles(groovyOnly ?? false, includeDirectories ?? false), 'Error listing ScriptRunner script files'));

  tools.registerTool('scriptrunner_getScriptFile', {
    description: `Read a file from ScriptRunner's script editor in the ${context.instanceType}: a Groovy script, class or other file in a script root. Find it with scriptrunner_listScriptFiles first.`,
    inputSchema: z.object(schemas.getScriptFile),
  }, async ({ rootPath, filePath }) =>
    respond(() => scriptRunner.getScriptFile(rootPath, filePath), 'Error reading ScriptRunner script file'));
}

function registerBuiltInScriptTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('scriptrunner_listBuiltInScripts', {
    description: `List ScriptRunner's built-in scripts in the ${context.instanceType}, such as copying a space or page tree, managing labels or bulk-deleting attachments, with what each does and its className. With forSpaceAdmins, only those space administrators may run. Get the parameters one asks for with scriptrunner_getBuiltInScriptParams.`,
    inputSchema: z.object(schemas.listBuiltInScripts),
  }, async ({ search, forSpaceAdmins }) =>
    respond(() => scriptRunner.listBuiltInScripts(search, forSpaceAdmins ?? false), 'Error listing ScriptRunner built-in scripts'));

  tools.registerTool('scriptrunner_getBuiltInScriptParams', {
    description: `Get the parameters a ScriptRunner built-in script asks for in the ${context.instanceType}: each field's name, label, type, choices and help. Some fields appear only after others are set, so pass the values chosen so far. This runs nothing.`,
    inputSchema: z.object(schemas.getBuiltInScriptParams),
  }, async ({ className, values }) =>
    respond(() => scriptRunner.getBuiltInScriptParams(className, values ?? {}), 'Error fetching ScriptRunner built-in script parameters'));
}

function registerConfiguredFeatureTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('scriptrunner_getListeners', {
    description: `List the event listeners configured in ScriptRunner in the ${context.instanceType}, or get one by id: the Confluence events and spaces it reacts to, and its inline script or script file.`,
    inputSchema: z.object(schemas.getListeners),
  }, async ({ id }) => respond(() => scriptRunner.getListeners(id), 'Error fetching ScriptRunner listeners'));

  tools.registerTool('scriptrunner_getScheduledJobs', {
    description: `List ScriptRunner's scheduled jobs in the ${context.instanceType}, or get one by id: what it runs, as which user, and its schedule.`,
    inputSchema: z.object(schemas.getScheduledJobs),
  }, async ({ id }) => respond(() => scriptRunner.getScheduledJobs(id), 'Error fetching ScriptRunner scheduled jobs'));

  tools.registerTool('scriptrunner_getRestEndpoints', {
    description: `List the custom REST endpoints ScriptRunner serves in the ${context.instanceType}, or get one by id, with its script. They answer under /rest/scriptrunner/latest/custom/.`,
    inputSchema: z.object(schemas.getRestEndpoints),
  }, async ({ id }) => respond(() => scriptRunner.getRestEndpoints(id), 'Error fetching ScriptRunner REST endpoints'));

  tools.registerTool('scriptrunner_getFragments', {
    description: `List ScriptRunner's UI fragments in the ${context.instanceType}, such as web items, panels and resources, or get one by id with its conditions and script.`,
    inputSchema: z.object(schemas.getFragments),
  }, async ({ id }) => respond(() => scriptRunner.getFragments(id), 'Error fetching ScriptRunner fragments'));
}

function registerConfluenceFeatureTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('scriptrunner_getScriptMacros', {
    description: `List the script macros ScriptRunner adds to the ${context.instanceType}, with each macro's key, parameters and script, and ScriptRunner's own built-in macros.`,
    inputSchema: z.object(schemas.getScriptMacros),
  }, async () => respond(() => scriptRunner.getScriptMacros(), 'Error fetching ScriptRunner script macros'));

  tools.registerTool('scriptrunner_getCqlFunctions', {
    description: `List the CQL functions configured in ScriptRunner in the ${context.instanceType}, with each function's name and script, for use in CQL searches.`,
    inputSchema: z.object(schemas.getCqlFunctions),
  }, async () => respond(() => scriptRunner.getCqlFunctions(), 'Error fetching ScriptRunner CQL functions'));
}

export function registerScriptRunnerReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  registerScriptEditorTools(tools, context);
  registerBuiltInScriptTools(tools, context);
  registerConfiguredFeatureTools(tools, context);
  registerConfluenceFeatureTools(tools, context);
}
