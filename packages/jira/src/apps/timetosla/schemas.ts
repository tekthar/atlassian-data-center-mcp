import { z } from 'zod';

/** Time to SLA answers at most 100 issues a page. */
export const MAX_ISSUES = 100;

/** An SLA's state; `atRisk` marks a running or paused SLA in Time to SLA's critical zone, close to breaching. */
export const SLA_STATES = ['running', 'paused', 'notStarted', 'met', 'breached', 'invalid'] as const;
export type SlaState = typeof SLA_STATES[number];
export const SLA_FILTERS = [...SLA_STATES, 'atRisk'] as const;
export type SlaFilter = typeof SLA_FILTERS[number];

const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12').describe('The issue, e.g. PROJ-12');
const slaId = z.number().int().positive();

export const timeToSlaToolSchemas = {
  getIssueSlas: {
    issueKey,
    slaId: slaId.optional().describe('Only this SLA, by its id from tts_getSlaDefinitions; leave out for all of the issue\'s SLAs'),
  },
  findIssueSlas: {
    jql: z.string().trim().min(1).max(4000).describe('The issues to report on, e.g. project = SUP AND resolution is EMPTY'),
    slaId: slaId.optional().describe('Only this SLA, by its id from tts_getSlaDefinitions'),
    states: z.array(z.enum(SLA_FILTERS)).min(1).optional()
      .describe('Keep only SLAs in these states; atRisk is a running or paused SLA close to breaching. The counts by state still cover the whole page'),
    index: z.number().int().min(0).optional().describe('Issues to skip, for the next page (default 0)'),
    max: z.number().int().min(1).max(MAX_ISSUES).optional().describe(`Issues per page (default 50, up to ${MAX_ISSUES}); each issue can have several SLAs`),
  },
  getIssueSlaHistory: {
    issueKey,
    slaId: slaId.describe('The SLA, by its id from tts_getIssueSlas'),
  },
  getSlaDefinitions: {
    slaId: slaId.optional().describe('One SLA definition by id; leave out to list them all'),
    name: z.string().trim().min(1).optional().describe('Only SLAs whose name contains this, in any case'),
  },
  getCalendars: {
    calendarId: z.number().int().positive().optional()
      .describe('One calendar, with its holidays, by its id from this list or tts_getSlaDefinitions; leave out to list them all'),
  },
};
