import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * Capacity Tracker's toolset is off by default and offered through the tool search once the app is found. It only
 * reads: a board's capacity report, the multi-project reports saved, and the capacity templates. It never saves a
 * capacity, a template, a report, a setting or a day off, and never reads or makes API keys. The templates are read
 * for Jira administrators only, so the permission filter hides those two tools from everyone else.
 */
const TOOLSET = 'capacitytracker_capacity';

export const CAPACITY_TRACKER_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Capacity Tracker: the work each person on a board has left in its active and future sprints or '
        + 'versions against the time they have, the multi-project reports saved, and the capacity templates',
      default: false,
    },
  },
  tools: {
    capacitytracker_getBoardCapacity: { toolset: TOOLSET, access: 'read' },
    capacitytracker_listMultiProjectReports: { toolset: TOOLSET, access: 'read' },
    capacitytracker_listTemplates: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    capacitytracker_getTemplate: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
  },
};
