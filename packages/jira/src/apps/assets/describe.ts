import { asArray, asRecord } from '../../tools/context.js';

/*
 * Assets beans as Assets 21.3.13 serializes them: ObjectEntry (id, objectKey, label, objectType, created, updated,
 * isArchived, attributes), ObjectAttributeEntry (objectTypeAttributeId, objectTypeAttribute, objectAttributeValues)
 * and ObjectAttributeValueEntry (value and displayValue, or a referencedObject, user, group, status, project, version
 * or confluencePage by the attribute's type). Users are given by display name only, never by their email address.
 */

/** Marks a system attribute (Key, Created, Updated), which an object's own key and dates already give. */
export const SYSTEM = Symbol('system attribute');

export const defined = (entries: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined && value !== null && value !== ''));

/** An Instant as ISO 8601: as given when a string, else epoch milliseconds, or seconds when too small for milliseconds. */
export const isoTime = (value: unknown) =>
  (typeof value === 'number' ? new Date(value < 1e12 ? value * 1000 : value).toISOString() : value);

export const nameOf = (value: unknown) => asRecord(value).name;

export const personOf = (value: unknown) =>
  (typeof value === 'string' ? value : asRecord(value).displayName ?? asRecord(value).name);

/** An object as a reference to it: its id, key, label and type. */
export const objectRef = (value: unknown) => {
  const object = asRecord(value);
  return defined({ id: object.id, key: object.objectKey, label: object.label, objectType: nameOf(object.objectType) });
};

function describeValue(value: unknown): unknown {
  const entry = asRecord(value);
  const referenced = asRecord(entry.referencedObject);
  if (referenced.objectKey || referenced.label) return defined({ key: referenced.objectKey, label: referenced.label });
  if (entry.user) return personOf(entry.user);
  if (entry.group || entry.status || entry.version) return nameOf(entry.group ?? entry.status ?? entry.version);
  if (entry.project) return asRecord(entry.project).key ?? nameOf(entry.project);
  if (entry.confluencePage) return asRecord(entry.confluencePage).title;
  // value is ISO 8601 for dates, where displayValue is the instance's display format, such as 30/Nov/26.
  return entry.value ?? entry.displayValue;
}

/** An object's attributes by name, each one value or a list of them, named from the type attributes when given. */
function attributesOf(attributes: unknown, names: Map<unknown, unknown>) {
  const own = asArray(attributes).map(asRecord).filter((attribute) => names.get(attribute.objectTypeAttributeId) !== SYSTEM);
  const pairs = own.map((attribute) => {
    const name = names.get(attribute.objectTypeAttributeId) ?? nameOf(attribute.objectTypeAttribute) ?? attribute.objectTypeAttributeId;
    const values = asArray(attribute.objectAttributeValues).map(describeValue).filter((value) => value !== undefined && value !== null);
    return [String(name), values.length === 1 ? values[0] : values] as const;
  });
  return Object.fromEntries(pairs.filter(([, values]) => !(Array.isArray(values) && values.length === 0)));
}

export function describeObject(value: unknown, names: Map<unknown, unknown> = new Map()) {
  const object = asRecord(value);
  const attributes = attributesOf(object.attributes, names);
  return defined({
    ...objectRef(object),
    archived: object.isArchived === true ? true : undefined,
    created: isoTime(object.created),
    updated: isoTime(object.updated),
    attributes: Object.keys(attributes).length ? attributes : undefined,
  });
}

/** Type attribute names by id, from an AQL result's objectTypeAttributes; the system ones, which repeat the object's key and dates, as SYSTEM. */
export const attributeNames = (typeAttributes: unknown) =>
  new Map(asArray(typeAttributes).map(asRecord).map((attribute) => [attribute.id, attribute.system === true ? SYSTEM : attribute.name] as const));
