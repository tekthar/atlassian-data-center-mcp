import type { ToolCatalog } from '@mcp-dc/common';

/*
 * The IT Assets, License toolset is off by default and offered through the tool search once the app is found. It only
 * reads hardware assets, software licences with their seats, and the stock of accessories, components and
 * consumables. Nothing is checked out, checked in, audited, booked or changed, and licence keys, purchase details,
 * notes and custom fields are left out. Anyone may call the tools: the app answers only people in its own permission
 * groups, and the tools add the checks it skips.
 */
const TOOLSET = 'assetit_inventory';

export const ASSETIT_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'IT Assets, License - Asset Management for Jira: hardware assets with who or what has each, their history and linked issues, software licences with their seats and expiry, and the stock of accessories, components and consumables',
      default: false,
    },
  },
  tools: {
    assetit_listAssets: { toolset: TOOLSET, access: 'read' },
    assetit_getAsset: { toolset: TOOLSET, access: 'read' },
    assetit_listLicenses: { toolset: TOOLSET, access: 'read' },
    assetit_getLicense: { toolset: TOOLSET, access: 'read' },
    assetit_listStock: { toolset: TOOLSET, access: 'read' },
  },
};
