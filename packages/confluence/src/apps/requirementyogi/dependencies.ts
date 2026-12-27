import { asArray, asRecord } from '../../tools/context.js';
import { contentShown } from '../content-access.js';
import { defined, scalar, text } from '../shape.js';
import { spaceShown } from '../space-access.js';
import { callRy, orNotInstalled } from './client.js';
import { originId } from './shape.js';

/*
 * A requirement's dependencies, each way, name other requirements by space and key, in any space, and the app gives
 * them whatever the caller may see. The tools name one only when Confluence shows the caller its space and the page
 * it is defined on: for each space, one search of the app finds where those keys are defined, and one search of
 * Confluence, as the caller, finds which of those pages they may see. Keys and space keys outside strict patterns,
 * and those past the limit, are counted as hidden without being looked up.
 */
type Json = Record<string, unknown>;

const MAX_CHECKED = 50;
const KEYS_PER_SEARCH = 25;
const LOOKUP_KEY = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/;
const SPACE_KEY = /^~?[A-Za-z0-9_-]{1,255}$/;

interface Dependency { key: string; space: string; baseline?: number; relationship?: string }

/** A string literal in the app's search syntax, escaping its quotes and backslashes. */
const quoted = (value: string) => `'${value.replace(/[\\']/g, '\\$&')}'`;

const idOf = (dependency: Dependency) => `${dependency.space}\n${dependency.key}`.toLowerCase();

function dependenciesIn(value: unknown): Dependency[] {
  return asArray(value).map(asRecord).flatMap((ref) => {
    const key = scalar(ref.key)?.toString();
    const space = scalar(ref.spaceKey)?.toString();
    if (!key || !space) return [];
    const baseline = typeof ref.baseline === 'number' ? ref.baseline : undefined;
    return [{ key, space, baseline, relationship: text(ref.relationship, 100) }];
  });
}

/** Where each of these keys is defined in the space, as content ids by lower-cased key. */
async function definedIn(space: string, keys: string[]): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  for (let index = 0; index < keys.length; index += KEYS_PER_SEARCH) {
    const chunk = keys.slice(index, index + KEYS_PER_SEARCH);
    const answer = asRecord(await callRy({
      method: 'GET', url: '/requirement2/{spaceKey}', path: { spaceKey: space },
      query: { q: chunk.map((key) => `key = ${quoted(key)}`).join(' OR '), spaceKey: space, includeArchived: true,
        expand: 'origin', limit: 100 },
    }, orNotInstalled(`The requirements of space ${space} were not found.`)));
    for (const requirement of asArray(answer.results).map(asRecord)) {
      const key = scalar(requirement.key)?.toString().toLowerCase();
      const origin = originId(requirement);
      if (key && origin && String(requirement.spaceKey ?? '').toLowerCase() === space.toLowerCase()) {
        found.set(key, origin);
      }
    }
  }
  return found;
}

/** The dependencies whose space and defining page Confluence shows the caller, by space and key. */
async function shownDependencies(dependencies: Dependency[]): Promise<Set<string>> {
  const bySpace = new Map<string, Dependency[]>();
  for (const dependency of dependencies.filter((each) => LOOKUP_KEY.test(each.key) && SPACE_KEY.test(each.space))) {
    bySpace.set(dependency.space, [...(bySpace.get(dependency.space) ?? []), dependency]);
  }
  const origins = new Map<string, string>();
  for (const [space, inSpace] of bySpace) {
    if (!(await spaceShown(space))) continue;
    const defined = await definedIn(space, [...new Set(inSpace.map((each) => each.key))]);
    for (const dependency of inSpace) {
      const origin = defined.get(dependency.key.toLowerCase());
      if (origin) origins.set(idOf(dependency), origin);
    }
  }
  const pages = await contentShown(origins.values());
  return new Set([...origins].filter(([, origin]) => pages.has(origin)).map(([id]) => id));
}

const shapeDependency = ({ key, space, baseline, relationship }: Dependency) =>
  defined({ key, space, baseline, relationship });

/** A requirement's dependencies, each way, named only when the caller may see where they are defined. */
export async function dependenciesOf(requirement: Json) {
  const outgoing = dependenciesIn(requirement.dependencies);
  const incoming = dependenciesIn(requirement.reverseDependencies);
  const shown = await shownDependencies([...outgoing, ...incoming].slice(0, MAX_CHECKED));
  const visible = (dependencies: Dependency[]) =>
    dependencies.filter((each) => shown.has(idOf(each))).map(shapeDependency);
  const dependsOn = visible(outgoing);
  const dependedOnBy = visible(incoming);
  const hidden = outgoing.length + incoming.length - dependsOn.length - dependedOnBy.length;
  return defined({ dependsOn, dependedOnBy, dependenciesHidden: hidden || undefined });
}
