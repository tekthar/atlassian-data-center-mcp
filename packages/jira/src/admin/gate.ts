import { JIRA_ADMIN_PERMISSIONS as ADMIN } from '../permissions.js';
import type { AdminSession, AdminStatus } from './session.js';

/*
 * Running an elevated tool: at once in an active administrator session, otherwise after asking the person for one.
 */

/** How long an elevated tool waits for the person inside one call; clients usually allow a call 60 seconds. */
export const APPROVAL_WAIT_MS = 40_000;

export const ELEVATED = 'Elevated: needs Jira administrator access. Without a session it asks the person for one (the approval page opens in their browser) and waits up to 40 seconds; if they haven\'t approved by then, it says so: tell them the code, then call it again with the same arguments.';
/** A catalog entry for an elevated tool. */
export const elevated = (toolset: string, access: 'read' | 'write' | 'destructive', anyOfPermissions: readonly string[] = ADMIN) => ({ toolset, access, anyOfPermissions, elevated: true });

export function waitingStep(status: AdminStatus): string {
  const where = status.openedInBrowser ? 'The approval page is open in their browser' : `Give them the link ${status.approvalUrl}`;
  return `${where}. Tell them the code ${status.code} and what you need administrator access for; they check the code and type their Jira password there, which never reaches you.`;
}

/**
 * Runs an elevated action: at once in an active session, otherwise after asking the person for one and waiting a
 * while. When they haven't approved yet, nothing runs and the reply says how to carry on.
 */
export function gated<T>(session: AdminSession, purpose: string, action: () => Promise<T>, waitMs = APPROVAL_WAIT_MS) {
  return async () => {
    const status = await session.ready(`Jira administration, starting with: ${purpose}`, waitMs);
    if (status.state === 'active') return action();
    const next = status.state === 'waiting'
      ? `Nothing was done yet: the person hasn't approved. ${waitingStep(status)} Then call this tool again with the same arguments.`
      : `Nothing was done: ${status.endReason ?? 'no session.'} Calling this tool again asks the person once more.`;
    return { done: false, approvalRequired: true, state: status.state, code: status.code, approvalUrl: status.approvalUrl, openedInBrowser: status.openedInBrowser, approveBy: status.approveBy, next };
  };
}
