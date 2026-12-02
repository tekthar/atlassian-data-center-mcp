import { z } from 'zod';

export const MAX_LOG_ENTRIES = 100;
/** Jira Workflow Toolbox's own names for the kinds of workflow function its audit log records. */
export const FUNCTION_KINDS = ['postFunction', 'condition', 'validator'] as const;
/** Automation rule trigger types, as Jira Workflow Toolbox names them. */
export const TRIGGER_TYPES = [
  'FIELD_CHANGED_EVENT', 'ISSUE_EVENT', 'ISSUE_TRANSITIONED_EVENT', 'PROJECT_EVENT', 'SCHEDULED', 'SYSTEM_EVENT', 'MANUAL',
] as const;

const dateTime = (what: string) => z.string().datetime({ offset: true }).optional()
  .describe(`${what}, as an ISO date and time with its offset, e.g. 2026-12-01T09:00:00+01:00`);
const id = (what: string) => z.number().int().positive().describe(what);
const nameFilter = z.string().trim().min(1).max(200).optional().describe('Only those whose name contains this text');

export const jwtToolSchemas = {
  searchAuditLog: {
    search: z.array(z.string().trim().min(1).max(200)).max(10).optional()
      .describe('Words to look for, such as an issue key (PROJ-12), a username or a function name; Jira Workflow Toolbox matches them against each entry\'s issue key, user and function name'),
    kinds: z.array(z.enum(FUNCTION_KINDS)).min(1).optional().describe('Only these kinds of workflow function'),
    onlyErrors: z.boolean().optional().describe('Only entries where the function failed (default false)'),
    from: dateTime('Only entries from this time'),
    to: dateTime('Only entries up to this time'),
    page: z.number().int().min(0).optional().describe('Page of results, from 0 (default 0)'),
    limit: z.number().int().min(1).max(MAX_LOG_ENTRIES).optional().describe(`Entries per page (default 25, up to ${MAX_LOG_ENTRIES})`),
    withConfiguration: z.boolean().optional()
      .describe('Also give each entry\'s configuration: the expressions it ran and what they evaluated to (default false)'),
  },
  getAutomationRules: {
    name: nameFilter,
    active: z.boolean().optional().describe('Only active (true) or inactive (false) rules'),
    triggerTypes: z.array(z.enum(TRIGGER_TYPES)).min(1).optional().describe('Only rules with these triggers'),
    start: z.number().int().min(0).optional().describe('How many rules to skip, for the next page (default 0); a page is 20 rules'),
  },
  getAutomationRule: { ruleId: id('The rule id, from jwt_getAutomationRules') },
  getConnections: { name: nameFilter },
  getRemoteActions: { name: nameFilter },
};
