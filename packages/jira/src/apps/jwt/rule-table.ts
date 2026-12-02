import { htmlToPlainText } from '@atlassian-dc-mcp/common';
import { defined } from './shape.js';

/*
 * GET /rule/table answers { html }: the rules table Jira Workflow Toolbox draws for its admin page, from the app's
 * own templates (templates/web/component/table/rule/row.vm and footer.vm). There's no JSON list of rules, so the
 * rows are read from that markup: each row is <tr data-id="ID">; the name is the first <b>; the description sits in
 * <div class="description secondary-text">; the status is the <aui-toggle>'s label (enabled or disabled), or a
 * run-now button for a manual rule, with aui-toggle-view-error or aui-button-error marking a rule with errors; the
 * trigger is the class after "toolbox-automation-trigger-type aui-lozenge" and the lozenge's text; and the next
 * cells hold the trigger's event, the creator, when it was created, and when and by whom it was changed. The footer
 * gives the total in "results-count-total" and the next page's start in the "icon-next" link's data-start.
 */

/** The text between `start` and the next `end` after `from`, or undefined. */
function between(html: string, start: string, end: string, from = 0): string | undefined {
  const at = html.indexOf(start, from);
  if (at === -1) return undefined;
  const close = html.indexOf(end, at + start.length);
  return close === -1 ? undefined : html.slice(at + start.length, close);
}

const plain = (html: string | undefined) => (html === undefined ? undefined : htmlToPlainText(html) || undefined);

/** The cells of a row with the attribute class, in order: trigger, event, creator, created, changed. */
function attributeCells(row: string): string[] {
  return row.split('<td class="toolbox-automation-rule-attribute"').slice(1)
    .map((cell) => cell.slice(cell.indexOf('>') + 1, cell.indexOf('</td>')));
}

/** The rule's state, from the first cell only: the actions dropdown also holds a run-now link for scheduled rules. */
function statusOf(row: string): string {
  const cell = row.slice(0, row.indexOf('</td>'));
  if (cell.includes('aui-toggle-view-error') || cell.includes('aui-button-error')) return 'error';
  if (cell.includes('aui-toggle-view-warning') || cell.includes('aui-button-warning')) return 'no actions';
  if (cell.includes('run-rule-now')) return 'manual';
  return cell.includes('label="enabled"') ? 'active' : 'inactive';
}

/** The next page's start, from the data-start of the <a> whose class names icon-next. */
function nextStartOf(html: string): number | undefined {
  const at = html.indexOf('icon-next');
  if (at === -1) return undefined;
  const tag = html.slice(html.lastIndexOf('<a ', at), at);
  const start = Number(between(tag, 'data-start="', '"'));
  return Number.isFinite(start) ? start : undefined;
}

function readRow(row: string) {
  const id = Number(row.slice(0, row.indexOf('"')));
  const cells = attributeCells(row);
  const triggerClass = between(row, 'toolbox-automation-trigger-type aui-lozenge', '"');
  const [changed, changedBy] = (cells[4] ?? '').split('<br>');
  return defined({
    id: Number.isFinite(id) ? id : undefined,
    name: plain(between(row, '<b>', '</b>')),
    description: plain(between(row, '<div class="description secondary-text">', '</div>')),
    status: statusOf(row),
    triggerType: triggerClass?.trim() || undefined,
    trigger: plain(cells[0]),
    event: plain(cells[1]),
    creator: plain(cells[2]),
    created: plain(cells[3]),
    changed: plain(changed),
    changedBy: plain(changedBy),
  });
}

/** The rules of one page of the table, with the total and the next page's start when there is one. */
export function readRuleTable(html: string) {
  const rules = html.split('<tr data-id="').slice(1).map((chunk) => readRow(chunk.slice(0, chunk.indexOf('</tr>'))));
  const totalCell = between(html, 'results-count-total', '</span>');
  const total = Number(plain(totalCell?.slice(totalCell.indexOf('>') + 1)));
  return defined({
    total: Number.isFinite(total) && total > 0 ? total : undefined,
    nextStart: nextStartOf(html),
    rules,
  });
}
