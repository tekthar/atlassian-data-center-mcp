/*
 * Apps keep free text that can hold mail addresses: descriptions, comments, steps and notes. The tools replace each
 * address with "an email address" before giving the text.
 */
const ADDRESS = /[\w.!#$%&'*+/=?^`{|}~-]+@[\w-]+(?:\.[\w-]+)+/g;

/** `value` with every mail address in it replaced by "an email address". */
export const withoutAddresses = (value: string): string => value.replace(ADDRESS, 'an email address');

/** Text with any mail address replaced, trimmed and cut to `max` characters; nothing for an empty value. */
export function shortText(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = withoutAddresses(value).trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}
