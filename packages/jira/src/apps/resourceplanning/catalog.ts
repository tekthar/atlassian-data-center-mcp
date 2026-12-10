import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Resource Planning's toolset is off by default and offered through the tool search once the app is found. It only
 * reads the teams, planned work, time off, holiday calendars and capacity profiles the app keeps.
 */
const TOOLSET = 'resourceplanning_planning';

export const RESOURCE_PLANNING_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'DevSamurai Resource Planning: teams, the work planned for people and issues day by day, an issue\'s planning history and task notes, time off, holiday calendars and capacity profiles',
      default: false,
    },
  },
  tools: {
    resourceplanning_getTeams: { toolset: TOOLSET, access: 'read' },
    resourceplanning_getPlannedWork: { toolset: TOOLSET, access: 'read' },
    resourceplanning_getIssuePlan: { toolset: TOOLSET, access: 'read' },
    resourceplanning_getTaskNotes: { toolset: TOOLSET, access: 'read' },
    resourceplanning_getTimeOff: { toolset: TOOLSET, access: 'read' },
    resourceplanning_getHolidayCalendars: { toolset: TOOLSET, access: 'read' },
    resourceplanning_getCapacityProfiles: { toolset: TOOLSET, access: 'read' },
  },
};
