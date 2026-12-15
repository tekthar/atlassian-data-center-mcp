import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Timetracker's toolset is off by default and offered through the tool search once the app is found. It only reads:
 * the work logged in a date range with the attributes the app adds to each worklog, one worklog by id, and the
 * attributes people may pick. It never logs, copies, moves or deletes work, and leaves out costs and cost rates.
 */
const TOOLSET = 'timetracker_worklogs';

export const TIMETRACKER_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Timetracker: the work logged in a date range, by person, group, project or issue, with the attributes the app adds to each worklog, and the attributes people may pick',
      default: false,
    },
  },
  tools: {
    timetracker_findWorklogs: { toolset: TOOLSET, access: 'read' },
    timetracker_getWorklog: { toolset: TOOLSET, access: 'read' },
    timetracker_getWorklogAttributes: { toolset: TOOLSET, access: 'read' },
  },
};
