import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Agile Poker's toolset is off by default and offered through the tool search once the app is found. It only reads:
 * a board's estimation sessions and settings, a session's participants and reference issues, and its rounds with the
 * votes cast. It never creates, closes or deletes sessions, never votes, and never changes the app's settings.
 */
const TOOLSET = 'agilepoker_sessions';

export const AGILE_POKER_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Agile Poker for Jira: a board\'s estimation sessions (interactive, scoped and asynchronous), a '
        + 'session\'s participants and reference issues, its rounds with the votes cast once each round has ended, '
        + 'and a board\'s deck and estimation settings',
      default: false,
    },
  },
  tools: {
    agilepoker_listSessions: { toolset: TOOLSET, access: 'read' },
    agilepoker_getSession: { toolset: TOOLSET, access: 'read' },
    agilepoker_getRounds: { toolset: TOOLSET, access: 'read' },
    agilepoker_getBoardSettings: { toolset: TOOLSET, access: 'read' },
  },
};
