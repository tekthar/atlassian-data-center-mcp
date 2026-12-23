import { asArray, asRecord } from '../../tools/context.js';
import { defined, scalar, text } from '../shape.js';
import { isRecord, isSwagger2, type Json } from './spec.js';

/*
 * A schema is given as a short type, such as `string (date-time)`, `Pet[]`, `map<string, integer>` or
 * `oneOf(Cat | Dog)`, naming the schemas it refers to rather than spelling them out, so a large or recursive
 * description stays readable; a named schema is read on its own with its properties. Examples are left out, and a
 * default only when it is a number, a boolean or one of the schema's own enum values, as an example or a default can
 * be a sample token.
 */
const MAX_DEPTH = 4;
const MAX_PARTS = 10;
const MAX_ENUM = 50;
const MAX_PROPERTIES = 300;
export const MAX_SCHEMA_NAMES = 500;

/** A reference's last part, the name of the schema it points to. */
const refName = (ref: string) => (ref.split('/').pop() ?? ref).replace(/~1/g, '/').replace(/~0/g, '~');

function combined(schema: Json, depth: number): string | undefined {
  for (const [key, join] of [['allOf', ' & '], ['oneOf', ' | '], ['anyOf', ' | ']]) {
    const parts = asArray(schema[key]);
    if (parts.length) return `${key}(${parts.slice(0, MAX_PARTS).map((part) => typeOf(part, depth + 1)).join(join)})`;
  }
  return undefined;
}

function baseType(schema: Json, types: string[], depth: number): string {
  const type = types.join(' | ') || (schema.properties ? 'object' : schema.items ? 'array' : 'any');
  if (type === 'array') return `${typeOf(schema.items, depth + 1)}[]`;
  if (type === 'object' && isRecord(schema.additionalProperties)) {
    return `map<string, ${typeOf(schema.additionalProperties, depth + 1)}>`;
  }
  return typeof schema.format === 'string' ? `${type} (${schema.format.slice(0, 50)})` : type;
}

/** A schema as a short type. */
export function typeOf(value: unknown, depth = 0): string {
  const schema = asRecord(value);
  if (typeof schema.$ref === 'string') return refName(schema.$ref);
  if (depth > MAX_DEPTH) return 'object';
  const parts = combined(schema, depth);
  if (parts) return parts;
  const types = (Array.isArray(schema.type) ? schema.type : [schema.type]).filter((type) => typeof type === 'string');
  const base = baseType(schema, types.filter((type) => type !== 'null').map(String), depth);
  return schema.nullable === true || types.includes('null') ? `${base} | null` : base;
}

const shortScalar = (value: unknown) => (typeof value === 'string' ? value.slice(0, 200) : scalar(value));

/** The values an enum allows. */
export const enumOf = (schema: Json) => asArray(schema.enum).slice(0, MAX_ENUM).map(shortScalar)
  .filter((value) => value !== undefined);

/** A default that can't be a sample token: a number, a boolean, or one of the schema's own enum values. */
function defaultOf(schema: Json): unknown {
  const value = schema.default;
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  return asArray(schema.enum).includes(value) ? shortScalar(value) : undefined;
}

/** What a parameter's or property's schema says beyond its type. */
export const constraintsOf = (schema: Json) => defined({
  enum: enumOf(schema), default: defaultOf(schema), deprecated: schema.deprecated === true || undefined,
  readOnly: schema.readOnly === true || undefined, writeOnly: schema.writeOnly === true || undefined,
});

/** The description's named schemas: `components.schemas`, or `definitions` in Swagger 2. */
export const namedSchemas = (spec: Json): Json =>
  asRecord(isSwagger2(spec) ? spec.definitions : asRecord(spec.components).schemas);

function propertiesOf(schema: Json, required: Set<string>) {
  return Object.entries(asRecord(schema.properties)).slice(0, MAX_PROPERTIES).map(([name, value]) => {
    const property = asRecord(value);
    return defined({
      name, type: typeOf(property), required: required.has(name) || undefined,
      description: text(property.description, 500), ...constraintsOf(property),
    });
  });
}

/** The schemas `allOf` names, and the inline schemas it adds, whose properties belong to this one. */
function allOfParts(schema: Json) {
  const parts = asArray(schema.allOf).map(asRecord);
  const extended = parts.filter((part) => typeof part.$ref === 'string').map((part) => typeOf(part));
  return { extended, inline: [schema, ...parts.filter((part) => typeof part.$ref !== 'string')] };
}

/** A named schema with its properties, those its inline `allOf` parts add included, and the schemas it extends. */
export function schemaDetail(spec: Json, name: string) {
  const schemas = namedSchemas(spec);
  if (!Object.hasOwn(schemas, name) || !isRecord(schemas[name])) return undefined;
  const schema = schemas[name] as Json;
  const { extended, inline } = allOfParts(schema);
  const required = new Set(inline.flatMap((part) => asArray(part.required).map(String)));
  const properties = inline.flatMap((part) => propertiesOf(part, required));
  const own = { ...schema, allOf: undefined, oneOf: undefined, anyOf: undefined };
  return defined({
    name, type: properties.length ? 'object' : typeOf(own),
    description: text(schema.description, 4000), extends: extended, properties,
    oneOf: asArray(schema.oneOf).map((part) => typeOf(part)), anyOf: asArray(schema.anyOf).map((part) => typeOf(part)),
    ...constraintsOf(schema),
  });
}
