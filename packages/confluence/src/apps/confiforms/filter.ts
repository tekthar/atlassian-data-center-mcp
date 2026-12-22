/*
 * The app matches a filter against the stored entry, so a filter could test fields the form's view restrictions hide
 * from the caller or the tools leave out, and a field path such as `ref.name` follows references into the entries of
 * other forms. So a filter is taken only as `field:value` terms joined by AND, OR, NOT and parentheses, on the fields
 * the tools read and those every entry has, without paths, placeholders in brackets, or slashes, which the app's URL
 * path can't carry. A sort would order entries by a field's value just as well, and paging through that order would
 * show it, so a sort is taken only on the same fields.
 */
const SPACE = /^\s+/;
const JOIN = /^(?:[()!]|&&|\|\||(?:AND|OR|NOT)(?=[\s()]|$))/;
const TERM = /^([A-Za-z_][\w-]{0,99}):("[^"[\]{}\\/]*"|[^\s()[\]{}"\\/]+)/;
const ENTRY_FIELDS = new Set(['id', 'recordId', 'created', 'createdBy', 'ownedBy']);

/** The field names a filter tests, refusing anything but `field:value` terms and joins. */
function termsOf(filter: string): string[] {
  const fields: string[] = [];
  let rest = filter.trim();
  while (rest) {
    const matched = SPACE.exec(rest) ?? JOIN.exec(rest);
    const term = matched ? undefined : TERM.exec(rest);
    if (!matched && !term) {
      throw new Error(`The filter can't be read from "${rest.slice(0, 40)}": use field:value terms joined by AND, `
        + 'OR and NOT, with values in double quotes when they hold spaces, and no brackets or slashes.');
    }
    if (term) fields.push(term[1]);
    rest = rest.slice((matched ?? term)![0].length);
  }
  if (!fields.length) throw new Error('The filter names no field: use field:value terms.');
  return fields;
}

/** Refuses the fields that are neither ones the caller may see and the tools read, nor those every entry has. */
function refuseUnreadable(fields: string[], readable: Set<string>, refusal: string): void {
  const refused = fields.filter((field) => !readable.has(field) && !ENTRY_FIELDS.has(field));
  if (refused.length) {
    throw new Error(`${refusal}: ${[...new Set(refused)].join(', ')}. `
      + 'List the readable fields with confiforms_getFormFields.');
  }
}

/** The filter as given, once each field it tests is one the caller may see and the tools read. */
export function checkedFilter(filter: string, readable: Set<string>): string {
  refuseUnreadable(termsOf(filter), readable, 'The filter tests fields you can\'t filter on here');
  return filter.trim();
}

/** The sort as given, `field ASC|DESC` separated by commas, once each field is one the filter could test. */
export function checkedSort(sort: string, readable: Set<string>): string {
  const fields = sort.split(',').map((part) => part.trim().split(/\s+/)[0]);
  refuseUnreadable(fields, readable, 'The sort uses fields you can\'t sort on here');
  return sort.trim();
}
