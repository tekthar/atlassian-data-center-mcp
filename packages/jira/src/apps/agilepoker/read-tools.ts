import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getRounds } from './round-operations.js';
import { agilePokerToolSchemas as schemas } from './schemas.js';
import { getBoardSettings, getSession, listSessions } from './session-operations.js';

const APP = 'Agile Poker for Jira';
const VISIBLE = 'Only sessions the app shows you, on boards Jira shows you, are read: public sessions, and private and asynchronous ones you run or take part in.';

export function registerAgilePokerReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('agilepoker_listSessions', {
    description: `List the estimation sessions ${APP} keeps for a Jira Software board in the ${context.instanceType}: each session's id, name, kind (interactive, scoped or asynchronous), whether it is public or private, whether it is open or closed, its scrum masters by display name and how many take part. Filter by state. Open one with agilepoker_getSession or agilepoker_getRounds. ${VISIBLE}`,
    inputSchema: z.object(schemas.listSessions),
  }, async (args) => respond(() => listSessions(args), 'Error listing the Agile Poker sessions'));

  tools.registerTool('agilepoker_getSession', {
    description: `Read an ${APP} session: its kind, state, scrum masters and participants by display name, with those who only watch marked, the field its estimates go to, how it suggests a result, whether custom values and the average are allowed, and its reference issues for triangulation. A reference issue Jira's search doesn't find for you is counted in referenceIssuesHidden, without naming it. ${VISIBLE}`,
    inputSchema: z.object(schemas.getSession),
  }, async (args) => respond(() => getSession(args), 'Error reading the Agile Poker session'));

  tools.registerTool('agilepoker_getRounds', {
    description: `Read an ${APP} session's most recent rounds, oldest first: when each started and ended and, for each issue in it, how many voted, whether its estimate was saved and, once the round has ended, each vote and comment by display name. Before a round ends only the count of votes is given. Optionally only the rounds that estimated one issue. Issues Jira's search doesn't find for you are counted in issuesHidden, without naming them. ${VISIBLE}`,
    inputSchema: z.object(schemas.getRounds),
  }, async (args) => respond(() => getRounds(args), 'Error reading the Agile Poker rounds'));

  tools.registerTool('agilepoker_getBoardSettings', {
    description: `Read a Jira Software board's ${APP} settings: the deck of cards its sessions vote with, its sizing technique, whether estimates show by themselves once the last online participant has voted, and the ids of the fields estimates are saved to. Only for a board Jira shows you.`,
    inputSchema: z.object(schemas.getBoardSettings),
  }, async (args) => respond(() => getBoardSettings(args), 'Error reading the Agile Poker board settings'));
}
