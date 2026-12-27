import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Easy Dropdown Menu's toolset is off by default and offered through the tool search once the app is found. It only
 * reads: pages by the options chosen in their dropdowns, and the option sets, their options and their history. None
 * chooses an option or changes a set.
 */
const TOOLSET = 'easydropdown_menus';

export const EASY_DROPDOWN_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Easy Dropdown Menu: find pages by the options chosen in their dropdown and status menus, and read the option sets they choose from, their options, and who changed them and when',
      default: false,
    },
  },
  tools: {
    easydropdown_findPages: { toolset: TOOLSET, access: 'read' },
    easydropdown_listSets: { toolset: TOOLSET, access: 'read' },
    easydropdown_getSet: { toolset: TOOLSET, access: 'read' },
    easydropdown_getSetHistory: { toolset: TOOLSET, access: 'read' },
  },
};
