import { z } from 'zod';
import { configuredItemId, scriptRunnerSharedSchemas } from '@mcp-dc/common';

export const scriptRunnerToolSchemas = {
  ...scriptRunnerSharedSchemas,
  listBuiltInScripts: {
    ...scriptRunnerSharedSchemas.listBuiltInScripts,
    forSpaceAdmins: z.boolean().optional()
      .describe('List the built-in scripts space administrators may run in the spaces they administer, instead of every one (default false)'),
  },
  getListeners: { id: configuredItemId('listener', 'scriptrunner_getListeners') },
  getScriptMacros: {},
  getCqlFunctions: {},
};
