/*
 * Apps answer some text as HTML. These read it as text for the agent, never as HTML to show, so a `<` the result
 * contains is a character the text shows.
 */

export const decodeEntities = (text: string): string => text
  .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '\'').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&');

/** Tags that end a line, so their text doesn't run into the next. */
const LINE_BREAKING_TAG = /^<\/?(br|div|p|li|tr|h[1-6])\b/i;

/** The text of HTML, read in one pass: tags dropped, line-breaking tags as spaces, entities decoded. */
export function htmlText(html: string): string {
  let text = '';
  let position = 0;
  while (position < html.length) {
    const open = html.indexOf('<', position);
    const close = open === -1 ? -1 : html.indexOf('>', open);
    if (close === -1) return text + decodeEntities(html.slice(position));
    text += decodeEntities(html.slice(position, open)) + (LINE_BREAKING_TAG.test(html.slice(open, close + 1)) ? ' ' : '');
    position = close + 1;
  }
  return text;
}

/** HTML as one line of plain text: its text, entities decoded, runs of whitespace as one space. */
export function htmlToPlainText(html: string | undefined): string {
  return htmlText(html ?? '').replace(/\s+/g, ' ').trim();
}
