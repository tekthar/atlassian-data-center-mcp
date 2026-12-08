import { AdminAccessError, AdminSession, readAdminSettings } from '../../admin/session.js';
import { ADMIN_PROBE_PATH } from '../../admin/sign-in.js';

/** A Jira that signs `admin` in with the password "right", and opens admin pages once "Administrator Access" passes. */
function fakeJira(options: { account?: string } = {}) {
  const jira = { signedIn: false, elevated: false, calls: [] as string[], passwordsSeen: [] as string[] };
  const reply = (status: number, body: string, headers: Record<string, string> = {}, cookies: string[] = []) => {
    const all = new Headers(headers);
    cookies.forEach((cookie) => all.append('set-cookie', cookie));
    return new Response(status === 204 ? null : body, { status, headers: all });
  };
  const webSudoPage = '<title>Administrator Access - Jira</title><form action="/secure/admin/WebSudoAuthenticate.jspa" method="post"><input type="hidden" name="atl_token" value="t1"><input type="password" name="webSudoPassword"></form>';
  const fetchImpl = async (url: string, init: RequestInit) => {
    const path = url.replace('https://jira.example.com', '');
    const method = init.method ?? 'GET';
    jira.calls.push(`${method} ${path.split('?')[0]}`);
    const hasSession = String((init.headers as Record<string, string>).Cookie ?? '').includes('JSESSIONID=s1');
    if (method === 'POST' && path.startsWith('/rest/tsv/1.0/authenticate')) {
      const { password } = JSON.parse(String(init.body)) as { password: string };
      jira.passwordsSeen.push(password);
      if (password !== 'right') return reply(401, '{"message":"Incorrect username or password.","captchaRequired":false}');
      jira.signedIn = true;
      return reply(200, '{"next":"/"}', { 'content-type': 'application/json' }, ['JSESSIONID=s1; Path=/', 'atlassian.xsrf.token=x1; Path=/']);
    }
    if (path === '/rest/api/2/myself') return hasSession && jira.signedIn ? reply(200, JSON.stringify({ name: options.account ?? 'admin' })) : reply(401, '{}');
    if (method === 'POST' && path === '/secure/admin/WebSudoAuthenticate.jspa') {
      jira.elevated = hasSession && new URLSearchParams(String(init.body)).get('webSudoPassword') === 'right';
      return reply(302, '', { location: `https://jira.example.com${ADMIN_PROBE_PATH}` });
    }
    if (method === 'DELETE' && path === '/rest/auth/1/websudo') { jira.elevated = false; return reply(204, ''); }
    if (method === 'DELETE' && path === '/rest/auth/1/session') { jira.signedIn = false; return reply(204, ''); }
    if (path.startsWith('/secure/admin/')) {
      if (!hasSession || !jira.signedIn) return reply(302, '', { location: 'https://jira.example.com/login.jsp?permissionViolation=true' });
      if (!jira.elevated) return reply(200, webSudoPage, { 'content-type': 'text/html' });
      return path.startsWith('/secure/admin/workflows/ViewWorkflowXml') ? reply(200, '<workflow/>', { 'content-type': 'text/xml' }) : reply(200, '<title>Workflows</title>', { 'content-type': 'text/html' });
    }
    return reply(404, '');
  };
  return { jira, fetchImpl };
}

async function approve(url: string, password: string, origin = new URL(url).origin) {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin }, body: new URLSearchParams({ password }) });
  return { status: response.status, text: await response.text() };
}

