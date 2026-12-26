import { z } from 'zod';

export const MAX_MAIL = 100;
export const DEFAULT_MAIL = 25;

export const OUTCOMES = ['BLOCKED', 'CAN_HANDLE', 'DELETED', 'DROPPED', 'DROP_AND_EXIT_GROUP', 'FOLDER_CLOSED',
  'FORWARDED', 'HOLD', 'IGNORED', 'INTERNAL_ERROR', 'REJECTED', 'REMOVED', 'RUNNING', 'SUCCESS', 'UNKNOWN'] as const;
export const STATUSES = ['HOLD', 'STOPPED', 'NOT_PROCESSED', 'PROCESSED', 'RE_PROCESSED', 'RUNNING', 'UNKNOWN',
  'FILTERED', 'DATA_LOSS'] as const;

const day = (what: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'A day such as 2026-12-24').optional()
  .describe(`Only mail received ${what} this day (YYYY-MM-DD, server time)`);

export const jemhToolSchemas = {
  getStatus: {},
  listProfiles: {},
  listIncomingMail: {
    projectKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A Jira project key such as SUP')
      .describe('The project whose received mail to read, e.g. "SUP"'),
    issueKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d{1,18}$/, 'A Jira issue key such as SUP-12')
      .optional().describe('Only mail about this issue, e.g. "SUP-12"; one you may browse'),
    outcome: z.enum(OUTCOMES).optional().describe('Only mail with this outcome, such as REJECTED or SUCCESS'),
    status: z.enum(STATUSES).optional().describe('Only mail in this processing state, such as HOLD or PROCESSED'),
    profileId: z.number().int().min(1).optional()
      .describe('Only mail handled by this profile, by the id jemh_listProfiles gives'),
    fromDate: day('on or after'),
    toDate: day('on or before'),
    page: z.number().int().min(1).optional().describe('Which page, from 1 (the newest mail)'),
    limit: z.number().int().min(1).max(MAX_MAIL).optional()
      .describe(`How many mails a page holds (default ${DEFAULT_MAIL}, up to ${MAX_MAIL})`),
  },
};
