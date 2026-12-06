import { z } from 'zod';

export const MAX_RETROS = 100;
export const MAX_RETROS_SCANNED = 50;
export const MAX_TEMPLATES_PAGE = 200;
export const ACTION_STATUSES = ['open', 'complete', 'all'] as const;

const boardId = z.number().int().positive().describe('The Jira Software board\'s id, from jira_getAgileBoards');

export const teamRhythmToolSchemas = {
  getRetros: {
    boardId,
    maxResults: z.number().int().min(1).max(MAX_RETROS).optional()
      .describe(`Retros to list, newest first (default 25, up to ${MAX_RETROS})`),
  },
  getRetro: {
    retroId: z.number().int().positive().describe('The retro\'s id, from teamrhythm_getRetros'),
  },
  getActionItems: {
    boardId,
    status: z.enum(ACTION_STATUSES).optional().describe('Open, complete or all action items (default open)'),
    maxRetros: z.number().int().min(1).max(MAX_RETROS_SCANNED).optional()
      .describe(`The board's newest retros to look through (default 10, up to ${MAX_RETROS_SCANNED})`),
  },
  getRetroTemplates: {
    boardId,
    page: z.number().int().min(1).max(100).optional().describe('Page to read, from 1 (default 1)'),
    pageSize: z.number().int().min(1).max(MAX_TEMPLATES_PAGE).optional()
      .describe(`Templates per page (default 50, up to ${MAX_TEMPLATES_PAGE})`),
  },
  getStoryMap: { boardId },
};
