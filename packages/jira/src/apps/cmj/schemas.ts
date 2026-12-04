import { z } from 'zod';

export const MAX_SNAPSHOTS = 200;
export const MAX_AUDIT_ENTRIES = 100;
export const MAX_AUDIT_DETAILS = 500;

/** The audit log's sort columns, as CMJ names them (AuditResource.getSortField). */
export const AUDIT_SORT = ['date', 'severity', 'type', 'user'] as const;
export const SNAPSHOT_TYPES = ['system', 'project', 'projectWithIssues'] as const;

const order = z.enum(['asc', 'desc']);
const start = z.number().int().min(0).optional().describe('How many to skip, for the next page (default 0)');

export const cmjToolSchemas = {
  getSnapshots: {
    projectKey: z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as PROJ').optional()
      .describe('Only snapshots that include this project'),
    type: z.enum(SNAPSHOT_TYPES).optional().describe('Only system, project, or project-with-issues snapshots'),
    name: z.string().trim().min(1).max(200).optional().describe('Only snapshots whose name contains this text'),
    limit: z.number().int().min(1).max(MAX_SNAPSHOTS).optional()
      .describe(`Most snapshots to list, newest first (default 50, up to ${MAX_SNAPSHOTS})`),
  },
  getAuditLog: {
    sortBy: z.enum(AUDIT_SORT).optional().describe('Sort by date (default), severity, type or user'),
    order: order.optional().describe('desc (default) or asc'),
    start,
    limit: z.number().int().min(1).max(MAX_AUDIT_ENTRIES).optional()
      .describe(`Entries per page (default 25, up to ${MAX_AUDIT_ENTRIES})`),
  },
  getAuditLogEntry: {
    entryId: z.number().int().positive().describe('The audit log entry, by its id from cmj_getAuditLog'),
    search: z.string().trim().min(1).max(200).optional()
      .describe('Only details whose message contains this text, e.g. a workflow or field name'),
    order: order.optional().describe('Details in date order, asc (default) or desc'),
    start,
    limit: z.number().int().min(1).max(MAX_AUDIT_DETAILS).optional()
      .describe(`Details per page (default 100, up to ${MAX_AUDIT_DETAILS})`),
  },
  getDeploymentStatus: {
    deploymentId: z.number().int().positive()
      .describe('The deployment operation id CMJ answered when the deployment was started through its API'),
  },
};
