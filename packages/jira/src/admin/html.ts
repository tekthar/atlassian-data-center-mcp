/*
 * Reading Jira's old admin pages (/secure/admin/*.jspa), which answer with HTML forms rather than JSON. Their markup
 * is stable across Jira 9 to 11: forms with hidden fields, AUI error messages, and a title. No HTML library is bundled,
 * so these read just what the admin tools need.
 */

export interface FormField {
  name: string;
  type: string;
  label?: string;
  value?: string;
  options?: { value: string; label: string }[];
  required?: boolean;
}

export interface HtmlForm {
  action: string;
  method: string;
  /** Every value the form would submit as it stands: hidden fields, filled inputs, checked boxes, selected options. */
  values: Record<string, string>;
  /** The fields a person fills in, without hidden ones and buttons. */
  fields: FormField[];
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

/** Text without tags, scripts or styles, whitespace collapsed. */
export function textOf(html: string): string {
  return decodeEntities(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

export function attribute(tag: string, name: string): string | undefined {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return match ? decodeEntities(match[2] ?? match[3] ?? match[4] ?? '') : undefined;
}

export function titleOf(html: string): string {
  return textOf(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '');
}

/** Error messages an admin page shows after a refused submit. */
export function errorsOf(html: string): string[] {
  const blocks = [
    ...html.matchAll(/<div[^>]*class="[^"]*\b(?:aui-message-error|error)\b[^"]*"[^>]*>([\s\S]*?)<\/div>/gi),
    ...html.matchAll(/<(?:span|p|li)[^>]*class="[^"]*\b(?:errMsg|error)\b[^"]*"[^>]*>([\s\S]*?)<\/(?:span|p|li)>/gi),
  ].map((match) => textOf(match[1])).filter((text) => text.length > 0);
  return [...new Set(blocks)].slice(0, 10);
}

/** The first form whose action matches. */
export function findForm(html: string, action: RegExp): HtmlForm | undefined {
  for (const match of html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi)) {
    const open = match[0].match(/<form\b[^>]*>/i)?.[0] ?? '';
    const formAction = attribute(open, 'action') ?? '';
    if (action.test(formAction)) return readForm(match[0], formAction, attribute(open, 'method') ?? 'get');
  }
  return undefined;
}

function labelsOf(html: string): Map<string, string> {
  const labels = new Map<string, string>();
  for (const match of html.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label>/gi)) {
    const target = attribute(match[0], 'for');
    if (target) labels.set(target, textOf(match[2]).replace(/\s*\*$/, ''));
  }
  return labels;
}

function readForm(html: string, action: string, method: string): HtmlForm {
  const labels = labelsOf(html);
  const values: Record<string, string> = {};
  const fields = new Map<string, FormField>();
  readInputs(html, labels, values, fields);
  readSelects(html, labels, values, fields);
  for (const match of html.matchAll(/<textarea\b[^>]*>([\s\S]*?)<\/textarea>/gi)) {
    const name = attribute(match[0], 'name');
    if (!name) continue;
    values[name] = decodeEntities(match[1]);
    fields.set(name, { name, type: 'textarea', label: labels.get(attribute(match[0], 'id') ?? ''), value: values[name] });
  }
  return { action, method: method.toLowerCase(), values, fields: [...fields.values()] };
}

function readInputs(html: string, labels: Map<string, string>, values: Record<string, string>, fields: Map<string, FormField>): void {
  for (const tag of html.match(/<input\b[^>]*>/gi) ?? []) {
    const name = attribute(tag, 'name');
    const type = (attribute(tag, 'type') ?? 'text').toLowerCase();
    if (!name || ['submit', 'button', 'image', 'reset'].includes(type)) continue;
    const value = attribute(tag, 'value') ?? (type === 'checkbox' ? 'on' : '');
    const checked = /\schecked\b/i.test(tag);
    if (type === 'hidden' || ((type !== 'radio' && type !== 'checkbox') || checked)) values[name] = value;
    if (type === 'hidden') continue;
    const label = labels.get(attribute(tag, 'id') ?? '');
    const field = fields.get(name) ?? { name, type, required: /\srequired\b/i.test(tag) || undefined };
    if (type === 'radio' || type === 'checkbox') field.options = [...(field.options ?? []), { value, label: label ?? value }];
    else { field.label = label; field.value = value; }
    fields.set(name, field);
  }
}

function readSelects(html: string, labels: Map<string, string>, values: Record<string, string>, fields: Map<string, FormField>): void {
  for (const match of html.matchAll(/<select\b[^>]*>([\s\S]*?)<\/select>/gi)) {
    const name = attribute(match[0], 'name');
    if (!name) continue;
    const options = [...match[1].matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gi)].map((option) => ({
      value: attribute(option[0], 'value') ?? textOf(option[1]),
      label: textOf(option[1]),
      selected: /\sselected\b/i.test(option[0].match(/<option\b[^>]*>/i)?.[0] ?? ''),
    }));
    const selected = options.find((option) => option.selected) ?? options[0];
    if (selected) values[name] = selected.value;
    const multiple = /\smultiple\b/i.test(match[0].match(/<select\b[^>]*>/i)?.[0] ?? '');
    fields.set(name, { name, type: multiple ? 'select-multiple' : 'select', label: labels.get(attribute(match[0], 'id') ?? ''),
      value: selected?.value, options: options.map(({ value, label }) => ({ value, label })) });
  }
}

/** Jira's "Administrator Access" page, which asks for the password again before admin pages. */
export const isWebSudoPage = (html: string, location = ''): boolean =>
  /WebSudoAuthenticate/i.test(location) || /Administrator Access/i.test(titleOf(html)) || /name="webSudoPassword"/i.test(html);

export const isLoginRedirect = (location: string): boolean => /\/login\.jsp|permissionViolation=true/i.test(location);
