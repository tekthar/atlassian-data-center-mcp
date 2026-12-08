import { allOptions, contextFor, fieldKeyOf, listProblem, readContexts, type FieldContext } from '../tools/field-option-operations.js';
import { optionValue, type AdminPages } from './pages.js';

/*
 * A custom field's options one by one, and its default, on Jira's "Edit Options" and "Set Default" admin pages. Unlike
 * the REST API's setOptions, which deletes every option and creates the list again, these keep each option's id, so
 * issues keep their values: an option left out is disabled, not deleted, and can be enabled again.
 */

interface Option {
  id: number;
  value: string;
  disabled: boolean;
}

export interface OptionPlan {
  /** Every option that should be enabled, in order; options left out are disabled. */
  options?: string[];
  /** Options to rename first, old value to new. */
  rename?: Record<string, string>;
}

export type OptionStep =
  | { do: 'rename'; option: string; to: string }
  | { do: 'add' | 'enable' | 'disable'; option: string }
  | { do: 'order'; options: string[] };

const key = (value: string) => value.trim().toLowerCase();

function renamed(current: Option[], rename: Record<string, string>, steps: OptionStep[]): Option[] {
  const options = current.map((option) => ({ ...option }));
  for (const [from, to] of Object.entries(rename)) {
    const option = options.find((item) => key(item.value) === key(from));
    if (!option) throw new Error(`There is no option "${from}" to rename. Nothing was changed.`);
    if (options.some((item) => item !== option && key(item.value) === key(to))) throw new Error(`There is already an option "${to}". Nothing was changed.`);
    steps.push({ do: 'rename', option: option.value, to });
    option.value = to;
  }
  return options;
}

/** The steps from the options a context has now to those wanted, in the order they run. */
export function planOptions(current: Option[], plan: OptionPlan): OptionStep[] {
  const steps: OptionStep[] = [];
  const options = renamed(current, plan.rename ?? {}, steps);
  if (!plan.options) return steps;
  const problem = listProblem(plan.options);
  if (problem) throw new Error(`${problem} Nothing was changed.`);
  const wanted = plan.options.map((value) => options.find((option) => key(option.value) === key(value))?.value ?? value.trim());
  for (const value of wanted) {
    const option = options.find((item) => item.value === value);
    if (!option) steps.push({ do: 'add', option: value });
    else if (option.disabled) steps.push({ do: 'enable', option: value });
  }
  for (const option of options) if (!option.disabled && !wanted.includes(option.value)) steps.push({ do: 'disable', option: option.value });
  const order = [...wanted, ...options.filter((option) => !wanted.includes(option.value)).map((option) => option.value)];
  const after = [...options.map((option) => option.value), ...wanted.filter((value) => !options.some((option) => option.value === value))];
  // Disabled options don't show, so only the enabled ones' order counts; otherwise asking again would move them again.
  if (after.filter((value) => wanted.includes(value)).join('\n') !== wanted.join('\n')) steps.push({ do: 'order', options: order });
  return steps;
}

export class FieldOptionsAdmin {
  constructor(private readonly pages: AdminPages) {}

  /** The context and the id its admin pages know it by. */
  private async where(fieldId: string, contextId?: number): Promise<{ fieldKey: string; context: FieldContext; configId: number }> {
    const fieldKey = fieldKeyOf(fieldId);
    const context = await contextFor(fieldKey, contextId);
    const raw = (await readContexts(fieldKey)).find((item) => Number(item.id) === Number(context.id));
    const configId = Number((raw?.fieldConfigIds as unknown[] | undefined)?.[0] ?? context.id);
    return { fieldKey, context, configId };
  }

  private async options(fieldKey: string, context: FieldContext): Promise<Option[]> {
    return (await allOptions(fieldKey, context)).map((option) => ({ id: Number(option.id), value: String(option.value), disabled: option.disabled === true }));
  }

  async setOptions(fieldId: string, contextId: number | undefined, plan: OptionPlan, dryRun = false) {
    const { fieldKey, context, configId } = await this.where(fieldId, contextId);
    const steps = planOptions(await this.options(fieldKey, context), plan);
    if (!dryRun) {
      for (const [index, step] of steps.entries()) {
        try {
          await this.runStep(fieldKey, context, configId, step);
        } catch (error) {
          throw new Error(`${error instanceof Error ? error.message : String(error)} Stopped at step ${index + 1} of ${steps.length}; the steps before it were made.`);
        }
      }
    }
    return { ...(dryRun ? { dryRun } : { done: true }), fieldId: fieldKey, context: { id: context.id, name: context.name }, changes: steps.length, steps, options: await this.options(fieldKey, context) };
  }

  private async runStep(fieldKey: string, context: FieldContext, configId: number, step: OptionStep): Promise<void> {
    const page = 'EditCustomFieldOptions';
    if (step.do === 'add') {
      await this.pages.fill(`${page}!default.jspa?fieldConfigId=${configId}`, /EditCustomFieldOptions!add\.jspa/, { addValue: step.option }, `add the option "${step.option}"`);
      return;
    }
    const idOf = async (value: string) => {
      const option = (await this.options(fieldKey, context)).find((item) => item.value === value);
      if (!option) throw new Error(`The option "${value}" is gone.`);
      return option.id;
    };
    if (step.do === 'rename') {
      const form = await this.pages.form(`${page}!edit.jspa?fieldConfigId=${configId}&selectedValue=${await idOf(step.option)}`, /EditCustomFieldOptions!update\.jspa/, 'option edit');
      await this.pages.submit(form, { value: step.to }, `rename the option "${step.option}"`);
    } else if (step.do === 'order') {
      for (const value of step.options) await this.pages.follow(`${page}!moveToLast.jspa`, { fieldConfigId: configId, selectedValue: await idOf(value) }, `move the option "${value}"`);
    } else {
      await this.pages.follow(`${page}!${step.do}.jspa`, { fieldConfigId: configId, selectedValue: await idOf(step.option) }, `${step.do} the option "${step.option}"`);
    }
  }

  private async defaultForm(fieldKey: string, configId: number) {
    const form = await this.pages.form(`EditCustomFieldDefaults!default.jspa?fieldConfigId=${configId}`, /EditCustomFieldDefaults\.jspa/, 'default value');
    if (!form.fields.some((field) => field.name === fieldKey && field.options)) throw new Error(`${fieldKey} isn't a single-choice field (select or radio buttons); set its default on its own page in Jira.`);
    return form;
  }

  /** Sets a select or radio field's default option in a context, or none with null. */
  async setDefault(fieldId: string, contextId: number | undefined, value: string | null) {
    const { fieldKey, context, configId } = await this.where(fieldId, contextId);
    const form = await this.defaultForm(fieldKey, configId);
    const chosen = value === null ? '-1' : optionValue(form, fieldKey, value, 'option');
    await this.pages.submit(form, { [fieldKey]: chosen }, `set the default of ${fieldKey}`);
    const after = await this.defaultForm(fieldKey, configId);
    const option = after.fields.find((field) => field.name === fieldKey)?.options?.find((item) => item.value === after.values[fieldKey]);
    return { done: true, fieldId: fieldKey, context: { id: context.id, name: context.name }, default: option && option.value !== '-1' ? { id: option.value, value: option.label } : null };
  }
}
