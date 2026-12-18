import { z } from 'zod';

export const DEFAULT_PAGE = 50;
export const MAX_PAGE = 200;

const startAt = (what: string) => z.number().int().min(0).optional()
  .describe(`How many ${what} to skip, for the next page`);
const maxResults = (what: string) => z.number().int().min(1).max(MAX_PAGE).optional()
  .describe(`How many ${what} to return, up to ${MAX_PAGE}; ${DEFAULT_PAGE} by default`);

const tree = z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9._-]+$/, 'A tree name such as kepler.home');
// The SIL Manager names a file or directory by its path on the Jira server; the tools keep it to the tree (paths.ts).
const path = z.string().trim().min(1).max(4096).regex(/^[^\r\n]+$/, 'A path on one line');

export const silEngineToolSchemas = {
  listScriptFiles: {
    tree: tree.optional()
      .describe('The SIL Manager tree to list, by the name this tool gives without one; leave out to list the trees'),
    directory: path.optional()
      .describe('A directory in the tree, by the path this tool gives; leave out for the tree\'s top directories'),
    startAt: startAt('entries'),
    maxResults: maxResults('entries'),
  },
  getScriptFile: {
    tree: tree.describe('The SIL Manager tree the file is in, as silengine_listScriptFiles gives it'),
    path: path.describe('The file, by the path silengine_listScriptFiles or silengine_findFieldUsage gives'),
  },
  searchHelp: {
    search: z.string().trim().min(1).max(100)
      .describe('One word to look up, such as a routine name (addComment) or a topic (array, date, webhook)'),
    maxResults: maxResults('articles'),
  },
  getHelpArticle: {
    id: z.string().trim().min(1).max(255).regex(/^[\w:.-]+$/, 'An article id such as routines:abs')
      .describe('The article, by the id silengine_searchHelp gives, such as routines:addComment'),
  },
  getFieldAliases: {
    search: z.string().trim().min(1).max(255).optional()
      .describe('Only the fields whose id, name or alias contains this'),
  },
  findFieldUsage: {
    fieldId: z.string().trim().regex(/^customfield_\d+$/, 'A custom field id such as customfield_10100')
      .describe('The custom field, by id, such as customfield_10100; its aliases are looked up too'),
    startAt: startAt('usages'),
    maxResults: maxResults('usages'),
  },
};
