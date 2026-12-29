import { z } from 'zod';

/** The app's own page sizes; a list asks for the smallest that holds what was asked. */
export const PAGE_SIZES = [10, 20, 50] as const;
/** How many rows a list gives when not told. */
export const DEFAULT_ROWS = 20;
/** How many of a licence's seats, or an asset's child assets and licences, a read names. */
export const LISTED = 200;
/** How many history entries a read gives, newest first. */
export const HISTORY = 20;

const JAVA_INT = 2_147_483_647;

const id = (what: string, tool: string) => z.number().int().min(1).max(JAVA_INT)
  .describe(`The ${what}, by the id ${tool} gives`);
const contains = (what: string) => z.string().trim().min(1).max(100).optional()
  .describe(`Only ${what} contains this text`);
const startAt = z.number().int().min(0).max(1_000_000).optional()
  .describe('How many to skip, from 0; the answer\'s nextStartAt gives the next page');
const maxResults = z.number().int().min(1).max(50).optional()
  .describe(`How many to give, up to 50; ${DEFAULT_ROWS} when left out`);

export const STOCK_KINDS = ['accessory', 'component', 'consumable'] as const;
export type StockKind = (typeof STOCK_KINDS)[number];

export const assetItToolSchemas = {
  listAssets: {
    name: contains('assets whose name'),
    assetTag: contains('assets whose asset tag'),
    serial: contains('assets whose serial number'),
    checkedOut: z.boolean().optional()
      .describe('Only assets checked out to a person, a location or another asset (true)'),
    startAt,
    maxResults,
  },
  getAsset: { assetId: id('asset', 'assetit_listAssets') },
  listLicenses: { name: contains('licences whose name'), startAt, maxResults },
  getLicense: { licenseId: id('licence', 'assetit_listLicenses') },
  listStock: {
    kind: z.enum(STOCK_KINDS).describe('Which items: accessories (such as keyboards or chargers), components '
      + '(such as memory or disks that go into assets) or consumables (such as toner or cables)'),
    search: contains('items whose name, category, location, department or manufacturer'),
    startAt,
    maxResults,
  },
};
