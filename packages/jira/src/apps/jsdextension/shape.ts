import { ProjectService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';

/** Some routes answer JSON that Gson wrote out as text; the request core parses the rest. */
export const jsonOf = (answer: unknown): unknown => {
  if (typeof answer !== 'string') return answer;
  try {
    return JSON.parse(answer);
  } catch {
    return answer;
  }
};

export const rowsOf = (answer: unknown) => asArray(jsonOf(answer)).map(asRecord);

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null)) as Partial<T>;

/** A list without empty entries, or undefined when nothing is left. */
export const listOrNothing = <T>(items: T[]) => {
  const kept = items.filter((item) => item !== null && item !== undefined && item !== '');
  return kept.length ? kept : undefined;
};

/** A request type, field or option by what the app gave: its name, or else its id. */
export const nameOf = (value: unknown): unknown => {
  if (typeof value === 'string' || typeof value === 'number') return value;
  const record = asRecord(value);
  return record.name ?? record.fieldName ?? record.optionName ?? record.id;
};

/** The numeric id of a Jira project, which the app's routes take. */
export async function projectIdOf(projectKey: string): Promise<string> {
  return String(asRecord(await ProjectService.getProject(projectKey)).id);
}
