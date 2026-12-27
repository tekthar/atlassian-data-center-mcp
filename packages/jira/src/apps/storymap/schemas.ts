import { z } from 'zod';

const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A project key such as SHOP')
  .describe('The project whose story map to read, e.g. "SHOP"');
const startAt = z.number().int().min(0).optional();

export const DEFAULT_GOALS = 50;
export const MAX_GOALS = 200;
export const DEFAULT_ISSUES = 50;
export const MAX_ISSUES = 200;

export const storyMapToolSchemas = {
  listGoals: {
    projectKey,
    search: z.string().trim().min(1).max(255).optional().describe('Only the goals whose summary contains this text'),
    startAt: startAt.describe('How many goals to skip, for the next page'),
    maxResults: z.number().int().min(1).max(MAX_GOALS).optional()
      .describe(`How many goals to return, up to ${MAX_GOALS}; ${DEFAULT_GOALS} by default`),
  },
  listGoalIssues: {
    goalId: z.string().trim().regex(/^\d{1,18}$/, 'A goal id as storymap_listGoals gives it, e.g. "12"')
      .describe('The goal whose issues to list, as storymap_listGoals gives it, e.g. "12"'),
    startAt: startAt.describe('How many issues to skip, for the next page'),
    maxResults: z.number().int().min(1).max(MAX_ISSUES).optional()
      .describe(`How many issues to return, up to ${MAX_ISSUES}; ${DEFAULT_ISSUES} by default`),
  },
  listPersonas: { projectKey },
  listMilestones: { projectKey },
  listNotes: { projectKey },
};
