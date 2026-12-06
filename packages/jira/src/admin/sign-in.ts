import type { CookieClient } from './cookie-client.js';
import { findForm, isWebSudoPage } from './html.js';

/*
 * Opening an administrator session the way Jira's own pages do, with the person's password:
 *   1. sign in through the login page's REST call (Jira 10 and later block the old login.jsp form for programs);
 *   2. check the session belongs to the token's account;
 *   3. pass "Administrator Access" (web sudo) with the classic form, which is what opens /secure/admin pages.
 * The REST elevation call (/rest/tsv/1.0/elevate-permissions/password) answers 204 but doesn't open those pages,
 * so it isn't used. The password is passed in and never kept.
 */

export type SignInOutcome =
  | { ok: true }
  | { ok: false; reason: 'password' | 'two-step' | 'captcha' | 'other-account' | 'no-session' | 'no-elevation' | 'unavailable'; message: string };

/**
 * A small admin page every instance has, used to reach and test "Administrator Access": the XML of Jira's read-only
 * system workflow, "jira".
 */
export const ADMIN_PROBE_PATH = '/secure/admin/workflows/ViewWorkflowXml.jspa?workflowMode=live&workflowName=jira';

const LOGIN_PATH = '/rest/tsv/1.0/authenticate?os_authType=none';
const ELEVATE_FORM = /WebSudoAuthenticate/i;

const messageOf = (text: string): string => {
  try { return String((JSON.parse(text) as { message?: unknown }).message ?? ''); } catch { return ''; }
};

async function signIn(client: CookieClient, username: string, password: string): Promise<SignInOutcome> {
  const reply = await client.request('POST', LOGIN_PATH, { json: { username, password, rememberMe: false, targetUrl: '' } });
  if (/"conversationId"/.test(reply.text)) {
    return { ok: false, reason: 'two-step', message: 'Jira asks for a two-step verification code, which this server can\'t take yet.' };
  }
  if (/"captchaRequired"\s*:\s*true/.test(reply.text)) {
    return { ok: false, reason: 'captcha', message: 'Jira asks for a captcha after failed sign-ins. Sign in to Jira once in a browser, then ask again.' };
  }
  if (reply.status === 404) return { ok: false, reason: 'unavailable', message: 'This Jira has no REST sign-in (it needs the authentication plugin of Jira 9.x or later).' };
  if (reply.status >= 300) return { ok: false, reason: 'password', message: messageOf(reply.text) || `Jira refused the sign-in (HTTP ${reply.status}).` };
  return { ok: true };
}

async function signedInAs(client: CookieClient): Promise<string | undefined> {
  const me = await client.request('GET', '/rest/api/2/myself', { headers: { Accept: 'application/json' } });
  if (me.status !== 200) return undefined;
  try { return String((JSON.parse(me.text) as { name?: unknown }).name ?? '') || undefined; } catch { return undefined; }
}

/** Passes "Administrator Access" with the classic form. True when admin pages open afterwards. */
async function elevate(client: CookieClient, password: string): Promise<boolean> {
  const gate = await client.request('GET', ADMIN_PROBE_PATH);
  if (!isWebSudoPage(gate.text, gate.location) && gate.status === 200) return true;
  const form = findForm(gate.text, ELEVATE_FORM);
  if (!form) return false;
  const action = form.action.startsWith('/') ? form.action : `/secure/admin/${form.action}`;
  await client.request('POST', action, {
    form: { ...form.values, webSudoPassword: password, webSudoDestination: ADMIN_PROBE_PATH, webSudoIsPost: 'false' },
  });
  const after = await client.request('GET', ADMIN_PROBE_PATH);
  return after.status === 200 && !isWebSudoPage(after.text, after.location);
}

/** Signs a session in as `account` and passes "Administrator Access". The password is used only within this call. */
export async function openAdminSession(client: CookieClient, account: string, password: string): Promise<SignInOutcome> {
  const signedIn = await signIn(client, account, password);
  if (!signedIn.ok) return signedIn;
  const who = await signedInAs(client);
  if (!who) return { ok: false, reason: 'no-session', message: 'Jira accepted the password but the session isn\'t signed in.' };
  if (who !== account) return { ok: false, reason: 'other-account', message: 'The session belongs to a different account than the token, so it was closed.' };
  if (!(await elevate(client, password))) {
    return { ok: false, reason: 'no-elevation', message: 'Jira didn\'t open its admin pages for this session: the account may not be a Jira administrator.' };
  }
  return { ok: true };
}

/** Drops "Administrator Access" and signs the session out. Best effort: Jira ends both on its own anyway. */
export async function closeAdminSession(client: CookieClient): Promise<void> {
  await client.request('DELETE', '/rest/auth/1/websudo').catch(() => undefined);
  const out = await client.request('DELETE', '/rest/auth/1/session').catch(() => undefined);
  if (!out || out.status >= 300) {
    const token = client.cookie('atlassian.xsrf.token');
    await client.request('GET', `/secure/Logout!default.jspa${token ? `?atl_token=${encodeURIComponent(token)}` : ''}`).catch(() => undefined);
  }
  client.clear();
}
