import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * BigGantt's toolset is off by default and offered through the tool search once BigGantt is found. BigGantt
 * checks each box's permissions itself, as BigPicture does.
 */
export const BIGGANTT_CATALOG: ToolCatalog = {
  toolsets: {
    biggantt_schedules: { description: 'BigGantt (BigPicture\'s Gantt module): the box hierarchy, one box, the issues a box plans with their start and end dates, the issues scheduled in a date range, and an issue\'s Gantt fields', default: false },
  },
  tools: {
    biggantt_getBoxHierarchy: { toolset: 'biggantt_schedules', access: 'read' },
    biggantt_getBox: { toolset: 'biggantt_schedules', access: 'read' },
    biggantt_getBoxSchedule: { toolset: 'biggantt_schedules', access: 'read' },
    biggantt_getIssuesScheduledBetween: { toolset: 'biggantt_schedules', access: 'read' },
    biggantt_getIssueFields: { toolset: 'biggantt_schedules', access: 'read' },
    biggantt_getAvailableFields: { toolset: 'biggantt_schedules', access: 'read' },
  },
};
