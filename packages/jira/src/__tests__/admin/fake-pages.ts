import type { AdminResponse, RequestOptions } from '../../admin/cookie-client.js';
import { AdminPages } from '../../admin/pages.js';
import type { AdminSession } from '../../admin/session.js';

export interface SentCall {
  method: string;
  path: string;
  form?: Record<string, string>;
}

export type Route = (call: SentCall) => AdminResponse;

export const page = (text: string, status = 200): AdminResponse => ({ status, contentType: 'text/html', location: '', text });
export const redirect = (location = '/secure/admin/'): AdminResponse => ({ status: 302, contentType: 'text/html', location, text: '' });

/** A form as Jira's admin pages write them, with the form's own anti-forgery token. */
export const form = (action: string, fields: string) =>
  `<form action="${action}" method="post" name="jiraform">${fields}<input type="hidden" name="atl_token" value="t1"><input type="submit" name="Save" value="Save"></form>`;
export const hidden = (name: string, value: string | number) => `<input type="hidden" id="${name}" name="${name}" value="${value}">`;

export const paramOf = (call: SentCall, name: string) => new URLSearchParams(call.path.split('?')[1] ?? '').get(name) ?? undefined;

/**
 * Admin pages over a session whose Jira answers from routes keyed by method and page, e.g. "GET ViewStatuses.jspa",
 * recording every call. A page with no route answers 404.
 */
export function fakePages(routes: Record<string, Route>) {
  const calls: SentCall[] = [];
  const call = async (method: string, path: string, options: RequestOptions = {}): Promise<AdminResponse> => {
    const sent = { method, path, form: options.form };
    calls.push(sent);
    const route = routes[`${method} ${path.split('?')[0].replace('/secure/admin/', '')}`];
    return route ? route(sent) : page('<title>Page not found</title>', 404);
  };
  const session = { call, xsrfToken: () => 'tok' } as unknown as AdminSession;
  /** Calls that change something: a form posted, or a link followed with the anti-forgery token. */
  const writes = () => calls.filter((sent) => sent.method === 'POST' || sent.path.includes('atl_token='));
  return { calls, writes, pages: new AdminPages(session) };
}
