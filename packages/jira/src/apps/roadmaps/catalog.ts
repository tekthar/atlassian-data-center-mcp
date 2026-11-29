import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Advanced Roadmaps' toolsets are off by default and offered through the tool search once the app is found. Reading
 * teams needs its shared team management global permission; reading plans needs its viewer, user or administrator one.
 */
export const ROADMAPS_CATALOG: ToolCatalog = {
  toolsets: {
    roadmaps_teams: { description: 'Advanced Roadmaps teams: which team owns an issue, team members with their weekly hours and availability, and a person\'s absences and teams', default: false },
    roadmaps_plans: { description: 'Advanced Roadmaps plans: what is in a plan (its projects, boards and filters, the releases it leaves out, and its working and non-working days) and the issue hierarchy above epics', default: false },
  },
  tools: {
    roadmaps_getTeams: { toolset: 'roadmaps_teams', access: 'read' },
    roadmaps_getTeam: { toolset: 'roadmaps_teams', access: 'read' },
    roadmaps_getPerson: { toolset: 'roadmaps_teams', access: 'read' },
    roadmaps_getPlans: { toolset: 'roadmaps_plans', access: 'read' },
    roadmaps_getPlan: { toolset: 'roadmaps_plans', access: 'read' },
    roadmaps_getHierarchy: { toolset: 'roadmaps_plans', access: 'read' },
  },
};
