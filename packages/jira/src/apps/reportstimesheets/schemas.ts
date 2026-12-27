import { z } from 'zod';

export const reportsTimesheetsToolSchemas = {
  listReports: {
    scope: z.enum(['saved', 'shared', 'all']).optional()
      .describe('saved: the reports you saved; shared: those others shared with you; all, the default: both'),
  },
  listTeams: {
    scope: z.enum(['own', 'shared', 'all']).optional()
      .describe('own: the teams you made; shared: those others shared with you; all, the default: both'),
  },
  listTimesheetApprovals: {
    state: z.enum(['pending', 'past']).optional()
      .describe('pending, the default: the timesheets waiting for your approval; past: those already approved or rejected'),
  },
};
