import { resolveIssueTypes } from '../tools/field-context-operations.js';
import { idIn, marked, optionValue, paramOf, tableRows, type AdminPages, type TableRow } from './pages.js';

/*
 * Issue type screen schemes and field configuration schemes both map issue types to something (a screen scheme, a
 * field configuration), with a default for the issue types not mapped. Their admin pages work alike: a table of the
 * mappings, a form to add one, a form to change one and a link to delete one. This reads and changes either.
 */

export type Target = string | number;

export interface MappingKind {
  /** E.g. "screen scheme": what each issue type is mapped to. */
  targetWhat: string;
  configure: (schemeId: number) => string;
  table: string;
  /** The link to the target in the mapping's row. */
  targetLink: RegExp;
  /** The id of a target whose row has no such link: the default field configuration. */
  targetFallbackId?: number;
  add: (schemeId: number) => [string, RegExp];
  edit: (schemeId: number, issueTypeId?: string) => [string, RegExp];
  remove: string;
  /** The select of the target on the add and edit forms. */
  targetField: string;
  /** The option a wanted target is, where it differs from its id or name: the default field configuration is "". */
  optionOf?: (wanted: Target) => Target;
}

export interface MappingTarget {
  id?: number;
  name: string;
}

export interface Mappings {
  default: MappingTarget;
  issueTypes: { issueType: string; issueTypeId: string; target: MappingTarget }[];
}

export interface MappingWanted {
  default?: Target;
  /** By issue type name or id; null takes the issue type back to the default. */
  issueTypes?: Record<string, Target | null>;
}

export interface MappingStep {
  do: 'add' | 'change' | 'remove';
  issueType: string;
  issueTypeId?: string;
  target?: Target;
}

function mappingOf(kind: MappingKind, row: TableRow) {
  const edit = (row.links[2] ?? []).find((href) => /Edit/i.test(href));
  const name = marked(row.html[0] ?? '', 'data-scheme-field', 'issue-type') ?? row.cells[0];
  const target: MappingTarget = { id: idIn(row.links[1] ?? [], kind.targetLink) ?? kind.targetFallbackId, name: row.cells[1] };
  return { issueType: name, issueTypeId: paramOf(edit, 'issueTypeId'), target };
}

export async function readMappings(pages: AdminPages, kind: MappingKind, schemeId: number): Promise<Mappings> {
  const rows = tableRows(await pages.read(kind.configure(schemeId)), kind.table).map((row) => mappingOf(kind, row));
  const fallback = rows.find((row) => row.issueTypeId === undefined);
  if (!fallback) throw new Error(`Jira didn't show the default ${kind.targetWhat} of scheme ${schemeId}.`);
  return {
    default: fallback.target,
    issueTypes: rows.filter((row) => row.issueTypeId !== undefined).map((row) => ({ issueType: row.issueType, issueTypeId: String(row.issueTypeId), target: row.target })),
  };
}

const sameTarget = (current: MappingTarget, wanted: Target) =>
  String(current.id) === String(wanted) || current.name.toLowerCase() === String(wanted).toLowerCase();

/** The steps from the mappings a scheme has now to those wanted. */
export async function planMappings(current: Mappings, wanted: MappingWanted): Promise<MappingStep[]> {
  const steps: MappingStep[] = [];
  if (wanted.default !== undefined && !sameTarget(current.default, wanted.default)) steps.push({ do: 'change', issueType: 'Default', target: wanted.default });
  const entries = Object.entries(wanted.issueTypes ?? {});
  const types = await resolveIssueTypes(entries.map(([issueType]) => issueType));
  entries.forEach(([, target], index) => {
    const type = types[index];
    const mapped = current.issueTypes.find((item) => item.issueTypeId === type.id);
    if (target === null) {
      if (mapped) steps.push({ do: 'remove', issueType: type.name, issueTypeId: type.id });
    } else if (!mapped) {
      steps.push({ do: 'add', issueType: type.name, issueTypeId: type.id, target });
    } else if (!sameTarget(mapped.target, target)) {
      steps.push({ do: 'change', issueType: type.name, issueTypeId: type.id, target });
    }
  });
  return steps;
}

async function runStep(pages: AdminPages, kind: MappingKind, schemeId: number, step: MappingStep): Promise<void> {
  if (step.do === 'remove') {
    await pages.follow(kind.remove, { id: schemeId, issueTypeId: step.issueTypeId }, `take ${step.issueType} off the scheme`);
    return;
  }
  const [path, action] = step.do === 'add' ? kind.add(schemeId) : kind.edit(schemeId, step.issueTypeId);
  const form = await pages.form(path, action, `${kind.targetWhat} of ${step.issueType}`);
  const wanted = kind.optionOf?.(step.target ?? '') ?? step.target ?? '';
  const values: Record<string, string> = { [kind.targetField]: optionValue(form, kind.targetField, wanted, kind.targetWhat) };
  if (step.do === 'add') values.issueTypeId = optionValue(form, 'issueTypeId', step.issueTypeId ?? '', 'issue type not yet in the scheme');
  await pages.submit(form, values, `map ${step.issueType} to ${String(step.target)}`);
}

/** Makes the mappings given and leaves the others; with dryRun, only returns the steps. */
export async function setMappings(pages: AdminPages, kind: MappingKind, schemeId: number, wanted: MappingWanted, dryRun = false) {
  const steps = await planMappings(await readMappings(pages, kind, schemeId), wanted);
  if (!dryRun) {
    for (const [index, step] of steps.entries()) {
      try {
        await runStep(pages, kind, schemeId, step);
      } catch (error) {
        throw new Error(`${error instanceof Error ? error.message : String(error)} Stopped at step ${index + 1} of ${steps.length}; the steps before it were made.`);
      }
    }
  }
  return { ...(dryRun ? { dryRun } : { done: true }), changes: steps.length, steps, mappings: await readMappings(pages, kind, schemeId) };
}
