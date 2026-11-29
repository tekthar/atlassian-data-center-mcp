import { z } from 'zod';
import { PAGE_SIZE } from './client.js';

const id = (what: string) => z.number().int().positive().describe(what);

const listQuery = (what: string) => ({
  query: z.string().trim().min(1).optional().describe(`Only the ${what} whose name contains this, in any case, from the whole list`),
  page: z.number().int().min(1).optional().describe('The page to read, from 1 (default 1); not used with query'),
  limit: z.number().int().min(1).max(PAGE_SIZE).optional().describe(`How many to list (default 50, up to ${PAGE_SIZE})`),
});

export const roadmapsToolSchemas = {
  getTeams: listQuery('teams'),
  getTeam: { teamId: id('The team id, from roadmaps_getTeams or an issue\'s Team field') },
  getPerson: {
    personId: id('The person id, from roadmaps_getTeam').optional(),
    user: z.string().trim().min(1).optional().describe('A Jira username or user key, instead of personId; leave both out for yourself'),
  },
  getPlans: listQuery('plans'),
  getPlan: { planId: id('The plan id, from roadmaps_getPlans or the id in a plan\'s address (PortfolioPlanView.jspa?id=…)') },
  getHierarchy: {},
};
