import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Gantt's toolset is off by default and offered through the tool search once the app is found. Gantt and Structure
 * decide what each user sees: a chart, its baselines and its schedule only for a structure the user may view.
 */
const TOOLSET = 'gantt_schedules';

export const GANTT_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Gantt Charts for Structure: Gantt charts, each item\'s scheduled start, finish, duration, progress, slack and critical path, scheduling errors, baselines and how the schedule moved against one, and resource leveling runs',
      default: false,
    },
  },
  tools: {
    gantt_getCharts: { toolset: TOOLSET, access: 'read' },
    gantt_getSchedule: { toolset: TOOLSET, access: 'read' },
    gantt_getBaselines: { toolset: TOOLSET, access: 'read' },
    gantt_compareToBaseline: { toolset: TOOLSET, access: 'read' },
    gantt_getLevelingStatus: { toolset: TOOLSET, access: 'read' },
  },
};
