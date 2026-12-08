import { OpenAPI } from '../jira-client/core/OpenAPI.js';
import { request as __request } from '../jira-client/core/request.js';
import { asArray, asRecord } from './context.js';
import { textOrUndefined } from './workflow-operations.js';

/*
 * Requests to the REST resources behind Jira's own admin pages (the workflow designer, field configurations, custom
 * field contexts and options), which a personal access token may use. Jira's XSRF check lets their changes through
 * with `X-Atlassian-Token: no-check`, as its own pages send it.
 */

export type AdminMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface AdminRequest {
  method: AdminMethod;
  /** Under /rest, e.g. /internal/2/fieldConfiguration/-1. */
  url: string;
  query?: Record<string, unknown>;
  body?: unknown;
  mediaType?: string;
}

export const NO_XSRF_CHECK = { 'X-Atlassian-Token': 'no-check' };

function firstReason(body: unknown): string | undefined {
  if (typeof body === 'string') return textOrUndefined(body.replace(/^"|"$/g, ''));
  const record = asRecord(body);
  const fieldErrors = Object.values(asRecord(record.errors)).map(textOrUndefined).filter(Boolean);
  return textOrUndefined(asArray(record.errorMessages)[0]) ?? textOrUndefined(fieldErrors[0]) ?? textOrUndefined(record.message);
}

/**
 * The reason Jira gave for refusing: a bare message, its errorMessages, its field errors or a message property,
 * without a closing full stop, as callers end their sentence themselves.
 */
export const jiraReason = (error: unknown): string | undefined => firstReason(asRecord(error).body)?.trim().replace(/\.$/, '');

/** Sends an admin request, with the XSRF header on changes; `explain` turns Jira's error into one that says why. */
export async function adminRequest<T = unknown>(options: AdminRequest, explain: (error: unknown) => unknown): Promise<T> {
  const headers = options.method === 'GET' ? undefined : NO_XSRF_CHECK;
  try {
    return await __request<T>(OpenAPI, { ...options, headers });
  } catch (error) {
    throw explain(error);
  }
}
