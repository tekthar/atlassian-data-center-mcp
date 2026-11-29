import { asArray, asRecord } from '../../tools/context.js';
import { callAssets } from './client.js';
import { attributeNames, defined, describeObject, objectRef } from './describe.js';

/*
 * Objects are read through GET /aql/objects, which answers an ObjectListResultEntry: objectEntries, the type
 * attributes when includeTypeAttributes is set, and totalFilterCount. One object is read the same way, by
 * `objectId = N` or `Key = "K"`, because GET /object/{id} also records the object as recently viewed by the caller.
 * What references an object is AQL's outboundReferences(): the objects with a reference out to it.
 */

const REFERENCED_BY = 25;

interface AqlSearch {
  aql: string;
  schemaId?: number;
  page?: number;
  perPage?: number;
}

async function runAql({ aql, schemaId, page = 1, perPage = 25 }: AqlSearch, withAttributes: boolean, subject: string) {
  return asRecord(await callAssets({
    method: 'GET',
    url: '/aql/objects',
    query: defined({
      qlQuery: aql, objectSchemaId: schemaId, page, resultPerPage: perPage,
      includeAttributes: withAttributes, includeTypeAttributes: withAttributes,
    }),
  }, subject));
}

const nextPage = (total: unknown, page: number, perPage: number) =>
  (typeof total === 'number' && page * perPage < total ? page + 1 : undefined);

/** Objects matching an AQL query, a page at a time, with their attributes and how many match in all. */
export async function searchObjects(search: AqlSearch) {
  const page = search.page ?? 1;
  const perPage = search.perPage ?? 25;
  const found = await runAql({ ...search, page, perPage }, true, 'The AQL search');
  const names = attributeNames(found.objectTypeAttributes);
  return defined({
    aql: search.aql,
    total: found.totalFilterCount,
    page,
    nextPage: nextPage(found.totalFilterCount, page, perPage),
    objects: asArray(found.objectEntries).map((object) => describeObject(object, names)),
  });
}

const aqlFor = (object: string) => (/^\d+$/.test(object) ? `objectId = ${object}` : `Key = "${object.toUpperCase()}"`);

/** Finds one object by key or id, with its attributes and their names when asked. */
export async function findObject(object: string, withAttributes = false) {
  const found = await runAql({ aql: aqlFor(object), perPage: 1 }, withAttributes, `Object ${object}`);
  const entry = asArray(found.objectEntries)[0];
  if (!entry) throw new Error(`Object ${object} was not found, or Assets does not let you see it. Check the key or id.`);
  return { entry, names: attributeNames(found.objectTypeAttributes) };
}

async function referencesTo(id: unknown) {
  const found = await runAql({ aql: `object HAVING outboundReferences(objectId = ${Number(id)})`, perPage: REFERENCED_BY }, false, `Object ${id}`);
  const objects = asArray(found.objectEntries).map(objectRef);
  return defined({ total: found.totalFilterCount, objects, more: objects.length < Number(found.totalFilterCount) ? true : undefined });
}

/** One object with its attribute values, the objects it references among them, and the objects that reference it. */
export async function getObject(object: string) {
  const { entry, names } = await findObject(object, true);
  const described = describeObject(entry, names);
  const referencedBy = await referencesTo(asRecord(entry).id).catch(() => undefined);
  return defined({
    ...described,
    referencedBy,
    note: referencedBy ? undefined : 'Assets did not say which objects reference this one.',
  });
}
