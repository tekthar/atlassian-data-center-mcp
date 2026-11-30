import { asArray, asRecord } from '../../tools/context.js';
import { callAssets } from './client.js';
import { defined, isoTime, nameOf } from './describe.js';

/*
 * GET /objectschema/list answers { objectschemas: [ObjectSchemaEntry] }, GET /objectschema/{id}/objecttypes/flat a
 * list of ObjectTypeEntry, and GET /objecttype/{id}/attributes a list of ObjectTypeAttributeEntry, whose `type` is
 * the ordinal of ObjectTypeAttributeBean.Type and whose cardinalities say whether it is required or takes many values.
 */

const ATTRIBUTE_TYPES = ['default', 'object reference', 'user', 'Confluence page', 'group', 'version', 'project', 'status'];

/** The object schemas you may see, with how many object types and objects each holds. */
export async function getSchemas() {
  const found = asRecord(await callAssets({ method: 'GET', url: '/objectschema/list' }, 'The object schema list'));
  return {
    schemas: asArray(found.objectschemas).map(asRecord).map((schema) => defined({
      id: schema.id,
      key: schema.objectSchemaKey,
      name: schema.name,
      description: schema.description,
      status: schema.status,
      objectTypeCount: schema.objectTypeCount,
      objectCount: schema.objectCount,
      updated: isoTime(schema.updated),
    })),
  };
}

/**
 * A schema's object types, each with its parent type and how many objects it has. The route's own `query` matched
 * no type on Assets 21.3.13, not even by its whole name, so the names are matched here, ignoring case.
 */
export async function getObjectTypes(schemaId: number, search?: string) {
  const found = await callAssets({
    method: 'GET', url: '/objectschema/{id}/objecttypes/flat', path: { id: schemaId },
  }, `Object schema ${schemaId}`);
  const wanted = search?.toLowerCase();
  const types = asArray(found).map(asRecord).filter((type) => !wanted || String(type.name).toLowerCase().includes(wanted));
  return {
    schemaId,
    objectTypes: types.map((type) => defined({
      id: type.id,
      name: type.name,
      description: type.description,
      parentId: type.parentObjectTypeId,
      objectCount: type.objectCount,
      abstract: type.abstractObjectType === true ? true : undefined,
    })),
  };
}

function describeAttribute(value: unknown) {
  const attribute = asRecord(value);
  const { minimumCardinality: min, maximumCardinality: max } = attribute;
  return defined({
    id: attribute.id,
    name: attribute.name,
    type: typeof attribute.type === 'number' ? ATTRIBUTE_TYPES[attribute.type] ?? attribute.type : attribute.type,
    valueType: nameOf(attribute.defaultType),
    references: nameOf(attribute.referenceObjectType),
    referenceType: nameOf(attribute.referenceType),
    label: attribute.label === true ? true : undefined,
    system: attribute.system === true ? true : undefined,
    required: attribute.system !== true && typeof min === 'number' && min > 0 ? true : undefined,
    multiple: typeof max === 'number' && max !== 1 ? true : undefined,
    unique: attribute.uniqueAttribute === true ? true : undefined,
    options: attribute.options,
    description: attribute.description,
  });
}

/** An object type's attributes: their types, what they reference, and whether they are required or take many values. */
export async function getObjectTypeAttributes(objectTypeId: number) {
  const found = await callAssets({ method: 'GET', url: '/objecttype/{id}/attributes', path: { id: objectTypeId } }, `Object type ${objectTypeId}`);
  return { objectTypeId, attributes: asArray(found).map(describeAttribute) };
}
