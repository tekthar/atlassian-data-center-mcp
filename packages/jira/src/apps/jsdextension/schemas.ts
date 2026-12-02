import { z } from 'zod';

const projectKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as SUP')
  .describe('The service desk\'s Jira project, by key, e.g. SUP');

export const jsdExtensionToolSchemas = {
  projectOnly: { projectKey },
  portalVisibility: {
    projectKey: projectKey.optional()
      .describe('Only this service desk\'s portal, by its Jira project key; leave out for every portal with a rule'),
  },
};
