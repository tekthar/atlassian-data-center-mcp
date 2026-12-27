import { z } from 'zod';

/** A requirement key: letters and digits, with spaces, underscores, dots, colons and dashes after the first. */
export const REQUIREMENT_KEY = /^[\p{L}\p{N}_][\p{L}\p{N} _.:-]{0,199}$/u;

const spaceKey = z.string().regex(/^~?[A-Za-z0-9_-]{1,255}$/, 'Expected a space key such as DOCS');
const requirementKey = z.string().trim().regex(REQUIREMENT_KEY, 'Expected a requirement key such as REQ-001');
const baseline = z.number().int().min(1).max(1_000_000);

export const requirementYogiToolSchemas = {
  searchRequirements: {
    spaceKey: spaceKey.describe('The space whose requirements to search, e.g. "DOCS"'),
    query: z.string().max(2000).optional().describe('A query in Requirement Yogi\'s search syntax, e.g. '
      + '"key ~ \'REQ-%\'", "@Category = \'Security\'", "text ~ \'login\'" or "jira = \'PROJ-12\'", joined with AND, '
      + 'OR and NOT (default: every requirement in the space)'),
    baseline: baseline.optional().describe('Search the requirements frozen in this baseline of the space, by its '
      + 'number from requirementyogi_listBaselines (default: the current requirements)'),
    includeArchived: z.boolean().optional().describe('Also find archived requirements (default: false)'),
    limit: z.number().int().min(1).max(100).optional().describe('Most requirements to return (default: the server '
      + 'page size)'),
    start: z.number().int().min(0).optional().describe('How many requirements to skip, for the next page'),
  },
  getRequirement: {
    spaceKey: spaceKey.describe('The space the requirement is in, e.g. "DOCS"'),
    key: requirementKey.describe('The requirement\'s key, e.g. "REQ-001"'),
    baseline: baseline.optional().describe('Read it as frozen in this baseline of the space (default: as it is now)'),
  },
  listBaselines: {
    spaceKey: spaceKey.describe('The space whose baselines to list, e.g. "DOCS"'),
  },
};
