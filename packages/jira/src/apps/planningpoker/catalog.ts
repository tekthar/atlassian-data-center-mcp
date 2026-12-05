import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Planning Poker's toolset is off by default and offered through the tool search once the app is found. It only
 * reads the estimation games Planning Poker shows the signed-in user: their issues, players, rounds and votes.
 */
const TOOLSET = 'planningpoker_estimation';

export const PLANNING_POKER_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Planning Poker: estimation games, the issues each still has to estimate, the current round, finished rounds with every player\'s vote and the accepted estimate, and how an issue was estimated',
      default: false,
    },
  },
  tools: {
    planningpoker_getGames: { toolset: TOOLSET, access: 'read' },
    planningpoker_getGame: { toolset: TOOLSET, access: 'read' },
    planningpoker_getRounds: { toolset: TOOLSET, access: 'read' },
    planningpoker_findIssueEstimates: { toolset: TOOLSET, access: 'read' },
  },
};
