import type { ToolCatalog } from '@mcp-dc/common';

/*
 * The Easy Agile Roadmaps toolset is off by default and offered through the tool search once the app is found. It only
 * reads the roadmaps of the boards Jira Software shows the caller: their themes and markers, and the issues scheduled
 * on them with their dates. The tools schedule, move and save nothing.
 */
const TOOLSET = 'easyagileroadmaps_roadmaps';

export const EASY_AGILE_ROADMAPS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Easy Agile Roadmaps for Jira: a board\'s roadmap with its themes and markers, the issues '
        + 'scheduled on it with their dates and themes, and an issue\'s dates on every roadmap it is on',
      default: false,
    },
  },
  tools: {
    easyagileroadmaps_getRoadmap: { toolset: TOOLSET, access: 'read' },
    easyagileroadmaps_listScheduledIssues: { toolset: TOOLSET, access: 'read' },
    easyagileroadmaps_getIssueSchedule: { toolset: TOOLSET, access: 'read' },
  },
};
