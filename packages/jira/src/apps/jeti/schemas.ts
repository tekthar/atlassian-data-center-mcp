import { z } from 'zod';

export const MAX_EMAILS = 100;
export const DEFAULT_EMAILS = 20;
export const MAX_BODY_CHARS = 10000;
export const DEFAULT_BODY_CHARS = 1000;

/** Email This Issue's audit log types (AuditLogEntry.EmailType). */
export const EMAIL_TYPES = ['OUTGOING', 'INCOMING_ISSUE', 'INCOMING_COMMENT', 'INCOMING_AUDIT_LOG_USER', 'INCOMING_AUDIT_LOG_ADMIN'] as const;
/** How an outgoing email was sent (EmailSource). */
export const EMAIL_SOURCES = ['OPERATION', 'BULK', 'EVENT', 'WORKFLOW', 'AUTOREPLY', 'TEST', 'API', 'PREVIEW'] as const;

const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as SUP-12').describe('The issue, e.g. SUP-12');
const day = (what: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a date such as 2026-11-30').optional().describe(what);

export const jetiToolSchemas = {
  getIssueEmails: {
    issueKey,
    type: z.enum(EMAIL_TYPES).optional().describe(
      'Only this kind: OUTGOING (sent from the issue), INCOMING_ISSUE (created the issue), INCOMING_COMMENT (added as a comment), '
      + 'INCOMING_AUDIT_LOG_USER or INCOMING_AUDIT_LOG_ADMIN (received and only logged)',
    ),
    source: z.enum(EMAIL_SOURCES).optional()
      .describe('Only emails sent this way: OPERATION (by hand), BULK, EVENT (a notification), WORKFLOW, AUTOREPLY, TEST, API or PREVIEW'),
    from: day('Only emails on or after this day (YYYY-MM-DD)'),
    to: day('Only emails on or before this day (YYYY-MM-DD)'),
    limit: z.number().int().min(1).max(MAX_EMAILS).optional().describe(`Most emails to return (default ${DEFAULT_EMAILS}, up to ${MAX_EMAILS})`),
    bodyChars: z.number().int().min(0).max(MAX_BODY_CHARS).optional()
      .describe(`Characters of each email's text to return (default ${DEFAULT_BODY_CHARS}, up to ${MAX_BODY_CHARS}; 0 leaves the text out)`),
  },
  issueKeyOnly: { issueKey },
};
