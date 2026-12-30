import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { SHARING } from './client.js';
import { listRoadmapIssues } from './issue-operations.js';
import { listRoadmapReleases } from './release-operations.js';
import { getRoadmap, listRoadmaps } from './roadmap-operations.js';
import {
  DEFAULT_ISSUES, DEFAULT_RELEASES, DEFAULT_ROADMAPS, MAX_VERSIONS, portfolioRoadmapsToolSchemas as schemas,
} from './schemas.js';

const ROADMAP = 'its id, title, description, start and end dates, whether it is private, its owner by display name, '
  + 'the projects it covers by key and name (those you may not browse are counted in projectsHidden), how many people '
  + 'or groups it is shared with to view and to edit, which views it has turned on (features timeline, release '
  + 'timeline, release kanban, sprint kanban), and when it was created and last changed';
const ACCESS = `Portfolio Roadmaps answers only people who may use Jira Software or Jira Core, and ${SHARING}.`;
const NOT_FOUND = 'A roadmap you may not see is answered as not found.';

export function registerPortfolioRoadmapsReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('portfolioroadmaps_listRoadmaps', {
    description: `List the Portfolio Roadmaps roadmaps you may see in the ${context.instanceType}, last changed first (${DEFAULT_ROADMAPS} unless you say), optionally only yours or only those shared with you, those covering one project you may browse, or those whose title contains some text. Each gives ${ROADMAP}. Who it is shared with is never named. ${ACCESS} Nothing is changed.`,
    inputSchema: z.object(schemas.listRoadmaps),
  }, async (args) => respond(() => listRoadmaps(args), 'Error listing the Portfolio Roadmaps roadmaps'));

  tools.registerTool('portfolioroadmaps_getRoadmap', {
    description: `Read a Portfolio Roadmaps roadmap in the ${context.instanceType} by the id its list gives: ${ROADMAP}; its features timeline lanes, each with its title, description, the project it belongs to and its containers (groups of bars with their own dates); its release timeline lanes; and its milestones with their dates. A lane of a project you may not browse is counted in lanesHidden, and the containers in it in containersHidden. Use portfolioroadmaps_listRoadmapIssues for the issues on the timeline and portfolioroadmaps_listRoadmapReleases for its releases. ${NOT_FOUND} ${ACCESS} Nothing is changed.`,
    inputSchema: z.object(schemas.getRoadmap),
  }, async (args) => respond(() => getRoadmap(args), 'Error reading the Portfolio Roadmaps roadmap'));

  tools.registerTool('portfolioroadmaps_listRoadmapIssues', {
    description: `List the issues on a Portfolio Roadmaps roadmap's features timeline in the ${context.instanceType}, in lane order (${DEFAULT_ISSUES} bars at a time unless you say), optionally in one lane: each with its key and summary, the lane and container it is in, its start and end dates on the roadmap and its progress. An issue is named only when Jira's search finds it for you; the rest of the page is counted in issuesHidden, and total counts every bar. When it lists a roadmap's bars, Portfolio Roadmaps removes those of issues deleted from Jira, as its own roadmap page does. ${NOT_FOUND} ${ACCESS}`,
    inputSchema: z.object(schemas.listRoadmapIssues),
  }, async (args) => respond(() => listRoadmapIssues(args), 'Error listing the Portfolio Roadmaps roadmap issues'));

  tools.registerTool('portfolioroadmaps_listRoadmapReleases', {
    description: `List the releases on a Portfolio Roadmaps roadmap's release timeline in the ${context.instanceType} (${DEFAULT_RELEASES} unless you say): each is a group of Jira versions from the roadmap's projects, given with its lane and, read from Jira as you, each version's name, project key, description, start and release dates, and whether it is released, archived or overdue. A version Jira doesn't show you is counted in versionsHidden; at most ${MAX_VERSIONS} versions are read, and the rest are counted in versionsNotRead. A release in a lane you may not see is counted in releasesHidden. ${NOT_FOUND} ${ACCESS} Nothing is changed.`,
    inputSchema: z.object(schemas.listRoadmapReleases),
  }, async (args) => respond(() => listRoadmapReleases(args), 'Error listing the Portfolio Roadmaps releases'));
}
