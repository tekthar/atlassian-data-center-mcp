import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * Power Scripts' toolset is off by default and offered through the tool search once the app is found. It only reads
 * where the app runs SIL scripts: listeners, scheduled jobs, issue panels, Live Fields, the startup and shutdown
 * scripts, and a workflow's conditions, validators and post functions. It never changes them, and never runs, checks
 * or debugs a script. The app answers every route they call to Jira administrators only, so the permission filter
 * hides them from anyone else.
 */
const TOOLSET = 'powerscripts_config';

export const POWER_SCRIPTS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Power Scripts for Jira: where SIL scripts run, in listeners, scheduled jobs, issue panels, Live '
        + 'Fields, startup and shutdown, and workflow conditions, validators and post functions',
      default: false,
    },
  },
  tools: {
    powerscripts_getOverview: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    powerscripts_listListeners: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    powerscripts_listScheduledJobs: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    powerscripts_listIssuePanels: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    powerscripts_listLiveFields: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    powerscripts_getWorkflowScripts: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
  },
};
