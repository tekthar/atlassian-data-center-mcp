import { asArray, asRecord } from '../../tools/context.js';

/** Text longer than this is cut, so one long expression or stack of values can't swamp an answer. */
export const MAX_TEXT = 2000;

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

export const text = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : value;
};

/** Jackson writes java.util.Date as epoch milliseconds; a string is passed on as it came. */
export const isoTime = (value: unknown): string | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
  return typeof value === 'string' && value ? value : undefined;
};

/** A settings object as the agent can read it: kept as is when small, given as cut JSON text when large. */
export function settings(value: unknown): unknown {
  if (value === undefined || value === null) return undefined;
  const record = asRecord(value);
  if (!Object.keys(record).length && !asArray(value).length) return undefined;
  const json = JSON.stringify(value);
  return json.length > MAX_TEXT ? text(json) : value;
}

/** A Java date and time as Jira Workflow Toolbox parses it: yyyy-MM-dd HH:mm:ss Z, here in UTC. */
export function jwtDateTime(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  const at = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())} `
    + `${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())}:${pad(at.getUTCSeconds())} +0000`;
}
