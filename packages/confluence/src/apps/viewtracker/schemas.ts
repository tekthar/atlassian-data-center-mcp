import { z } from 'zod';

const spaceKey = z.string().regex(/^~?[A-Za-z0-9_-]+$/, 'Expected a space key such as DOCS');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a date such as 2026-09-30');
const startDate = date.optional().describe('First day of the period, as yyyy-MM-dd (default: 90 days ago)');
const endDate = date.optional().describe('Last day of the period, as yyyy-MM-dd (default: today)');

export const TOP_PAGE_METRICS = ['activeUsers', 'attachments', 'storageIncrease'] as const;
export const TIMELINE_METRICS = ['contentTotal', 'activeUsers', 'attachmentsTotal', 'storageUsage'] as const;
export const TIMESPANS = ['day', 'week', 'month', 'year'] as const;

export type TopPageMetric = typeof TOP_PAGE_METRICS[number];
export type TimelineMetric = typeof TIMELINE_METRICS[number];
export type Timespan = typeof TIMESPANS[number];

export const viewtrackerToolSchemas = {
  getPageAnalytics: {
    pageId: z.string().regex(/^\d+$/, 'Expected a page id such as 98765').describe('The page or blog post whose analytics to read'),
    startDate,
    endDate,
  },
  getSpaceStatus: {
    spaceKey: spaceKey.describe('The space whose status to read, e.g. "DOCS"'),
    startDate,
    endDate,
  },
  getSpaceTopPages: {
    spaceKey: spaceKey.describe('The space whose busiest pages to list, e.g. "DOCS"'),
    metric: z.enum(TOP_PAGE_METRICS).optional()
      .describe('Rank by activeUsers (people active on the page, the default), attachments (attachments added) or storageIncrease (bytes of attachments added)'),
    startDate,
    endDate,
  },
  getSpaceTimeline: {
    spaceKey: spaceKey.describe('The space whose timeline to read, e.g. "DOCS"'),
    metric: z.enum(TIMELINE_METRICS).optional()
      .describe('contentTotal (pages and blog posts, the default), activeUsers, attachmentsTotal or storageUsage (bytes of attachments)'),
    timespan: z.enum(TIMESPANS).optional().describe('One point per day (the default), week, month or year'),
    startDate,
    endDate,
  },
};
