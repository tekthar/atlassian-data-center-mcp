import { asArray, asRecord } from '../../tools/context.js';
import { peopleNames } from '../lookups.js';
import { defined, scalar } from '../shape.js';
import { requireSpace } from '../space-access.js';
import { callEdm } from './client.js';
import { changedBy, changeOf, optionOf } from './shape.js';

/*
 * The app lists the sets of a kind kept for everyone and, given a space key, those kept for that space, for any key
 * a signed-in user names, so the tools ask Confluence for the space first. A set kept for everyone is listed alone
 * when no space is named, which tells the two apart. A set's options are read with the space it is kept for, which
 * the app checks, and its history, which the app gives for any set id, only after the set was listed for that space
 * or for everyone. Every call reads; none changes a set.
 */
export type SetKind = 'dropdown' | 'status';

const ROUTE: Record<SetKind, string> = { dropdown: 'text', status: 'status' };
const KINDS: SetKind[] = ['dropdown', 'status'];
const MAX_SETS = 200;
const MAX_OPTIONS = 500;
const MAX_CHANGES = 200;

export interface SetRequest {
  kind: SetKind;
  setId: string;
  spaceKey?: string;
}

interface SetName {
  id: string;
  name?: string;
}

/** The sets of a kind the app keeps for everyone, and for the space when its key is given. */
async function setNames(kind: SetKind, spaceKey: string): Promise<SetName[]> {
  const answer = await callEdm({
    method: 'POST', url: `/edm/${ROUTE[kind]}/get-set-names`, body: { spaceKey },
  }, 'The option sets were not found.');
  return asArray(answer).map(asRecord).flatMap((set) => {
    const id = scalar(set.id);
    return id === undefined || id === '' ? [] : [{ id: String(id), name: scalar(set.name)?.toString() }];
  });
}

/** A kind's sets, each said to be kept for everyone or for the space. */
async function setsOfKind(kind: SetKind, spaceKey?: string) {
  const [everyone, inSpace] = await Promise.all([
    setNames(kind, ''), spaceKey ? setNames(kind, spaceKey) : Promise.resolve([]),
  ]);
  const shared = new Set(everyone.map((set) => set.id));
  return [
    ...everyone.map((set) => ({ ...set, kind, keptFor: 'everyone' })),
    ...inSpace.filter((set) => !shared.has(set.id)).map((set) => ({ ...set, kind, keptFor: `space ${spaceKey}` })),
  ];
}

/** The option sets kept for everyone, and for the space when one is named that the caller may see. */
export async function listSets({ spaceKey, kind }: { spaceKey?: string; kind?: SetKind }) {
  if (spaceKey) await requireSpace(spaceKey);
  const sets = (await Promise.all((kind ? [kind] : KINDS).map((each) => setsOfKind(each, spaceKey)))).flat();
  return defined({
    spaceKey,
    sets: sets.slice(0, MAX_SETS).map((set) => defined(set)),
    setsNotListed: sets.length > MAX_SETS ? sets.length - MAX_SETS : undefined,
  });
}

/** The set, once the app lists it for the space the caller may see, or for everyone. */
async function listedSet({ kind, setId, spaceKey }: SetRequest): Promise<SetName> {
  if (spaceKey) await requireSpace(spaceKey);
  const found = (await setNames(kind, spaceKey ?? '')).find((set) => set.id === setId);
  if (found) return found;
  const keptFor = spaceKey ? `everyone or for space ${spaceKey}` : 'everyone';
  const hint = spaceKey ? 'List them with easydropdown_listSets.' : 'Name the space it is kept for.';
  throw new Error(`No ${kind} set ${setId} is kept for ${keptFor}. ${hint}`);
}

const setOf = (set: SetName, { kind, spaceKey }: SetRequest) =>
  defined({ setId: set.id, name: set.name, kind, spaceKey });

/** A set's options, in the order the menu offers them. */
export async function getSet(request: SetRequest) {
  const set = await listedSet(request);
  const answer = await callEdm({
    method: 'POST', url: `/edm/${ROUTE[request.kind]}/get-options-from-set`,
    body: { setId: set.id, spaceKey: request.spaceKey ?? '' },
  }, `The options of set ${set.id} were not found.`);
  const options = asArray(answer).map(optionOf);
  return {
    ...setOf(set, request),
    options: options.slice(0, MAX_OPTIONS),
    ...defined({ optionsNotListed: options.length > MAX_OPTIONS ? options.length - MAX_OPTIONS : undefined }),
  };
}

/** The changes made to a set's options, by whom (display name) and when, as the app keeps them. */
export async function getSetHistory(request: SetRequest) {
  const set = await listedSet(request);
  const answer = asRecord(await callEdm({
    method: 'GET', url: `/history/${ROUTE[request.kind]}`, query: { setId: set.id },
  }, `The history of set ${set.id} was not found.`));
  const changes = asArray(answer.historyList).slice(0, MAX_CHANGES);
  const names = await peopleNames(changes.map(changedBy).filter((name): name is string => name !== undefined));
  const total = asArray(answer.historyList).length;
  return {
    ...setOf(set, request),
    changes: changes.map((change) => changeOf(change, names)),
    ...defined({ changesNotListed: total > MAX_CHANGES ? total - MAX_CHANGES : undefined }),
  };
}
