import { z } from 'zod';

export const MAX_PAGE = 100;
export const DEFAULT_PAGE = 25;

/** The app's triggers, by the id it stores. */
export const TRIGGERS = {
  manual: 1, release: 2, scheduled: 3, webhook: 4, cron: 5, versionCreated: 6, sprintCompleted: 7, sprintStarted: 8,
} as const;

/** The app's template types, by the id it stores. */
export const TEMPLATE_TYPES = {
  customized: 0, email: 1, pdf: 2, confluence: 3, markdown: 4, json: 5, serviceDesk: 6, html: 7,
  releaseNotification: 8, confluenceNewEditor: 9, word: 10, slack: 11, linkedIn: 12, googleSlides: 13, video: 14,
  msTeams: 15, zendesk: 16, subscriptionConfirmation: 17, restrictedReleaseLink: 18,
} as const;

export const EXECUTION_STATUSES = ['SUCCESS', 'FAILURE', 'IN_PROGRESS'] as const;

type Names<T> = [keyof T & string, ...(keyof T & string)[]];
const names = <T extends object>(value: T) => Object.keys(value) as Names<T>;

const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A Jira project key such as WEB')
  .describe('The project, by key, e.g. "WEB"');
const id = (what: string, tool: string) => z.number().int().min(1).max(Number.MAX_SAFE_INTEGER)
  .describe(`The ${what}, by the id ${tool} gives`);
const name = (what: string) => z.string().trim().min(1).max(100).optional()
  .describe(`Only ${what} whose name contains this text, ignoring case`);
const paging = {
  page: z.number().int().min(1).optional().describe('Which page, from 1'),
  limit: z.number().int().min(1).max(MAX_PAGE).optional()
    .describe(`How many a page holds (default ${DEFAULT_PAGE}, up to ${MAX_PAGE})`),
};

export const releaseNotesToolSchemas = {
  listRules: {
    projectKey,
    name: name('rules'),
    trigger: z.enum(names(TRIGGERS)).optional().describe('Only rules with this trigger'),
    enabled: z.boolean().optional().describe('Only rules that are on (true) or off (false)'),
    ...paging,
  },
  getRule: { projectKey, ruleId: id('rule', 'releasenotes_listRules') },
  listTemplates: {
    projectKey,
    name: name('templates'),
    type: z.enum(names(TEMPLATE_TYPES)).optional().describe('Only templates of this type'),
    ...paging,
  },
  getTemplate: { projectKey, templateId: id('template', 'releasenotes_listTemplates') },
  listExecutions: {
    projectKey,
    rule: name('runs of rules'),
    status: z.enum(EXECUTION_STATUSES).optional().describe('Only runs that ended this way'),
    trigger: z.enum(names(TRIGGERS)).optional().describe('Only runs started by this trigger'),
    ...paging,
  },
};
