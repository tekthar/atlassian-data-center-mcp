import { asArray, asRecord } from '../../tools/context.js';
import { callJsdExtension } from './client.js';
import { defined, listOrNothing, nameOf, projectIdOf, rowsOf } from './shape.js';

/*
 * Field security rows (FieldSecurity) name a custom field and a request type, the `groups` that may see the field,
 * and `hideForAll`. FieldSecurityUtils hides a field from a portal user when hideForAll is set or when the user is in
 * none of the groups. Dynamic forms (FieldConfiguration) pair a trigger field with its project form and the global
 * one, `isGlobalInUse` saying which applies; a form lists the trigger field's options, each with the related fields
 * that appear on the request form when the customer picks it. Both handlers only query the app's tables.
 */

const flag = (row: Record<string, unknown>, name: string) => row[name] ?? row[name.replace(/^is([A-Z])/, (_, c: string) => c.toLowerCase())];

/** The fields a service desk shows only to some groups on the customer portal, or hides from everyone. */
export async function getFieldVisibility(projectKey: string) {
  const projectId = await projectIdOf(projectKey);
  const rows = rowsOf(await callJsdExtension({
    method: 'GET', url: '/jsdextender/FieldSecurityListForProject', query: { projectId },
  }, `Project ${projectKey}`));
  return defined({
    projectKey,
    fields: rows.map((row) => defined({
      id: row.id,
      field: row.customFieldName,
      fieldId: row.customFieldId,
      requestType: row.requestTypeName,
      requestTypeId: row.requestTypeId,
      hiddenFromEveryone: flag(row, 'hideForAll') || undefined,
      visibleOnlyTo: flag(row, 'hideForAll') ? undefined : listOrNothing(asArray(row.groups)),
    })),
    note: rows.length ? undefined : 'Extension for JSM hides none of this service desk\'s fields.',
  });
}

function relatedField(value: unknown) {
  const field = asRecord(value);
  const types = asArray(field.requestTypes).map(nameOf);
  return defined({
    field: field.fieldName,
    fieldId: field.fieldId,
    required: flag(field, 'isRequired') || undefined,
    requestTypes: listOrNothing(types.length ? types : asArray(field.requestTypesIds)),
  });
}

function formOption(value: unknown) {
  const option = asRecord(value);
  return defined({
    option: option.optionName,
    optionId: option.optionId,
    disabled: option.disabled || undefined,
    context: asRecord(option.context).name,
    shows: listOrNothing(asArray(option.relatedFields).map(relatedField)),
  });
}

function dynamicForm(row: Record<string, unknown>) {
  const usesGlobal = Boolean(flag(row, 'isGlobalInUse'));
  const form = asRecord(usesGlobal ? row.global : row.project);
  const field = asRecord(row.field ?? form.field);
  const options = asArray(form.options).map(formOption);
  return defined({
    field: field.fieldName,
    fieldId: field.fieldId ?? form.fieldId,
    type: field.type,
    form: usesGlobal ? 'global' : 'project',
    enabled: flag(form, 'isEnabled'),
    options: listOrNothing(options.filter((option) => option.shows)),
    optionsShowingNothing: options.filter((option) => !option.shows).length || undefined,
  });
}

/** A service desk's dynamic forms: for each trigger field, which fields each of its options shows on the request form. */
export async function getDynamicForms(projectKey: string) {
  const projectId = await projectIdOf(projectKey);
  const rows = rowsOf(await callJsdExtension({ method: 'GET', url: '/dynamicform', query: { projectId } }, `Project ${projectKey}`));
  return defined({
    projectKey,
    forms: rows.map(dynamicForm),
    note: rows.length ? undefined : 'This service desk has no Extension for JSM dynamic forms.',
  });
}
