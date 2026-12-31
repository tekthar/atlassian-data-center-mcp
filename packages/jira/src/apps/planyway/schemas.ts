import { z } from 'zod';

/** How many planned issues a page gives when the caller doesn't say, and the most it gives. */
export const DEFAULT_ISSUES = 25;
export const MAX_ISSUES = 50;
/** The most parts and epic milestones of one issue the tools give; the rest are counted. */
export const MAX_PARTS = 50;
/** The most project milestones the tools give; the rest are counted. */
export const MAX_MILESTONES = 200;
/** The most timesheet approvals one list gives; the rest are counted. */
export const MAX_APPROVALS = 100;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const date = (what: string) => z.string().trim().regex(DATE, 'A date such as 2027-01-31').optional().describe(what);
const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A Jira project key such as WEB')
  .describe('The project, by key, e.g. "WEB"');

const period = {
  from: date('The first day of the period, as YYYY-MM-DD; give it with to, or neither for every approval'),
  to: date('The last day of the period, as YYYY-MM-DD; give it with from'),
};

export const planywayToolSchemas = {
  listPlannedIssues: {
    projectKey,
    from: date('Only issues planned to end on or after this day, as YYYY-MM-DD'),
    to: date('Only issues planned to start on or before this day, as YYYY-MM-DD'),
    startAt: z.number().int().min(0).max(100000).optional().describe('How many to skip, for paging (default 0)'),
    maxResults: z.number().int().min(1).max(MAX_ISSUES).optional()
      .describe(`How many issues to give, up to ${MAX_ISSUES} (default ${DEFAULT_ISSUES})`),
  },
  getIssuePlan: {
    issueKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'A Jira issue key such as WEB-12')
      .describe('The issue, by key, e.g. "WEB-12"'),
  },
  listProjectMilestones: { projectKey },
  listMyTimesheetApprovals: period,
  listTimesheetApprovalsToReview: period,
};

/** Whether a period is whole and in order: both days or neither, the first not after the last. */
export function periodProblem(args: { from?: string; to?: string }): string | undefined {
  if ((args.from === undefined) !== (args.to === undefined)) return 'Give both from and to, or neither.';
  if (args.from !== undefined && args.to !== undefined && args.from > args.to) return 'from must not be after to.';
  return undefined;
}
