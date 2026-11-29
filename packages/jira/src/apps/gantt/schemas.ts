import { z } from 'zod';

export const MAX_ROWS = 100;
/** Most rows a filtered request looks through before it pages. */
export const MAX_SCANNED_ROWS = 2000;

const structureId = z.number().int().positive().describe('The structure the chart belongs to, by id from structure_getStructures');
const ganttId = z.number().int().positive().describe('The Gantt chart, by id from gantt_getCharts');
const page = {
  offset: z.number().int().min(0).optional().describe('Rows to skip, for the next page (default 0)'),
  limit: z.number().int().min(1).max(MAX_ROWS).optional().describe(`Rows per page (default 50, up to ${MAX_ROWS})`),
};
const chartRef = { structureId: structureId.optional(), ganttId: ganttId.optional() };

export const SCHEDULE_FILTERS = ['critical', 'errors', 'milestones'] as const;

export const ganttToolSchemas = {
  getCharts: {
    structureId: structureId.optional().describe('Only the chart of this structure'),
    name: z.string().min(1).optional().describe('Only charts with this name'),
    ganttId: ganttId.optional().describe('Only this chart'),
  },
  chartRef,
  getSchedule: {
    ...chartRef,
    only: z.enum(SCHEDULE_FILTERS).optional()
      .describe(`Only rows on the critical path, with a scheduling error, or that are milestones; looks through the first ${MAX_SCANNED_ROWS} rows`),
    maxDepth: z.number().int().min(0).optional().describe('Only rows down to this depth; 0 is the top level'),
    ...page,
  },
  compareToBaseline: {
    baselineId: z.number().int().positive().describe('The baseline, by id from gantt_getBaselines'),
    onlyMoved: z.boolean().optional()
      .describe(`Only rows whose start or finish moved since the baseline; looks through the first ${MAX_SCANNED_ROWS} rows`),
    ...page,
  },
};
