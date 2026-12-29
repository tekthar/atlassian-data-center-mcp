import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getBoardCapacity } from './board-operations.js';
import { listMultiProjectReports } from './report-operations.js';
import { capacityTrackerToolSchemas as schemas } from './schemas.js';
import { MAX_ISSUES } from './shape.js';
import { getTemplate, listTemplates } from './template-operations.js';

const ADMINS = 'Read for Jira administrators only, as templates set the capacity of people from across Jira.';
const READS = 'Nothing is saved: no capacity, template, report, setting or day off changes.';

export function registerCapacityTrackerReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('capacitytracker_getBoardCapacity', {
    description: `Read Capacity Tracker's capacity report for a Jira Software board in the ${context.instanceType}: for each of the board's active and future sprints (or versions, for a Kanban board), the template it uses and, for each person with work in it, by display name, the capacity they have left, the hours and story points assigned to them that remain, the working days they have left, and their remaining issues (key, summary, status, type, hours left, story points; up to ${MAX_ISSUES} each), with a row for unassigned issues. Also the team's working days and days off, whether capacity is counted in hours or story points, and the board's other sprints or versions. Optionally only the active sprint or version, or one by id. Only for a board Jira shows you; people Jira doesn't show you are counted in peopleHidden and issues its search doesn't find for you in issuesHidden, without naming them. ${READS}`,
    inputSchema: z.object(schemas.getBoardCapacity),
  }, async (args) => respond(() => getBoardCapacity(args), 'Error reading Capacity Tracker\'s report'));

  tools.registerTool('capacitytracker_listMultiProjectReports', {
    description: `List the multi-project reports saved in Capacity Tracker in the ${context.instanceType}: each report's id, name, who created and last changed it (display names) and when, and the boards it covers, with the board's name, project key and whether it takes all, the active or chosen sprints or versions. Optionally only reports whose name contains some text. Boards Jira doesn't show you are counted in boardsHidden, a project you may not browse isn't named, and a report none of whose boards you may see is counted in reportsHidden. Read each board's figures with capacitytracker_getBoardCapacity. ${READS}`,
    inputSchema: z.object(schemas.listMultiProjectReports),
  }, async (args) => respond(() => listMultiProjectReports(args), 'Error listing Capacity Tracker\'s reports'));

  tools.registerTool('capacitytracker_listTemplates', {
    description: `List the capacity templates saved in Capacity Tracker in the ${context.instanceType}: each template's id and name, and who created and last changed it (display names) and when. Optionally only templates whose name contains some text. Read one with capacitytracker_getTemplate. ${ADMINS} ${READS}`,
    inputSchema: z.object(schemas.listTemplates),
  }, async (args) => respond(() => listTemplates(args), 'Error listing Capacity Tracker\'s templates'));

  tools.registerTool('capacitytracker_getTemplate', {
    description: `Read a capacity template saved in Capacity Tracker in the ${context.instanceType}: its default capacity, its roles, and each person in it by display name with their role, capacity per day and whether they work the team's days or their own. A person's own week days and days off are left out, and people Jira doesn't show you are counted in peopleHidden. ${ADMINS} ${READS}`,
    inputSchema: z.object(schemas.getTemplate),
  }, async (args) => respond(() => getTemplate(args), 'Error reading Capacity Tracker\'s template'));
}
