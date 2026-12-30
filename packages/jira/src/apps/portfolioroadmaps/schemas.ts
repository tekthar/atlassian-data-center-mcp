import { z } from 'zod';

/** How many roadmaps a list gives when the caller doesn't say, and the most it gives. */
export const DEFAULT_ROADMAPS = 25;
export const MAX_ROADMAPS = 50;
/** How many bars a read of a roadmap's issues looks at when the caller doesn't say, and the most it looks at. */
export const DEFAULT_ISSUES = 50;
export const MAX_ISSUES = 100;
/** How many releases a read gives when the caller doesn't say, and the most it gives. */
export const DEFAULT_RELEASES = 20;
export const MAX_RELEASES = 50;
/** The most Jira versions one read of releases asks Jira about; the rest are counted. */
export const MAX_VERSIONS = 100;

/** What the caller may ask the roadmap list to show, and the app's own name for each. */
export const SHOWN = { all: 'all', mine: 'my-roadmap', sharedWithMe: 'shared-with-me' } as const;

const roadmapId = z.number().int().min(1).max(2147483647).describe('The roadmap, by the id its list gives');
const startAt = z.number().int().min(0).max(100000).optional().describe('How many to skip, for paging (default 0)');
const pageOf = (fallback: number, most: number, what: string) => z.number().int().min(1).max(most).optional()
  .describe(`How many ${what} to give, up to ${most} (default ${fallback})`);

export const portfolioRoadmapsToolSchemas = {
  listRoadmaps: {
    show: z.enum(['all', 'mine', 'sharedWithMe']).optional()
      .describe('"all" the roadmaps you may see (default), "mine" those you own, or "sharedWithMe" those shared with '
        + 'you or a group you are in'),
    projectKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A Jira project key such as WEB').optional()
      .describe('Only roadmaps covering this project, by key, e.g. "WEB"'),
    title: z.string().trim().min(1).max(200).optional().describe('Only roadmaps whose title contains this text'),
    startAt,
    maxResults: pageOf(DEFAULT_ROADMAPS, MAX_ROADMAPS, 'roadmaps'),
  },
  getRoadmap: { roadmapId },
  listRoadmapIssues: {
    roadmapId,
    laneId: z.number().int().min(1).max(2147483647).optional()
      .describe('Only the bars in this lane, by the id getRoadmap gives'),
    startAt,
    maxResults: pageOf(DEFAULT_ISSUES, MAX_ISSUES, 'bars'),
  },
  listRoadmapReleases: { roadmapId, startAt, maxResults: pageOf(DEFAULT_RELEASES, MAX_RELEASES, 'releases') },
};
