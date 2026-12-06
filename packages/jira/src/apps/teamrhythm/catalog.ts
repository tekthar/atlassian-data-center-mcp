import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * TeamRhythm's toolset is off by default and offered through the tool search once the app is found. It only reads
 * the retrospectives, action items, retro templates and story map setup TeamRhythm keeps for boards the signed-in
 * user may view.
 */
const TOOLSET = 'teamrhythm_retros';

export const TEAMRHYTHM_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Easy Agile TeamRhythm: a board\'s retrospectives with their cards, votes, comments, groups and mood, the action items they raised, the board\'s retro templates, and how its story map is set up',
      default: false,
    },
  },
  tools: {
    teamrhythm_getRetros: { toolset: TOOLSET, access: 'read' },
    teamrhythm_getRetro: { toolset: TOOLSET, access: 'read' },
    teamrhythm_getActionItems: { toolset: TOOLSET, access: 'read' },
    teamrhythm_getRetroTemplates: { toolset: TOOLSET, access: 'read' },
    teamrhythm_getStoryMap: { toolset: TOOLSET, access: 'read' },
  },
};
