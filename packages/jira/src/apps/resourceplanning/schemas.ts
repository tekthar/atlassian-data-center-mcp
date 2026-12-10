import { z } from 'zod';

export const MAX_TEAMS = 100;
export const MAX_KEYS = 50;
export const MAX_TASKS = 1000;
export const MAX_DAYS = 366;

const projectKey = z.string().trim().max(255).regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as PROJ');
const issueKey = z.string().trim().max(255).regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected an issue key such as PROJ-123');
const username = z.string().trim().min(1).max(255);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a day as YYYY-MM-DD');

export const resourcePlanningToolSchemas = {
  getTeams: {
    teamId: z.string().trim().min(1).max(100).optional().describe('One team, by its id from a list; leave out to list teams'),
    search: z.string().trim().max(255).optional().describe('Only teams whose name contains this'),
    mine: z.boolean().optional().describe('Only the teams you own or belong to (default false: every team)'),
    startAt: z.number().int().min(0).optional().describe('How many to skip, for the next page (default 0)'),
    maxResults: z.number().int().min(1).max(MAX_TEAMS).optional().describe(`How many to give (default 50, up to ${MAX_TEAMS})`),
  },
  getPlannedWork: {
    projectKeys: z.array(projectKey).max(MAX_KEYS).optional().describe('Only work in these projects, e.g. ["PROJ"]'),
    assignees: z.array(username).max(MAX_KEYS).optional().describe('Only work planned for these people, by Jira username'),
    issueKeys: z.array(issueKey).max(MAX_KEYS).optional().describe('Only work on these issues, e.g. ["PROJ-123"]'),
    from: day.optional().describe('Work planned on or after this day (YYYY-MM-DD); give with `to`'),
    to: day.optional().describe('Work planned on or before this day (YYYY-MM-DD); give with `from`'),
    withinOnly: z.boolean().optional().describe('Only work that starts and ends between `from` and `to`, not work that overlaps them (default false)'),
    maxResults: z.number().int().min(1).max(MAX_TASKS).optional().describe(`How many tasks to give (default 200, up to ${MAX_TASKS})`),
  },
  getIssuePlan: {
    issueKey: issueKey.describe('The issue, e.g. PROJ-123'),
    maxHistory: z.number().int().min(0).max(200).optional().describe('How many planning changes to give, newest first (default 20, 0 for none)'),
  },
  getTaskNotes: {
    taskId: z.number().int().positive().describe('The planned task\'s id, from resourceplanning_getPlannedWork or resourceplanning_getIssuePlan'),
  },
  getTimeOff: {
    from: day.describe('The first day (YYYY-MM-DD)'),
    to: day.describe(`The last day (YYYY-MM-DD), up to ${MAX_DAYS} days after \`from\``),
    username: username.optional().describe('Only this person\'s time off, by Jira username'),
  },
  getHolidayCalendars: {},
  getCapacityProfiles: {},
};
