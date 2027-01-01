import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { MAX_FOLDERS, MAX_VERSIONS, versionsHierarchyToolSchemas as schemas } from './schemas.js';
import { getTree, listFolders } from './tree-operations.js';

const VERSION = 'its name, Jira id, description, start and release dates and whether it is released or archived, as '
  + 'Jira gives them to you';
const HIDDEN = 'A version Jira doesn\'t show you, or that is gone, is counted in versionsHidden, a folder the project '
  + 'doesn\'t have in foldersNotFound, and what is under either in itemsUnderHidden, with nothing of them given';
const LIMIT = `At most ${MAX_VERSIONS} versions are read from Jira, the nearest the top first; the rest are counted in `
  + 'versionsNotChecked, with what is under them, so read a branch for more';
const TIDY_UP = 'Reading the tree runs the app\'s own tidy-up, as opening its page does: items for versions deleted '
  + 'from Jira are removed, an item whose parent is gone moves to the top, loops are broken and positions renumbered; '
  + 'nothing else is changed';

export function registerVersionsHierarchyReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('versionshierarchy_getTree', {
    description: `Read a project's Versions Hierarchy tree in the ${context.instanceType}: its versions nested under `
      + `other versions and under folders, in the app's order. Each version with ${VERSION}; each folder with its `
      + 'name, id and description. Give versionId for just the branch under one version, with the path above it. '
      + `A project you may not browse is answered as not found. ${HIDDEN}. ${LIMIT}. ${TIDY_UP}.`,
    inputSchema: z.object(schemas.getTree),
  }, async (args) => respond(() => getTree(args), 'Error reading the Versions Hierarchy tree'));

  tools.registerTool('versionshierarchy_listFolders', {
    description: `List a project's Versions Hierarchy folders in the ${context.instanceType}, by name, up to `
      + `${MAX_FOLDERS}: each with its id, name and description, whether or not it is placed in the tree. Use `
      + 'versionshierarchy_getTree for where each sits. A project you may not browse is answered as not found. '
      + 'Nothing is changed.',
    inputSchema: z.object(schemas.listFolders),
  }, async (args) => respond(() => listFolders(args), 'Error listing the Versions Hierarchy folders'));
}
