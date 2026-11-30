import { asArray, asRecord } from '../../tools/context.js';
import { userKeyFor } from '../user-key.js';
import { callAssets } from './client.js';
import { describeObject, SYSTEM } from './describe.js';
import { findObject } from './object-operations.js';

/*
 * Objects are created with POST /object/create and changed with PUT /object/{id}, both taking { objectTypeId,
 * attributes: [{ objectTypeAttributeId, objectAttributeValues: [{ value }] }] }. A PUT changes only the attributes
 * it names, and an empty value list clears one. Values are strings: text, numbers, YYYY-MM-DD dates and select
 * options as written, a referenced object by key, a person by user key, and a status by its status type id, which
 * must be one the attribute allows; Assets 21.3.13 answered 500 to a status name. So the tools take attribute and
 * status names and people by username, and send ids and keys.
 */

export type AttributeValue = string | number | boolean;
export type AttributeInput = AttributeValue | AttributeValue[] | null;

const USER = 2;
const STATUS = 7;

interface TypeAttribute {
  id: number;
  name: string;
  type: number;
  settable: boolean;
  schemaId?: number;
}

async function typeAttributes(objectTypeId: number): Promise<TypeAttribute[]> {
  const found = await callAssets({ method: 'GET', url: '/objecttype/{id}/attributes', path: { id: objectTypeId } }, `Object type ${objectTypeId}`);
  return asArray(found).map(asRecord).map((attribute) => ({
    id: Number(attribute.id),
    name: String(attribute.name),
    type: Number(attribute.type),
    settable: attribute.system !== true && attribute.editable !== false,
    schemaId: asRecord(attribute.objectType).objectSchemaId as number | undefined,
  }));
}

/** Status type ids by name, ignoring case: the global ones and the schema's own. */
async function statusIds(schemaId: number | undefined): Promise<Map<string, string>> {
  const lists = await Promise.all([
    callAssets({ method: 'GET', url: '/config/statustype' }, 'The status types'),
    schemaId === undefined ? [] : callAssets({ method: 'GET', url: '/config/statustype', query: { objectSchemaId: schemaId } }, 'The status types'),
  ]);
  return new Map(lists.flatMap(asArray).map(asRecord).map((status) => [String(status.name).toLowerCase(), String(status.id)] as const));
}

function attributeNamed(attributes: TypeAttribute[], name: string): TypeAttribute {
  const attribute = attributes.find((candidate) => candidate.name.toLowerCase() === name.toLowerCase());
  if (!attribute) throw new Error(`The object type has no attribute "${name}". Its attributes: ${attributes.filter((a) => a.settable).map((a) => a.name).join(', ')}.`);
  if (!attribute.settable) throw new Error(`"${attribute.name}" is set by Assets itself.`);
  return attribute;
}

async function valueFor(attribute: TypeAttribute, value: AttributeValue, statuses: () => Promise<Map<string, string>>): Promise<string> {
  const text = String(value);
  if (attribute.type === USER) return userKeyFor(text);
  if (attribute.type !== STATUS || /^\d+$/.test(text)) return text;
  const id = (await statuses()).get(text.toLowerCase());
  if (!id) throw new Error(`Assets has no status named "${text}" for "${attribute.name}".`);
  return id;
}

/** The attributes as Assets takes them, from values given by attribute name. */
async function attributeBody(objectTypeId: number, given: Record<string, AttributeInput>) {
  const attributes = await typeAttributes(objectTypeId);
  let statusMap: Promise<Map<string, string>> | undefined;
  const statuses = () => (statusMap ??= statusIds(attributes[0]?.schemaId));
  const body = await Promise.all(Object.entries(given).map(async ([name, input]) => {
    const attribute = attributeNamed(attributes, name);
    const values = input === null ? [] : ([] as AttributeValue[]).concat(input);
    const resolved = await Promise.all(values.map((value) => valueFor(attribute, value, statuses)));
    return { objectTypeAttributeId: attribute.id, objectAttributeValues: resolved.map((value) => ({ value })) };
  }));
  const names = new Map<unknown, unknown>(attributes.map((attribute) => [attribute.id, attribute.settable ? attribute.name : SYSTEM]));
  return { body, names };
}

/** Assets keys its field errors as rlabs-insight-attribute-<id>; these name the attribute instead. */
function namedErrors(error: unknown, names: Map<unknown, unknown>): unknown {
  const errors = asRecord(asRecord(asRecord(error).body).errors);
  const renamed = Object.entries(errors).map(([key, message]) => {
    const name = names.get(Number(key.replace('rlabs-insight-attribute-', '')));
    return `${typeof name === 'string' ? name : key}: ${String(message)}`;
  });
  return renamed.length ? new Error(`Assets refused the values. ${renamed.join('; ')}`) : error;
}

async function send(method: 'POST' | 'PUT', url: string, subject: string, objectTypeId: number, given: Record<string, AttributeInput>, path?: Record<string, unknown>) {
  const { body, names } = await attributeBody(objectTypeId, given);
  try {
    return describeObject(await callAssets({ method, url, path, body: { objectTypeId, attributes: body } }, subject), names);
  } catch (error) {
    throw namedErrors(error, names);
  }
}

/** Creates an object of a type, from attribute values by name, and reads it back, since Assets answers without its values. */
export async function createObject(objectTypeId: number, attributes: Record<string, AttributeInput>) {
  const created = asRecord(await send('POST', '/object/create', `Object type ${objectTypeId}`, objectTypeId, attributes));
  const { entry, names } = await findObject(String(created.key ?? created.id), true);
  return describeObject(entry, names);
}

/** Sets some of an object's attributes, by name, leaving the others as they are; null clears one. */
export async function updateObject(object: string, attributes: Record<string, AttributeInput>) {
  const { entry } = await findObject(object);
  const { id, objectType } = asRecord(entry);
  return send('PUT', '/object/{id}', `Object ${object}`, Number(asRecord(objectType).id), attributes, { id });
}