describe('AdminSession', () => {
  let clock = 1_000_000;
  const make = (fake = fakeJira(), openBrowser?: (url: string) => boolean) => ({
    fake,
    session: new AdminSession({
      siteBase: () => 'https://jira.example.com', account: async () => 'admin', fetchImpl: fake.fetchImpl, now: () => clock, openBrowser,
      settings: { maxMinutes: 10, approvalWaitMinutes: 10, keepAliveMinutes: 0, openBrowser: true, allowScriptedRules: false },
    }),
  });

  it('asks for a session when a tool needs one, opens the page in the browser, and waits for the person', async () => {
    const opened: string[] = [];
    const { session } = make(fakeJira(), (url) => { opened.push(url); return true; });

    const unapproved = await session.ready('Add a condition', 50);
    expect(unapproved).toMatchObject({ state: 'waiting', openedInBrowser: true, purpose: 'Add a condition' });
    expect(opened).toEqual([unapproved.approvalUrl]);

    const again = session.ready('Something else', 5_000);
    await approve(unapproved.approvalUrl!, 'right');
    expect(await again).toMatchObject({ state: 'active', purpose: 'Add a condition' });
    expect(opened).toHaveLength(1);
    expect((await session.ready('A third thing', 50)).state).toBe('active');
    await session.end('done');
  });

  it('waits for the person, opens the session with their password, and never reports it', async () => {
    const { fake, session } = make();
    const waiting = await session.request('Add a condition to the test workflow', 5);
    expect(waiting).toMatchObject({ state: 'waiting', account: 'admin', minutes: 5, code: expect.stringMatching(/^[A-Z]{4}$/) });
    expect(waiting.approvalUrl).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/approve\/[\w-]+$/);

    const page = await fetch(waiting.approvalUrl!);
    expect(await page.text()).toContain(waiting.code);

    const wrong = await approve(waiting.approvalUrl!, 'wrong');
    expect(wrong.text).toContain('Incorrect username or password. One more try');
    expect((await session.status()).state).toBe('waiting');

    const right = await approve(waiting.approvalUrl!, 'right');
    expect(right.text).toContain('Approved');
    const active = await session.status({ checkJira: true });
    expect(active).toMatchObject({ state: 'active', jiraAdminPagesOpen: true, minutesLeft: 5 });
    expect(JSON.stringify(active)).not.toContain('right');
    expect(fake.jira.passwordsSeen).toEqual(['wrong', 'right']);

    expect((await session.call('GET', '/secure/admin/workflows/ListWorkflows.jspa')).status).toBe(200);
    await session.end('done');
    expect(fake.jira.calls.slice(-2)).toEqual(['DELETE /rest/auth/1/websudo', 'DELETE /rest/auth/1/session']);
    expect((await session.status()).state).toBe('ended');
  });

  it('reaches only the named workflow and issue configuration pages', async () => {
    const { session } = make();
    const { approvalUrl } = await session.request('Check the allowed admin pages');
    await approve(approvalUrl!, 'right');
    expect((await session.call('GET', '/secure/admin/ViewStatuses.jspa')).status).toBe(200);
    expect((await session.call('POST', '/secure/admin/EditCustomFieldOptions!add.jspa?fieldConfigId=1')).status).toBe(200);
    for (const path of [
      '/secure/admin/ViewApplicationProperties.jspa', '/secure/admin/user/UserBrowser.jspa', '/secure/admin/ViewStatusesX.jspa',
      '/secure/project/EditProject.jspa?pid=1', '/secure/admin/../admin/workflows/ListWorkflows.jspa', '/rest/scriptrunner/latest/user/exec/',
    ]) await expect(session.call('POST', path)).rejects.toThrow('Not an allowed admin page');
    await session.end('done');
  });

  it('ends when Jira drops "Administrator Access", and when its time is up', async () => {
    const { fake, session } = make();
    const { approvalUrl } = await session.request('Check the session ends');
    await approve(approvalUrl!, 'right');
    fake.jira.elevated = false;
    await expect(session.call('GET', '/secure/admin/workflows/ListWorkflows.jspa')).rejects.toBeInstanceOf(AdminAccessError);
    expect((await session.status()).endReason).toContain('Jira ended');

    const again = await session.request('Check the time limit', 1);
    await approve(again.approvalUrl!, 'right');
    clock += 61_000;
    await expect(session.call('GET', '/secure/admin/workflows/ListWorkflows.jspa')).rejects.toThrow('No active administrator session');
    expect((await session.status()).endReason).toBe('The time limit was reached.');
  });

  it('gives up after two wrong passwords, and refuses a session for another account', async () => {
    const { session } = make();
    const { approvalUrl } = await session.request('Check refusals');
    await approve(approvalUrl!, 'no');
    const last = await approve(approvalUrl!, 'still no');
    expect(last.text).toContain('Not approved');
    expect((await session.status()).state).toBe('ended');

    const other = make(fakeJira({ account: 'someone-else' }));
    const request = await other.session.request('Check the account');
    expect((await approve(request.approvalUrl!, 'right')).text).toContain('different account');
    expect((await other.session.status()).state).toBe('ended');
  });

  it('refuses posts from other pages, and links that aren\'t the approval link', async () => {
    const { session } = make();
    const { approvalUrl } = await session.request('Check the page guards');
    expect((await approve(approvalUrl!, 'right', 'https://evil.example')).status).toBe(403);
    expect((await fetch(new URL('/approve/guess', approvalUrl!))).status).toBe(404);
    expect((await session.status()).state).toBe('waiting');
    await session.end('done');
  });

  it('caps the length at the setting and reads the settings within bounds', async () => {
    const { session } = make();
    expect((await session.request('Check the cap', 60)).minutes).toBe(10);
    await session.end('done');
    expect(readAdminSettings({})).toEqual({ maxMinutes: 10, approvalWaitMinutes: 10, keepAliveMinutes: 4, openBrowser: true, allowScriptedRules: false });
    expect(readAdminSettings({ JIRA_ADMIN_ACCESS_MINUTES: '30', JIRA_ADMIN_ACCESS_KEEPALIVE_MINUTES: '0' })).toMatchObject({ maxMinutes: 30, keepAliveMinutes: 0 });
    expect(readAdminSettings({ JIRA_ADMIN_ACCESS_OPEN_BROWSER: 'off', JIRA_ADMIN_ALLOW_SCRIPTED_RULES: 'true' })).toMatchObject({ openBrowser: false, allowScriptedRules: true });
    expect(readAdminSettings({ JIRA_ADMIN_ACCESS_MINUTES: '9999' }).maxMinutes).toBe(480);
  });
});
