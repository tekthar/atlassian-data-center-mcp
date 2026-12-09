import { z } from 'zod';
import { builtInScriptClassName as className, configuredItemId as itemId, scriptRootPath as rootPath, scriptRunnerSharedSchemas } from '@mcp-dc/common';

/** Largest script or file the tools send, in characters. */
export const MAX_SCRIPT_CHARS = 200_000;

export const scriptRunnerToolSchemas = {
  ...scriptRunnerSharedSchemas,
  getListeners: {},
  getJqlFunctions: {},
  getBehaviours: {
    id: z.string().min(1).optional().describe('A behaviour\'s id, to get its fields, scripts and mappings; leave out to list every behaviour'),
  },
  getScriptedFields: { id: itemId('scripted field', 'scriptrunner_getScriptedFields') },
  getWorkflowFunctions: {
    workflowName: z.string().min(1).optional().describe('Only this workflow\'s functions, by its exact name; leave out for every workflow'),
  },
  runConsoleScript: {
    script: z.string().min(1).max(MAX_SCRIPT_CHARS).optional().describe('Groovy to run. Its last expression is returned as the output.'),
    scriptPath: z.string().min(1).optional().describe('Run this script file instead, by its path in a script root, e.g. "com/acme/Fix.groovy"'),
  },
  runBuiltInScript: {
    className,
    values: z.record(z.string(), z.unknown())
      .describe('Parameter values keyed by name, as scriptrunner_getBuiltInScriptParams lists them'),
  },
  saveScriptFile: {
    rootPath,
    filePath: z.string().min(1).describe('The file\'s path inside that root, e.g. "com/acme/Escalate.groovy"; missing folders are created'),
    content: z.string().max(MAX_SCRIPT_CHARS).describe('The whole new content of the file'),
    overwrite: z.boolean().optional().describe('Replace the file if it exists (default false: refuse to)'),
  },
};
