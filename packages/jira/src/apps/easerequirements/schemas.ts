import { z } from 'zod';

const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]{0,254}$/, 'A Jira project key such as REQ');
const issueKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d{1,18}$/, 'A Jira issue key such as REQ-12');
const startAt = z.number().int().min(0).optional().describe('How many items to skip, for the next page');

export const DEFAULT_PAGE = 100;
export const MAX_PAGE = 500;
export const DEFAULT_PROJECTS = 50;
export const MAX_PROJECTS = 100;

const maxResults = (what: string, max = MAX_PAGE, fallback = DEFAULT_PAGE) => z.number().int().min(1).max(max)
  .optional().describe(`How many ${what} to return, up to ${max}; ${fallback} by default`);

export const easeRequirementsToolSchemas = {
  listProjects: {
    startAt,
    maxResults: maxResults('projects', MAX_PROJECTS, DEFAULT_PROJECTS),
  },
  getTree: {
    projectKey: projectKey.describe('The project whose requirements tree to read, e.g. REQ'),
    folderId: z.string().trim().regex(/^\d{1,18}$/, 'A folder id such as 56, as easereq_getTree gives it').optional()
      .describe('Only the folder with this id and what is below it; the whole tree by default'),
    foldersOnly: z.boolean().optional().describe('List folders only, without the issues filed in them'),
    numbered: z.boolean().optional().describe('Give folder names with the tree\'s numbering, such as "1.2 Login"'),
    startAt,
    maxResults: maxResults('folders and issues'),
  },
  listChildRequirements: {
    projectKey: projectKey.describe('The project whose requirements tree holds the issue, e.g. REQ'),
    issueKey: issueKey.describe('The issue whose child requirements to list, e.g. REQ-12'),
  },
  getRequirementPaths: {
    issueKey: issueKey.describe('The issue to find in the requirements trees, e.g. REQ-12'),
  },
  listBaselines: {
    projectKey: projectKey.describe('The project whose baselines to list, e.g. REQ'),
  },
  getBaseline: {
    projectKey: projectKey.describe('The project the baseline was taken in, e.g. REQ'),
    baselineId: z.string().trim().regex(/^\d{1,18}$/, 'A baseline id such as 17, as easereq_listBaselines gives it')
      .describe('The baseline to read, as easereq_listBaselines gives it'),
    startAt,
    maxResults: maxResults('issues'),
  },
};
