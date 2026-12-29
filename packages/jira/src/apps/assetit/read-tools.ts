import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getAsset, listAssets } from './asset-operations.js';
import { getLicense, listLicenses } from './license-operations.js';
import { HISTORY, LISTED, assetItToolSchemas as schemas } from './schemas.js';
import { listStock } from './stock-operations.js';

const WHO = 'The app answers only people in one of its permission groups, and keeps to the inventories theirs cover.';
const LEFT_OUT = 'Licence keys, who a licence is licensed to, purchase dates, costs and order numbers, suppliers, '
  + 'notes and custom fields are left out.';
const READS = 'Nothing is checked out, checked in, audited, booked or changed.';
const PAGE = 'a page at a time from startAt (20 by default, up to 50), with the total on the first page and '
  + 'nextStartAt when there are more';

export function registerAssetItReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('assetit_listAssets', {
    description: `List the hardware assets kept in IT Assets, License - Asset Management for Jira (AssetIT) in the ${context.instanceType}, newest change first, ${PAGE}: each asset's id, asset tag, name, serial number, model and model number, category, manufacturer, status, location, department and inventory, who or what it is checked out to (a person by display name, a location or another asset), when it was last checked out and is expected back, its warranty in months, whether it can be requested, and its next audit date. Optionally only assets whose name, asset tag or serial number contains some text, or only those checked out. Read one with assetit_getAsset. ${WHO} ${LEFT_OUT} ${READS}`,
    inputSchema: z.object(schemas.listAssets),
  }, async (args) => respond(() => listAssets(args), 'Error listing the AssetIT assets'));

  tools.registerTool('assetit_getAsset', {
    description: `Read a hardware asset kept in IT Assets, License (AssetIT) in the ${context.instanceType}: what assetit_listAssets gives, and also its last audit date, how many times it was checked out, its child assets and the licence seats checked out to it (up to ${LISTED} each, by id and name), the Jira issues linked to it (key and summary), and its latest ${HISTORY} history entries, newest first: when, what happened (such as checkout or checkin), who did it (display name), and the item and the person, location or asset it went to. Someone the app lets see only the assets checked out to them sees only those. Linked issues Jira's search doesn't find for you are counted in linkedIssuesHidden, not named. ${LEFT_OUT} ${READS}`,
    inputSchema: z.object(schemas.getAsset),
  }, async (args) => respond(() => getAsset(args), 'Error reading the AssetIT asset'));

  tools.registerTool('assetit_listLicenses', {
    description: `List the software licences kept in IT Assets, License (AssetIT) in the ${context.instanceType}, ${PAGE}: each licence's id, name, manufacturer, category, department and inventory, how many seats it has, how many are in use and how many are free, its expiration and termination dates, and whether it is maintained and can be reassigned. Optionally only licences whose name contains some text. Read who holds the seats with assetit_getLicense. ${WHO} ${LEFT_OUT} ${READS}`,
    inputSchema: z.object(schemas.listLicenses),
  }, async (args) => respond(() => listLicenses(args), 'Error listing the AssetIT licences'));

  tools.registerTool('assetit_getLicense', {
    description: `Read a software licence kept in IT Assets, License (AssetIT) in the ${context.instanceType}: what assetit_listLicenses gives, and also who holds its seats (up to ${LISTED}, each a person by display name or an asset by id, tag and name, with how many seats), the Jira issues linked to it (key and summary), and its latest ${HISTORY} history entries, newest first. Someone the app lets see only their own licences sees only those holding a seat checked out to them. People Jira doesn't show you are counted in seatHoldersHidden and linked issues its search doesn't find in linkedIssuesHidden, without naming them. ${LEFT_OUT} ${READS}`,
    inputSchema: z.object(schemas.getLicense),
  }, async (args) => respond(() => getLicense(args), 'Error reading the AssetIT licence'));

  tools.registerTool('assetit_listStock', {
    description: `List the accessories, components or consumables kept in IT Assets, License (AssetIT) in the ${context.instanceType}, ${PAGE}: each item's id, name, category, manufacturer, model or item number, location, department and inventory, how many there are, how many are free, the minimum to keep, and lowStock when the free count is at or below it. Optionally only items whose name, category, location, department or manufacturer contains some text: a search looks at 200 items at a time from startAt, gives no total, and its nextStartAt is where to look further. ${WHO} Who has each item, purchase details, suppliers, notes and custom fields are left out. ${READS}`,
    inputSchema: z.object(schemas.listStock),
  }, async (args) => respond(() => listStock(args), 'Error listing the AssetIT stock'));
}
