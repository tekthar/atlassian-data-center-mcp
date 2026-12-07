import { gated } from '../../admin/index.js';
import { browserCommand, openInBrowser } from '../../admin/open-browser.js';
import type { AdminSession, AdminStatus } from '../../admin/session.js';
import { scriptedRuleReason } from '../../admin/workflow-xml.js';

const sessionIn = (status: AdminStatus) => {
  const purposes: string[] = [];
  const session = { ready: async (purpose: string) => { purposes.push(purpose); return status; } } as unknown as AdminSession;
  return { session, purposes };
};

describe('gated', () => {
  it('runs the action at once in an active session', async () => {
    const { session, purposes } = sessionIn({ state: 'active' });
    await expect(gated(session, 'add a condition to "Test"', async () => ({ done: true }))()).resolves.toEqual({ done: true });
    expect(purposes).toEqual(['Workflow administration, starting with: add a condition to "Test"']);
  });

  it('runs nothing while the person hasn\'t approved, and says how to carry on', async () => {
    let ran = false;
    const { session } = sessionIn({ state: 'waiting', code: 'ABCD', approvalUrl: 'http://127.0.0.1:1/approve/x', openedInBrowser: true });
    const result = await gated(session, 'copy "Test"', async () => { ran = true; })();
    expect(ran).toBe(false);
    expect(result).toMatchObject({ done: false, approvalRequired: true, state: 'waiting', code: 'ABCD' });
    expect((result as { next: string }).next).toMatch(/open in their browser.*ABCD.*call this tool again/s);
  });

  it('passes on why a session ended', async () => {
    const { session } = sessionIn({ state: 'ended', endReason: 'No approval within 10 minutes.' });
    expect(await gated(session, 'copy "Test"', async () => undefined)()).toMatchObject({ done: false, next: expect.stringContaining('No approval within 10 minutes.') });
  });
});

describe('openInBrowser', () => {
  const url = 'http://127.0.0.1:53416/approve/zqAKbHoosjM-5jw486BtlY9u';

  it('hands the approval page to the system without a shell', () => {
    expect(browserCommand(url, 'win32')).toEqual(['rundll32', ['url.dll,FileProtocolHandler', url]]);
    expect(browserCommand(url, 'darwin')).toEqual(['open', [url]]);
    expect(browserCommand(url, 'linux')).toEqual(['xdg-open', [url]]);
    const launched: string[][] = [];
    const launch = (command: string, args: string[]) => { launched.push([command, ...args]); return { on: () => undefined, unref: () => undefined }; };
    expect(openInBrowser(url, 'linux', launch)).toBe(true);
    expect(launched).toEqual([['xdg-open', url]]);
  });

  it('opens nothing but this server\'s own approval page, and never throws', () => {
    const launch = jest.fn(() => ({ on: () => undefined, unref: () => undefined }));
    for (const other of ['https://evil.example/approve/x', 'http://127.0.0.1:1/approve/x&calc', 'file:///C:/Windows/system32/calc.exe']) {
      expect(openInBrowser(other, 'win32', launch)).toBe(false);
    }
    expect(launch).not.toHaveBeenCalled();
    expect(openInBrowser(url, 'linux', () => { throw new Error('no xdg-open'); })).toBe(false);
  });
});

describe('scriptedRuleReason', () => {
  it('names script rule types and settings that hold code, and lets plain settings and script files pass', () => {
    expect(scriptedRuleReason('com.innovalog.jmwe.jira-misc-workflow-extensions:groovy-validator')).toContain('runs a script');
    expect(scriptedRuleReason('com.atlassian.jira.plugin.system.workflow:onlyassignee-condition')).toBeUndefined();
    expect(scriptedRuleReason('system:permission-condition', { script: 'return true;' })).toContain('"script" setting holds code');
    expect(scriptedRuleReason('system:permission-condition', { permissionKey: 'BROWSE_PROJECTS', scriptFile: 'a.groovy' })).toBeUndefined();
  });
});
