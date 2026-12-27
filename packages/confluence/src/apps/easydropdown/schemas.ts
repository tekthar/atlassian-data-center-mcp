import { z } from 'zod';

const spaceKey = z.string().regex(/^~?[A-Za-z0-9_-]{1,255}$/, 'Expected a space key such as DOCS');
const optionName = z.string().trim().min(1).max(255);
const kind = z.enum(['dropdown', 'status']);
const setId = z.string().trim().min(1).max(255)
  .regex(/^[\w.:-]+$/, 'Expected a set id as easydropdown_listSets gives it');

const setOf = {
  kind: kind.describe('Whether the set is for dropdown menus or status menus, as easydropdown_listSets gives it'),
  setId: setId.describe('The set, by the id easydropdown_listSets gives'),
  spaceKey: spaceKey.optional()
    .describe('The space the set is kept for, e.g. "DOCS" (default: a set kept for everyone)'),
};

export const easyDropdownToolSchemas = {
  findPages: {
    dropdownOption: optionName.optional().describe('Pages with a dropdown menu where this option is chosen, by its '
      + 'exact name, e.g. "Approved"; join names with " and " for pages where all of them are chosen'),
    statusOption: optionName.optional().describe('Pages with a status menu set to this option, by its exact name, '
      + 'e.g. "In progress"'),
    spaceKey: spaceKey.optional().describe('Only pages in this space, e.g. "DOCS"'),
    limit: z.number().int().min(1).max(100).optional().describe('Most pages to return (default: the server page size)'),
    start: z.number().int().min(0).optional().describe('How many pages to skip, for the next page of results'),
  },
  listSets: {
    spaceKey: spaceKey.optional().describe('Also list the sets kept for this space, e.g. "DOCS"'),
    kind: kind.optional().describe('Only sets for dropdown menus, or only for status menus (default: both)'),
  },
  getSet: setOf,
  getSetHistory: setOf,
};
