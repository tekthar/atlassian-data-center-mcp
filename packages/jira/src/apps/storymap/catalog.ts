import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Agile User Story Map's toolset is off by default and offered through the tool search once the app is found. It only
 * reads a project's story map: its goals and the issues on each, its personas, milestones and notes. It never
 * creates, moves, changes or deletes any of them, or changes the app's settings.
 */
const TOOLSET = 'storymap_maps';

export const STORY_MAP_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Agile User Story Map, Portfolio Roadmaps & Persona for Jira: a project\'s story map goals and the issues on them, its personas, milestones and notes',
      default: false,
    },
  },
  tools: {
    storymap_listGoals: { toolset: TOOLSET, access: 'read' },
    storymap_listGoalIssues: { toolset: TOOLSET, access: 'read' },
    storymap_listPersonas: { toolset: TOOLSET, access: 'read' },
    storymap_listMilestones: { toolset: TOOLSET, access: 'read' },
    storymap_listNotes: { toolset: TOOLSET, access: 'read' },
  },
};
