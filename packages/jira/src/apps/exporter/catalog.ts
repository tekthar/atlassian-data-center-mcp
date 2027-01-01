import type { ToolCatalog } from '@mcp-dc/common';

/*
 * The Exporter toolset is off by default and offered through the tool search once the app is found. It only reads:
 * scheduled exports, the caller's own or, for a Jira administrator, everyone's, and the log of their runs. It exports,
 * schedules, runs and deletes nothing.
 */
const TOOLSET = 'exporter_schedules';

export const EXPORTER_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Exporter for Jira (Export issues to Excel & CSV): scheduled exports, what each exports, when and '
        + 'to whom, and the log of their runs',
      default: false,
    },
  },
  tools: {
    exporter_listScheduledExports: { toolset: TOOLSET, access: 'read' },
    exporter_listScheduledExportRuns: { toolset: TOOLSET, access: 'read' },
  },
};
