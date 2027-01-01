import { asArray, asRecord } from '../../tools/context.js';

/*
 * The app's list answer gives the tree's items flat, in the order they were made: each with its id, the id of the Jira
 * version or folder it stands for (`refId`), whether that is a version (`refTypeId` 1) or a folder (2), its parent's
 * item id, none at the top, and its position among its siblings (`sequence`). An item whose parent isn't there is put
 * at the top, as the app's own tree does. Items that only reach each other in a loop are never reached, and left out.
 */
export interface Item { id: string; refId: string; kind: 'version' | 'folder'; parentId?: string; sequence: number }

/** A whole-number id given as a number or a string of digits; nothing for anything else. */
export const idOf = (value: unknown) => {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 ? String(value) : undefined;
  return typeof value === 'string' && /^\d{1,19}$/.test(value.trim()) ? value.trim() : undefined;
};

const KINDS: Record<string, Item['kind']> = { 1: 'version', 2: 'folder' };

function itemOf(value: unknown): Item | undefined {
  const row = asRecord(value);
  const id = idOf(row.id);
  const refId = idOf(row.refId);
  const kind = KINDS[String(row.refTypeId)];
  if (!id || !refId || !kind) return undefined;
  const sequence = typeof row.sequence === 'number' && Number.isFinite(row.sequence) ? row.sequence : 0;
  return { id, refId, kind, parentId: idOf(row.parentId), sequence };
}

const byPosition = (a: Item, b: Item) => a.sequence - b.sequence || Number(a.id) - Number(b.id);

/** The tree the app's items make, walked without looping whatever their parents say. */
export class Tree {
  readonly roots: Item[] = [];
  private readonly byId = new Map<string, Item>();
  private readonly children = new Map<string, Item[]>();

  constructor(rows: unknown) {
    const items = asArray(rows).map(itemOf).filter((item): item is Item => item !== undefined);
    items.forEach((item) => { if (!this.byId.has(item.id)) this.byId.set(item.id, item); });
    for (const item of this.byId.values()) {
      const parent = item.parentId !== undefined && item.parentId !== item.id && this.byId.has(item.parentId)
        ? item.parentId : undefined;
      const siblings = parent === undefined ? this.roots : this.children.get(parent) ?? [];
      siblings.push(item);
      if (parent !== undefined) this.children.set(parent, siblings);
    }
    this.roots.sort(byPosition);
    this.children.forEach((siblings) => siblings.sort(byPosition));
  }

  childrenOf(item: Item): Item[] {
    return this.children.get(item.id) ?? [];
  }

  /** `start` and everything under it, each once, level by level. */
  private walk(start: Item[]): Item[] {
    const seen = new Set<string>();
    const order: Item[] = [];
    for (let level = start; level.length > 0;) {
      const fresh: Item[] = [];
      for (const item of level) {
        if (!seen.has(item.id)) fresh.push(item);
        seen.add(item.id);
      }
      order.push(...fresh);
      level = fresh.flatMap((item) => this.childrenOf(item));
    }
    return order;
  }

  /** How many items are under `item`. */
  size(item: Item): number {
    return this.walk(this.childrenOf(item)).length;
  }

  /** The first item, the nearest the top, that stands for the Jira version `versionId`. */
  findVersion(versionId: string): Item | undefined {
    return this.walk(this.roots).find((item) => item.kind === 'version' && item.refId === versionId);
  }

  /** The items above `item`, the top one first. */
  ancestorsOf(item: Item): Item[] {
    const path: Item[] = [];
    const seen = new Set([item.id]);
    for (let parent = this.parentOf(item); parent && !seen.has(parent.id); parent = this.parentOf(parent)) {
      seen.add(parent.id);
      path.unshift(parent);
    }
    return path;
  }

  private parentOf(item: Item): Item | undefined {
    return item.parentId !== undefined && item.parentId !== item.id ? this.byId.get(item.parentId) : undefined;
  }
}
