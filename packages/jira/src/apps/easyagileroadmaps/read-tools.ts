import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getIssueSchedule, listScheduledIssues } from './issue-operations.js';
import { getRoadmap } from './roadmap-operations.js';
import {
  DEFAULT_ISSUES, MAX_BOARDS, MAX_VERSION_MARKERS, easyAgileRoadmapsToolSchemas as schemas,
} from './schemas.js';

const BOARD = 'A board Jira Software doesn\'t show you is answered as not found.';
const BAR = 'its start and end dates on the roadmap and its theme ("Issues without themes" for none)';

export function registerEasyAgileRoadmapsReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('easyagileroadmaps_getRoadmap', {
    description: `Read the Easy Agile Roadmaps roadmap of a Jira Software board in the ${context.instanceType}: its themes, the groups its issues are arranged in, by name in roadmap order; its date markers, each with its title, start date and end date if it has one; and its version markers, each read from Jira as you with the version's name, start and release dates and whether it is released or archived. A version Jira doesn't show you is counted in versionMarkersHidden; at most ${MAX_VERSION_MARKERS} versions are read, and the rest are counted in versionMarkersNotRead. Use easyagileroadmaps_listScheduledIssues for the issues on it. ${BOARD} Nothing is changed.`,
    inputSchema: z.object(schemas.getRoadmap),
  }, async (args) => respond(() => getRoadmap(args), 'Error reading the Easy Agile Roadmaps roadmap'));

  tools.registerTool('easyagileroadmaps_listScheduledIssues', {
    description: `List the issues scheduled on a Jira Software board's Easy Agile Roadmaps roadmap in the ${context.instanceType} (${DEFAULT_ISSUES} at a time unless you say): the issues of the board's filter with dates on a roadmap, each by key and summary with its bars on this board, each with ${BAR}. total counts the issues of the board's filter scheduled on any roadmap; one Jira's search doesn't find for you is counted in issuesHidden, and one scheduled only on other boards' roadmaps in issuesOnOtherBoardsOnly. ${BOARD} Nothing is changed.`,
    inputSchema: z.object(schemas.listScheduledIssues),
  }, async (args) => respond(() => listScheduledIssues(args),
    'Error listing the Easy Agile Roadmaps scheduled issues'));

  tools.registerTool('easyagileroadmaps_getIssueSchedule', {
    description: `Read where an issue in the ${context.instanceType} is scheduled on Easy Agile Roadmaps roadmaps: for each board, its name and ${BAR}. A board Jira Software doesn't show you is counted in boardsHidden; at most ${MAX_BOARDS} boards are read, and the rest are counted in boardsNotRead. An issue you may not browse is answered as not found. Nothing is changed.`,
    inputSchema: z.object(schemas.getIssueSchedule),
  }, async (args) => respond(() => getIssueSchedule(args), 'Error reading the Easy Agile Roadmaps issue schedule'));
}
