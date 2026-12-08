import type { AdminResponse } from './cookie-client.js';
import { attribute, errorsOf, findForm, textOf, type HtmlForm } from './html.js';
import type { AdminSession } from './session.js';

/*
 * The steps every admin page change takes: open the page a person would use, fill in its form, submit it, and read
 * Jira's answer. A change Jira accepts answers with a redirect; a refused one shows the form again with its errors.
 */

export const ADMIN = '/secure/admin/';

export const query = (params: Record<string, string | number | undefined>) =>
  new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value)])).toString();

export function refused(response: AdminResponse, what: string): Error {
  const errors = errorsOf(response.text);
  return new Error(`${what}: ${errors.length ? errors.join(' ') : `Jira answered HTTP ${response.status}${response.location ? ` to ${response.location.split('?')[0]}` : ''}.`}`);
}

/** An admin page path from a form action or link, which Jira writes relative to the page's own folder. */
export const pathIn = (folder: string, action: string) => (action.startsWith('/') ? action : `${folder}${action}`);

export class AdminPages {
  constructor(readonly session: AdminSession, private readonly folder = ADMIN) {}

  /** Opens a page and returns its form whose action matches; throws with the page's own errors when there is none. */
  async form(path: string, action: RegExp, what: string): Promise<HtmlForm> {
    const page = await this.session.call('GET', pathIn(this.folder, path));
    const form = findForm(page.text, action);
    if (!form) throw refused(page, `Jira didn't show the ${what} form`);
    return form;
  }

  /** Submits a form with some values changed; Jira's redirect means it accepted them. */
  async submit(form: HtmlForm, values: Record<string, string>, what: string): Promise<AdminResponse> {
    const response = await this.session.call('POST', pathIn(this.folder, form.action), { form: { ...form.values, ...values } });
    if (response.status !== 302) throw refused(response, `Jira didn't ${what}`);
    return response;
  }

  /** Submits a form that answers with a page asking to confirm, and returns that page's form. */
  async step(form: HtmlForm, values: Record<string, string>, next: RegExp, what: string): Promise<HtmlForm> {
    const response = await this.session.call('POST', pathIn(this.folder, form.action), { form: { ...form.values, ...values } });
    const confirm = response.status === 200 ? findForm(response.text, next) : undefined;
    if (!confirm) throw refused(response, `Jira didn't ${what}`);
    return confirm;
  }

  /** Opens a page, fills in its form and submits it. */
  async fill(path: string, action: RegExp, values: Record<string, string>, what: string): Promise<AdminResponse> {
    return this.submit(await this.form(path, action, what), values, what);
  }

  /** Follows a link that changes something; Jira's links carry the anti-forgery token. */
  async follow(path: string, params: Record<string, string | number | undefined>, what: string): Promise<AdminResponse> {
    const response = await this.session.call('GET', `${pathIn(this.folder, path)}?${query({ ...params, atl_token: this.session.xsrfToken() ?? '' })}`);
    if (response.status !== 302) throw refused(response, `Jira didn't ${what}`);
    return response;
  }

  async read(path: string): Promise<string> {
    const page = await this.session.call('GET', pathIn(this.folder, path));
    if (page.status !== 200) throw refused(page, `Jira didn't show ${path.split('?')[0]}`);
    return page.text;
  }
}

export interface TableRow {
  /** The row's opening tag, for data attributes. */
  tag: string;
  cells: string[];
  /** Each cell's links, decoded. */
  links: string[][];
  /** Each cell's raw HTML. */
  html: string[];
}

/** The body rows of the table with this id. */
export function tableRows(html: string, tableId: string): TableRow[] {
  const table = html.match(new RegExp(`<table\\b[^>]*\\bid="${tableId}"[^>]*>([\\s\\S]*?)</table>`, 'i'))?.[1] ?? '';
  return [...table.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)].map((match) => {
    const cellHtml = [...match[0].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) => cell[1]);
    return {
      tag: match[0].match(/<tr\b[^>]*>/i)?.[0] ?? '',
      cells: cellHtml.map(textOf),
      links: cellHtml.map((cell) => [...cell.matchAll(/<a\b[^>]*>/gi)].map((a) => attribute(a[0], 'href') ?? '').filter(Boolean)),
      html: cellHtml,
    };
  }).filter((row) => row.cells.length > 0);
}

/** A query parameter of a link. */
export const paramOf = (href: string | undefined, name: string): string | undefined =>
  href ? new URLSearchParams(href.split('?')[1] ?? '').get(name) ?? undefined : undefined;

/** The first number a link's parameter holds, among a row's links. */
export function idIn(links: string[], page: RegExp, name = 'id'): number | undefined {
  const value = paramOf(links.find((href) => page.test(href)), name);
  return value === undefined || value === '' ? undefined : Number(value);
}

/** The text of an element marked with a data attribute, e.g. data-scheme-field="name". */
export function marked(html: string, attributeName: string, value: string): string | undefined {
  const match = html.match(new RegExp(`<([a-z]+)\\b[^>]*\\b${attributeName}="?${value}"?[^>]*>([\\s\\S]*?)<\\/\\1>`, 'i'));
  return match ? textOf(match[2]) : undefined;
}

/** The description block of a list row. */
export const descriptionIn = (html: string): string | undefined =>
  textOf(html.match(/<div\b[^>]*class="[^"]*\bdescription\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? '') || undefined;

/** A select's options on a form, as value and label. */
export const optionsOf = (form: HtmlForm, name: string) => form.fields.find((field) => field.name === name)?.options ?? [];

/** The value of the option whose label is exactly this text, or that is this value. */
export function optionValue(form: HtmlForm, name: string, wanted: string | number, what: string): string {
  const options = optionsOf(form, name);
  const found = options.find((option) => option.value === String(wanted)) ?? options.find((option) => option.label === String(wanted));
  if (!found) throw new Error(`Jira offers no ${what} "${wanted}" here.`);
  return found.value;
}
