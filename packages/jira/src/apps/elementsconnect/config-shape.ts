import { asArray, asRecord } from '../../tools/context.js';
import { defined, flag, nonEmpty, pick, plain, shapeFieldSummary, shapeRequest, shapeTemplate, text } from './shape.js';

/*
 * A connected field's configuration as Elements Connect's admin pages edit it: the query and template behind its edit
 * screen, each of its display views, its search view, and its cache and debugging settings. Layout settings such as
 * column sizes and the labels shown in an empty select are left out.
 */

const DISPLAY_VIEWS: Record<string, string> = {
  issueView: 'issue', navigatorColumnView: 'navigatorColumn', navigatorSearchSummaryView: 'searchSummary',
  navigatorReportView: 'export', restView: 'rest', commentPostFunctionView: 'comment', statisticsView: 'statistics',
};

const number = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
const present = <T extends Record<string, unknown>>(value: T) => (Object.keys(value).length ? value : undefined);

function shapeEdit(value: unknown) {
  const edit = asRecord(value);
  const widget = asRecord(pick(edit, 'fieldWidgetConfigurationRestModel', 'fieldWidgetConfiguration'));
  return present(defined({
    widget: text(edit.widgetType),
    request: shapeRequest(pick(edit, 'fieldRequestConfigurationRestModel', 'fieldRequestConfiguration')),
    template: shapeTemplate(pick(widget, 'templateConfigurationRestModel', 'templateConfiguration')),
    multiple: flag(widget, 'multiple'), unique: flag(widget, 'displayUnique'),
    minCharacters: number(widget.minCharacters), maxSuggestions: number(widget.maxSuggestions),
    autoSelectUnique: flag(widget, 'autoSelectUnique'), autoSelectAll: flag(widget, 'autoSelectAll'),
    alphabetical: flag(widget, 'alphaSort'), escapeHtml: flag(widget, 'htmlEscape'), hidden: flag(widget, 'hide'),
  }));
}

function shapeView(value: unknown) {
  const view = asRecord(value);
  return present(defined({
    request: shapeRequest(view.fieldRequestConfiguration), template: shapeTemplate(view.templateConfiguration),
    maxSuggestions: number(view.maxSuggestions), unique: flag(view, 'displayUnique'),
  }));
}

function shapeDisplay(value: unknown) {
  const display = asRecord(value);
  const views = Object.entries(DISPLAY_VIEWS).map(([key, name]) => [name, shapeView(display[key])] as const);
  return present(defined(Object.fromEntries(views)));
}

function shapeSearch(value: unknown) {
  const search = asRecord(value);
  return present(defined({
    maxSuggestions: number(search.maxSuggestions), unique: flag(search, 'displayUnique'), alphabetical: flag(search, 'alphaSort'),
    minCharacters: number(search.minCharacters),
  }));
}

function shapeSettings(value: unknown) {
  const settings = asRecord(value);
  return present(defined({
    cache: flag(settings, 'cacheActive'), cacheDuration: number(settings.cacheDuration),
    debugger: flag(settings, 'debuggerActive'), bypassJqlSecurity: flag(settings, 'bypassJqlSecurity'),
    createMetaCompatible: flag(settings, 'createMetaCompatibilityActive'),
  }));
}

/** One connected field's whole configuration. */
export function shapeFieldConfiguration(value: unknown) {
  const field = asRecord(value);
  return defined({
    ...shapeFieldSummary(field),
    edit: shapeEdit(pick(field, 'editViewRestModel', 'editView')),
    display: shapeDisplay(pick(field, 'displayViewRestModel', 'displayView')),
    search: shapeSearch(pick(field, 'searchViewRestModel', 'searchView')),
    settings: shapeSettings(pick(field, 'advancedSettingsViewRestModel', 'advancedSettingsView')),
  });
}

const messages = (value: unknown) => {
  const record = asRecord(value);
  const list = (key: string) => nonEmpty(asArray(record[key]).map(plain).filter((entry): entry is string => Boolean(entry)));
  return present(defined({
    critical: list('criticalMessages'), errors: list('errorMessages'), warnings: list('warningMessages'), info: list('infoMessages'),
  }));
};

const option = (value: unknown) => {
  const entry = asRecord(value);
  return defined({ key: text(entry.id), values: asArray(entry.values).map((cell) => plain(cell) ?? ''), selected: flag(entry, 'selected') });
};

/** The options a field offers, a page at a time, with the columns its query gives and any message it raised. */
export function shapeOptions(value: unknown, startAt: number) {
  const result = asRecord(value);
  const options = asArray(result.options).map(option);
  const hasNext = pick(result, 'hasNext', 'isHasNext') === true;
  return defined({
    columns: nonEmpty(asArray(result.columnNames).map(text).filter(Boolean)),
    startAt, returned: options.length, nextStartAt: hasNext ? startAt + options.length : undefined,
    selected: nonEmpty(asArray(result.selectedOptions).map(option)),
    options, readOnlyValue: plain(pick(result, 'readonlyDisplay', 'readOnlyDisplay')), messages: messages(result.message),
  });
}
