import { asArray, asRecord } from '../../tools/context.js';

/*
 * JMWE's REST API is the one its admin pages use, so its answers carry each extension's page markup (`html`),
 * its settings as an XML string (`configuration`), and a failed run's Java stack traces twice over. These
 * shape them into what an agent reads: settings as `args`, no markup, and stack traces only for one run.
 */

const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': '\'', '&#39;': '\'', '&amp;': '&' };
const ARG = /<arg name="([^"]+)">([\s\S]*?)<\/arg>/g;
const CDATA = /^<!\[CDATA\[([\s\S]*)\]\]>$/;

const unescapeXml = (text: string) => text.replace(/&(?:lt|gt|quot|apos|#39|amp);/g, (entity) => ENTITIES[entity]);

/** The non-empty `<arg>` values of an extension's XML configuration, unescaped. */
export function configurationArgs(xml: string): Record<string, string> {
  const args: Record<string, string> = {};
  for (const [, name, raw] of xml.matchAll(ARG)) {
    const value = unescapeXml(raw.replace(CDATA, '$1'));
    if (value !== '') args[name] = value;
  }
  return args;
}

const without = (value: unknown, keys: string[]) => {
  const record = { ...asRecord(value) };
  for (const key of keys) delete record[key];
  return record;
};

/** One configured post-function, condition or validator, with its settings as `args` instead of XML and markup. */
export function shapeExtension(extension: unknown): Record<string, unknown> {
  const { configuration } = asRecord(extension);
  const shaped = without(extension, ['html', 'configuration']);
  return typeof configuration === 'string' ? { ...shaped, args: configurationArgs(configuration) } : shaped;
}

const EXTENSION_LISTS = ['postFunctions', 'conditions', 'validators'];

/**
 * An action or shared item with its extensions shaped. When JMWE was asked to skip content it answers with
 * those lists empty, which reads as "does nothing", so they're left out instead.
 */
export function shapeItem(item: unknown, contentSkipped = false): Record<string, unknown> {
  const record = { ...asRecord(item) };
  for (const key of EXTENSION_LISTS) {
    if (!Array.isArray(record[key])) continue;
    if (contentSkipped) delete record[key];
    else record[key] = asArray(record[key]).map(shapeExtension);
  }
  return record;
}

/** A log entry for a list: the error is in `message`; the stack traces stay with jmwe_getLogDetails. */
export const shapeLogSummary = (log: unknown) => without(log, ['stacktrace', 'groovyStacktrace', 'userAvatar']);

/** A log entry of one run, stack traces kept. */
export const shapeLogDetail = (log: unknown) => without(log, ['userAvatar']);
