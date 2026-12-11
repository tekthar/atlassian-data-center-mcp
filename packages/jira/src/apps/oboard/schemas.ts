import { z } from 'zod';

export const MAX_ELEMENTS = 100;
export const MAX_OWNERS = 20;
export const MAX_CHECKINS = 100;
export const MAX_COMMENTS = 100;

const workspaceId = z.number().int().min(1).describe('The workspace\'s id, from oboard_getWorkspaces');
const elementId = z.number().int().min(1).describe('The objective\'s or key result\'s id, from oboard_searchElements');
const ids = (what: string) => z.array(z.number().int().min(1)).min(1).max(50).optional().describe(what);
const startAt = z.number().int().min(0).optional().describe('How many to skip, for the next page (default 0)');

export const oboardToolSchemas = {
  getWorkspaces: {
    query: z.string().trim().max(255).optional().describe('Only workspaces whose name contains this'),
  },
  getIntervals: { workspaceId },
  searchElements: {
    workspaceId,
    intervalIds: ids('Only these intervals, such as Q1 2027, by their ids from oboard_getIntervals (default: every interval)'),
    query: z.string().trim().max(255).optional().describe('Only elements whose name contains this'),
    owners: z.array(z.string().trim().min(1).max(255)).min(1).max(MAX_OWNERS).optional()
      .describe('Only elements these people own, by Jira username or user key'),
    groupIds: ids('Only elements these OKR in Jira groups own, by the ids elements give for their groups'),
    levelIds: ids('Only elements at these levels, such as company or team objectives, by the app\'s level ids'),
    labelIds: ids('Only elements with these labels, by the ids elements give for their labels'),
    withChildren: z.boolean().optional().describe('Also give each element\'s key results and sub-objectives (default false)'),
    maxResults: z.number().int().min(1).max(MAX_ELEMENTS).optional()
      .describe(`How many elements to give (default 50, up to ${MAX_ELEMENTS})`),
    startAt,
  },
  getElement: { workspaceId, elementId },
  getCheckins: {
    workspaceId,
    elementId,
    maxResults: z.number().int().min(1).max(MAX_CHECKINS).optional()
      .describe(`How many check-ins to give (default 20, up to ${MAX_CHECKINS})`),
    startAt,
  },
  getComments: {
    workspaceId,
    elementId,
    maxResults: z.number().int().min(1).max(MAX_COMMENTS).optional()
      .describe(`How many comment threads to give (default 20, up to ${MAX_COMMENTS})`),
    startAt,
  },
};
