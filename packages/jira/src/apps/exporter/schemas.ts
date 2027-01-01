import { z } from 'zod';

/** How many scheduled exports a page gives when the caller doesn't say, and the most it gives. */
export const DEFAULT_SCHEDULES = 20;
export const MAX_SCHEDULES = 50;
/** How many runs the app keeps in a scheduled export's log answer, newest first. */
export const LOGGED_RUNS = 20;

export const exporterToolSchemas = {
  listScheduledExports: {
    startAt: z.number().int().min(0).max(100000).optional().describe('How many to skip, for paging (default 0)'),
    maxResults: z.number().int().min(1).max(MAX_SCHEDULES).optional()
      .describe(`How many scheduled exports to give, up to ${MAX_SCHEDULES} (default ${DEFAULT_SCHEDULES})`),
  },
  listScheduledExportRuns: {
    scheduleId: z.number().int().min(1).max(2147483647)
      .describe('The scheduled export, by the id exporter_listScheduledExports gives'),
  },
};
