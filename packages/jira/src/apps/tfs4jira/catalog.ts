import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * The TFS4JIRA toolset is off by default and offered through the tool search once the app is found. It only reads the
 * check-ins (TFVC changesets and Git commits) the TFS4JIRA Synchronizer links to an issue or a project, and, for Jira
 * administrators, whether the Synchronizer is set up and which projects show the check-ins panel. Nothing is synced,
 * rescanned, tested or changed, and the Synchronizer's key and address are never given.
 */
const TOOLSET = 'tfs4jira_checkins';

export const TFS4JIRA_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'TFS4JIRA Azure DevOps integration: the Azure DevOps and Team Foundation Server check-ins (TFVC '
        + 'changesets and Git commits) linked to an issue or a project, with their files, and whether the TFS4JIRA '
        + 'Synchronizer is set up',
      default: false,
    },
  },
  tools: {
    tfs4jira_getIssueCheckins: { toolset: TOOLSET, access: 'read' },
    tfs4jira_listProjectCheckins: { toolset: TOOLSET, access: 'read' },
    tfs4jira_getSynchronizerSetup: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
  },
};
