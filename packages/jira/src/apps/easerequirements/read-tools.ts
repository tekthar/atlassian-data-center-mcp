import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getBaseline, listBaselines } from './baseline-operations.js';
import { getRequirementPaths, listProjects } from './operations.js';
import { easeRequirementsToolSchemas as schemas } from './schemas.js';
import { getTree, listChildRequirements } from './tree-operations.js';

const APP = 'easeRequirements - Requirements Management for Jira';

export function registerEaseRequirementsReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('easereq_listProjects', {
    description: `List the projects ${APP} is on for in the ${context.instanceType}, the ones with a requirements tree, with each project's key, name and id. Only projects you may browse are listed; projectsHidden counts the others on the page. Use a key with easereq_getTree or easereq_listBaselines.`,
    inputSchema: z.object(schemas.listProjects),
  }, async (args) => respond(() => listProjects(args), 'Error listing the easeRequirements projects'));

  tools.registerTool('easereq_getTree', {
    description: `Read a project's requirements tree in ${APP}, depth first in the tree's order, a page at a time: its folders, with each one's id, name and description, and the issues filed in them, which may be in other projects, with each one's key, summary and type, and the path of folders above each, from the folder read. Give folderId for one folder and what is below it, foldersOnly for the folder structure alone, and numbered for the tree's numbering in folder names. issuesHidden counts issues on the page that Jira doesn't show you, without naming them.`,
    inputSchema: z.object(schemas.getTree),
  }, async (args) => respond(() => getTree(args), 'Error reading the easeRequirements tree'));

  tools.registerTool('easereq_listChildRequirements', {
    description: `List the child requirements ${APP} nests below an issue in a project's requirements tree, at every level, each with its key, summary and type and the key of the requirement it sits below. issuesHidden counts child requirements Jira doesn't show you, without naming them.`,
    inputSchema: z.object(schemas.listChildRequirements),
  }, async (args) => respond(() => listChildRequirements(args),
    'Error listing the easeRequirements child requirements'));

  tools.registerTool('easereq_getRequirementPaths', {
    description: `Find where an issue sits in the requirements trees of ${APP}: for each project whose tree holds it, the project's key and the path of folders to the issue. An issue can be filed in the trees of several projects. Only projects you may browse are named; treesHidden counts the others.`,
    inputSchema: z.object(schemas.getRequirementPaths),
  }, async (args) => respond(() => getRequirementPaths(args), 'Error finding the easeRequirements paths'));

  tools.registerTool('easereq_listBaselines', {
    description: `List a project's baselines in ${APP}, the snapshots of its requirements tree, with each one's id, name, description, when it was taken and by whom, by display name, its status, such as CREATED, and whether it was signed. The app lists them only to those its baseline permission lets in.`,
    inputSchema: z.object(schemas.listBaselines),
  }, async (args) => respond(() => listBaselines(args), 'Error listing the easeRequirements baselines'));

  tools.registerTool('easereq_getBaseline', {
    description: `Read a baseline of a project in ${APP} and the issues it froze, a page at a time, each with its key, summary, type, revision and the values its fields had then: status, priority, resolution, dates, labels, components, versions, its path in the tree and its description. Fields that can name people, such as the reporter and the assignee, and custom fields are left out and listed in fieldsLeftOut. issuesHidden counts issues on the page that Jira doesn't show you now, without naming them.`,
    inputSchema: z.object(schemas.getBaseline),
  }, async (args) => respond(() => getBaseline(args), 'Error reading the easeRequirements baseline'));
}
