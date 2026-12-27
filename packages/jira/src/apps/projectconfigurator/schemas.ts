import { z } from 'zod';

export const MAX_RUNS = 100;
export const DEFAULT_RUNS = 25;

const name = z.string().trim().min(1).max(255).optional()
  .describe('Only settings whose name contains this text, ignoring case');

export const projectConfiguratorToolSchemas = {
  listHistory: {
    page: z.number().int().min(1).max(10000).optional().describe('Which page, from 1 (the newest runs)'),
    limit: z.number().int().min(1).max(MAX_RUNS).optional()
      .describe(`How many runs a page holds (default ${DEFAULT_RUNS}, up to ${MAX_RUNS})`),
  },
  listExportSettings: { name },
  listImportSettings: { name },
};
