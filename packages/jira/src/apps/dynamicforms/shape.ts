import { asArray, asRecord } from '../../tools/context.js';

/*
 * The shapes keep what Dynamic Forms' administration pages show. A visibility rule says: when this option of a Dynamic
 * Forms field is picked, show that field, perhaps required, with the tooltip and the message shown when it is left
 * empty. A tab rule says which tabs of the issue screen an option shows. Options with no rule of their own, and the
 * layout settings of the pages, are left out.
 */

const MAX_TEXT = 2000;
const PLUGIN = 'com.intenso.jira.plugin.dynamic-forms:';

/** Each Dynamic Forms field type, by its key, with the tool that reads its rules, if any. */
export const FIELD_TYPES: Record<string, { name: string; rules?: string }> = {
  'dynamic-select-customfield': { name: 'Select List (single choice)', rules: 'dynamicforms_getVisibilityRules' },
  'dynamic-multiselect-customfield': { name: 'Select List (multiple choices)', rules: 'dynamicforms_getVisibilityRules' },
  'dynamic-cascadingselect-customfield': { name: 'Select List (cascading)', rules: 'dynamicforms_getVisibilityRules' },
  'dynamic-check-box-customfield': { name: 'Checkboxes', rules: 'dynamicforms_getVisibilityRules' },
  'dynamic-radiobutton-customfield': { name: 'Radio Buttons', rules: 'dynamicforms_getVisibilityRules' },
  'tabs-visibility': { name: 'Tabs Visibility Control', rules: 'dynamicforms_getTabRules' },
  'mapping-select': { name: 'Select Options Mapper' },
  'secured-select': { name: 'Secured Select List (single choice)' },
  'secured-multi-select': { name: 'Secured Select List (multiple choices)' },
  'dynamic-forms-hideFieldAndSetDefaultValueField': { name: 'Hide Field And Set Default Value' },
  'bundled-fields': { name: 'Bundled Field' },
};

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

export function text(value: unknown): string | undefined {
  if (typeof value === 'number') return String(value);
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : value;
}

export const nonEmpty = <T>(items: T[]) => (items.length ? items : undefined);
const yes = (value: unknown) => (value === true ? true : undefined);

/** The Dynamic Forms type key of a Jira field, from its schema, or undefined when it isn't one of the app's fields. */
export function dynamicFormsType(field: Record<string, unknown>): string | undefined {
  const custom = asRecord(field.schema).custom;
  return typeof custom === 'string' && custom.startsWith(PLUGIN) ? custom.slice(PLUGIN.length) : undefined;
}

/** A field from Jira's field list: its id, name, Dynamic Forms type and the tool that reads its rules. */
export function shapeField(field: Record<string, unknown>) {
  const key = dynamicFormsType(field) ?? '';
  const type = FIELD_TYPES[key];
  return defined({ id: text(field.id), name: text(field.name), type: type?.name ?? key, rulesTool: type?.rules });
}

export const shapeContext = (value: unknown) => {
  const context = asRecord(value);
  return defined({ id: text(context.id), name: text(context.name) });
};

/** A field an option shows: required or not, its tooltip and empty message, and whether it is gone from Jira. */
function shapeShownField(value: unknown) {
  const field = asRecord(value);
  return defined({
    id: text(field.fullId) ?? text(field.id), name: text(field.name), required: yes(field.required),
    tooltip: text(field.tooltipMessage), messageWhenEmpty: text(field.validationMessage),
    missingFromJira: field.presentInJira === false ? true : undefined, keepsDefaultValue: yes(field.preserveDefault),
  });
}

/** An option with its rules and those of its child options, or undefined when none of them has any. */
export function shapeOption(value: unknown): Record<string, unknown> | undefined {
  const option = asRecord(value);
  const shows = asArray(option.fields).map(shapeShownField);
  const options = asArray(option.options).map(shapeOption).filter((entry): entry is Record<string, unknown> => Boolean(entry));
  const isDefault = yes(option.defaultValue);
  const disabled = yes(option.isDisabled);
  if (!shows.length && !options.length && !isDefault && !disabled) return undefined;
  return defined({
    id: text(option.id), name: text(option.name), default: isDefault, disabled, shows: nonEmpty(shows), options: nonEmpty(options),
  });
}

/** The field and context a rules answer is for. */
export function shapeSubject(rest: Record<string, unknown>) {
  return defined({
    fieldId: text(rest.customFieldId) ? `customfield_${text(rest.customFieldId)}` : undefined, field: text(rest.customFieldName),
    context: defined({ id: text(rest.contextId), name: text(rest.contextName) }),
    missingFromJira: rest.presentInJira === false ? true : undefined,
  });
}

/** One context's visibility rules: the options that show fields, and the field's own settings. */
export function shapeVisibilityRules(value: unknown) {
  const rest = asRecord(value);
  const all = asArray(asRecord(rest.configuration).options);
  const options = all.map(shapeOption).filter((entry): entry is Record<string, unknown> => Boolean(entry));
  const settings = asRecord(rest.settings);
  return defined({
    ...shapeSubject(rest),
    settings: defined({
      emptyValue: settings.emptyValue, preserveValue: settings.preserveValue,
      preserveOnEditAndTransition: settings.preserveOnEditAndTransition, autocomplete: settings.autocomplete,
    }),
    options: nonEmpty(options), optionsWithoutRules: all.length - options.length || undefined,
  });
}
