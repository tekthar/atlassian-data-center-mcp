import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getStatus, listIncomingMail, listProfiles } from './operations.js';
import { jemhToolSchemas as schemas } from './schemas.js';

const APP = 'Enterprise Mail Handler for Jira (JEMH)';
const ADMINS = 'JEMH answers only system administrators and the Jira administrators it allows.';
const UNSHOWN = 'Senders, recipients, subjects and the mail itself are never given, and any mail address in text '
  + 'is replaced.';

export function registerJemhReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jemh_getStatus', {
    description: `Check whether ${APP} is handling mail in the ${context.instanceType}: when it last received and last sent a mail and how long ago, whether it received one in the last hour, the last error receiving or sending, whether its notification listener is on, and whether Jira has an outgoing mail server and sends mail at all. ${ADMINS}`,
    inputSchema: z.object(schemas.getStatus),
  }, async () => respond(() => getStatus(), 'Error reading JEMH\'s status'));

  tools.registerTool('jemh_listProfiles', {
    description: `List the mail profiles of ${APP} in the ${context.instanceType}, the rules by which it turns mail into issues and comments: each profile's id, name and description. ${ADMINS}`,
    inputSchema: z.object(schemas.listProfiles),
  }, async () => respond(() => listProfiles(), 'Error listing JEMH\'s profiles'));

  tools.registerTool('jemh_listIncomingMail', {
    description: `Read what ${APP} did with the mail a project received in the ${context.instanceType}, newest first, a page at a time: each mail's audit id, when it arrived, its processing state and outcome (such as SUCCESS, REJECTED or HOLD), the issue it was about and the issues it created, commented on or updated, whether it was preprocessed, forwarded, reprocessed or rejected, and any error. Optionally only mail about one issue, with one outcome or state, handled by one profile, or between two days. Issues you may not browse are counted in issuesHidden, without naming them. ${UNSHOWN} JEMH answers its administrators and the project's administrators, and only while its audit of incoming mail is on.`,
    inputSchema: z.object(schemas.listIncomingMail),
  }, async (args) => respond(() => listIncomingMail(args), 'Error reading JEMH\'s mail audit'));
}
