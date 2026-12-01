import { z } from 'zod';
import { isoDate } from '../bigpicture/schemas.js';

const boxId = z.string().regex(/^[\w-]+$/, 'Expected a box id from biggantt_getBoxHierarchy').describe('A box id, from biggantt_getBoxHierarchy');

const issueKey = z.string().regex(/^([A-Za-z][A-Za-z0-9_]*-\d+|\d+)$/, 'Expected a Jira issue key such as PROJ-12, or a BigGantt task id')
  .describe('The Jira issue key, e.g. \'PROJ-12\'; a BigGantt task id works too');

const fieldNames = (fallback: string) => z.array(z.string().min(1)).min(1).max(20).optional()
  .describe(`Fields to read for each issue, by the names biggantt_getAvailableFields lists, such as "Overdue (End Date)" or "Baseline End Date Discrepancy"; leave out for ${fallback}`);

const page = {
  startAt: z.number().int().min(0).optional().describe('Index of the first issue (default 0)'),
  limit: z.number().int().min(1).max(200).optional().describe('Issues per page (default: the server page size)'),
};

export const bigGanttToolSchemas = {
  getBoxHierarchy: {
    includeArchived: z.boolean().optional().describe('Also list archived boxes (default false)'),
  },
  getBox: { boxId },
  getBoxSchedule: { boxId, fieldNames: fieldNames('Key, Summary, Start Date and End Date'), ...page },
  getIssuesScheduledBetween: {
    startDate: isoDate('First day of the range'),
    endDate: isoDate('Last day of the range, on or after the first'),
    fieldNames: fieldNames('Key, Summary, Start Date and End Date'),
    ...page,
  },
  getIssueFields: {
    issueKey,
    fieldNames: z.array(z.string().min(1)).optional().describe('Only these fields, by the names biggantt_getAvailableFields lists; leave out for all'),
  },
  getAvailableFields: {},
};
