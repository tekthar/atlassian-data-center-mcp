import { z } from 'zod';

export const TEMPLATE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const id = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);

const name = (what: string) => z.string().trim().min(1).max(255).optional()
  .describe(`Only ${what} whose name contains this text, ignoring case`);

export const capacityTrackerToolSchemas = {
  getBoardCapacity: {
    boardId: id.describe('The Jira Software board\'s id'),
    activeOnly: z.boolean().optional()
      .describe('Only the active sprint or version, leaving out the future ones (default false)'),
    workPeriodId: id.optional()
      .describe('Only this sprint or version, by its id as the report lists it under workPeriods or otherWorkPeriods'),
  },
  listMultiProjectReports: { name: name('reports') },
  listTemplates: { name: name('templates') },
  getTemplate: {
    templateId: z.string().trim().regex(TEMPLATE_ID, 'A template id is a UUID')
      .describe('The template\'s id, as capacitytracker_listTemplates gives it'),
  },
};
