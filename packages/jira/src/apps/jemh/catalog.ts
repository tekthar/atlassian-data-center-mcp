import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * JEMH's toolset is off by default and offered through the tool search once the app is found. It only reads: whether
 * mail is coming in and going out, the mail profiles, and the audit of the mail a project received. It never changes
 * a profile, never delivers, reprocesses or deletes mail, and never reads a mail's content, sender or subject. JEMH
 * answers its status and profiles to Jira administrators only, so the permission filter hides those two from anyone
 * else; a project's administrators may read its mail audit too, so that tool stays listed, and JEMH checks.
 */
const TOOLSET = 'jemh_mail';

export const JEMH_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Enterprise Mail Handler for Jira (JEMH): whether mail is coming in and going out, its mail '
        + 'profiles, and what it did with each mail a project received, without senders, subjects or content',
      default: false,
    },
  },
  tools: {
    jemh_getStatus: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    jemh_listProfiles: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    jemh_listIncomingMail: { toolset: TOOLSET, access: 'read' },
  },
};
