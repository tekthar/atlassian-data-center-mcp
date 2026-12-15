import { asArray, asRecord } from '../../tools/context.js';
import { defined, text, type Entry, type ModelView } from './model-shape.js';

/*
 * A risk is an issue whose Risk Register fields are set. The app names its fields by role in GET /fields, with each
 * select field's options and their positions. Jira gives an issue's select field as the option picked, so the step of
 * the model it stands for is found from that option's position. The app calculates its inherent and residual risk
 * fields, so their level is worked out here from the model's matrix, as the app does, rather than read from Jira.
 */

const SCALES = ['inherentImpact', 'inherentProbab', 'residualImpact', 'residualProbab'] as const;
const PLANS = ['treatmentPlan', 'contingencyPlan', 'realization'] as const;
type Role = typeof SCALES[number] | 'treatment' | typeof PLANS[number];

export interface RiskFields {
  ids: Partial<Record<Role, string>>;
  positions: Map<string, number>;
}

export function readRiskFields(value: unknown): RiskFields {
  const fields = asRecord(value);
  const ids: Partial<Record<Role, string>> = {};
  const positions = new Map<string, number>();
  for (const role of [...SCALES, 'treatment', ...PLANS] as Role[]) {
    const field = asRecord(fields[role]);
    if (field.id === undefined || field.id === null) continue;
    ids[role] = `customfield_${String(field.id).replace(/^customfield_/, '')}`;
    for (const option of asArray(field.options).map(asRecord)) positions.set(String(option.id), Number(option.seq));
  }
  return { ids, positions };
}

/** The issue fields to ask Jira for: the summary and status, the scales and treatment, and, for one risk, its plans. */
export const riskFieldIds = (risk: RiskFields, full: boolean): string[] =>
  ['summary', 'status', ...(full ? ['project', 'issuetype'] : []), ...[...SCALES, 'treatment' as const, ...(full ? PLANS : [])]
    .map((role) => risk.ids[role]).filter((id): id is string => !!id)];

/** A select field's option, or a text field's text; other kinds of value, such as a user, are left out. */
export function fieldText(value: unknown): string | undefined {
  if (Array.isArray(value)) return value.map(fieldText).filter(Boolean).join(', ') || undefined;
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' ? text(value) : text(asRecord(value).value);
}

function pick(steps: Entry[], value: unknown, positions: Map<string, number>): Entry | undefined {
  const position = positions.get(String(asRecord(value).id));
  return position === undefined ? undefined : steps[position];
}

type Scale = typeof SCALES[number];

function estimate(values: Entry, risk: RiskFields, model: ModelView, impactRole: Scale, probabilityRole: Scale) {
  const impactValue = values[risk.ids[impactRole] ?? ''];
  const probabilityValue = values[risk.ids[probabilityRole] ?? ''];
  if (!impactValue && !probabilityValue) return undefined;
  const impact = pick(model.impacts, impactValue, risk.positions);
  const probability = pick(model.probabilities, probabilityValue, risk.positions);
  return defined({
    probability: text(probability?.name) ?? fieldText(probabilityValue),
    impact: text(impact?.name) ?? fieldText(impactValue),
    level: impact && probability ? model.levelName(impact.id, probability.id) : undefined,
  });
}

/** A risk's estimates and treatment, and, with `full`, its plans. */
export function shapeRisk(issue: Entry, risk: RiskFields, model: ModelView, full = false) {
  const values = asRecord(issue.fields);
  const valueOf = (role: Role) => fieldText(values[risk.ids[role] ?? '']);
  return defined({
    key: issue.key,
    summary: text(values.summary),
    status: text(asRecord(values.status).name),
    inherent: estimate(values, risk, model, 'inherentImpact', 'inherentProbab'),
    residual: estimate(values, risk, model, 'residualImpact', 'residualProbab'),
    treatment: valueOf('treatment'),
    ...(full ? { treatmentPlan: valueOf('treatmentPlan'), contingencyPlan: valueOf('contingencyPlan'), realization: valueOf('realization') } : {}),
  });
}
