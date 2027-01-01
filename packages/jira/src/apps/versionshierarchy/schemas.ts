import { z } from 'zod';

/** The most Jira versions one read of a tree asks Jira about; the versions after them are counted, not shown. */
export const MAX_VERSIONS = 200;
/** How many versions are asked about at once. */
export const VERSION_BATCH = 20;
/** The most folders one read of a project's folders gives. */
export const MAX_FOLDERS = 500;

const projectKey = z.string().trim().max(255).regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A Jira project key such as WEB')
  .describe('The project, by key, e.g. "WEB"');

export const versionsHierarchyToolSchemas = {
  getTree: {
    projectKey,
    versionId: z.string().trim().regex(/^\d{1,19}$/, 'A Jira version id such as 10200').optional()
      .describe('Only the branch under this version, by its Jira id, e.g. "10200"; the whole tree when left out'),
  },
  listFolders: { projectKey },
};
