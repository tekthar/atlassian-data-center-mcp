import { z } from 'zod';

export const MAX_ROWS = 2000;
export const DEFAULT_ROWS = 300;
export const ONLY_ROWS = ['alerts', 'milestones', 'unresolved'] as const;

const projectKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as PROJ');

/** A chart is chosen the four ways WBS Gantt-Chart's chart page offers; exactly one of them. */
export const chartSchema = {
  projectKey: projectKey.optional().describe('The project\'s chart, by project key, e.g. PROJ'),
  filterId: z.number().int().positive().optional().describe('A saved Jira filter\'s chart, by filter id'),
  boardId: z.number().int().positive().optional().describe('A WBS Gantt board\'s chart, by board id (the number after BOARD_ in its URL)'),
  myIssues: z.boolean().optional().describe('true for the chart of your own issues'),
};

const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12').describe('The issue, e.g. PROJ-12');

export const wbsGanttToolSchemas = {
  getSchedule: {
    ...chartSchema,
    only: z.enum(ONLY_ROWS).optional()
      .describe('Keep only rows WBS Gantt flags with an alert (late or not started on time), milestones, or unresolved issues'),
    maxRows: z.number().int().min(1).max(MAX_ROWS).optional().describe(`Most rows to return (default ${DEFAULT_ROWS}, up to ${MAX_ROWS})`),
  },
  getDependencies: { ...chartSchema, issueKey },
  getCalendar: {
    projectKey: projectKey.optional().describe('The project whose calendar to read; leave out for the default calendar'),
  },
  getLinkSettings: chartSchema,
};

export type ChartChoice = { projectKey?: string; filterId?: number; boardId?: number; myIssues?: boolean };
