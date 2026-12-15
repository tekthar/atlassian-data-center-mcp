import { IssueService } from '../../jira-client/services/IssueService.js';
import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { SearchService } from '../../jira-client/services/SearchService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callRiskRegister } from './client.js';
import { relevantModel } from './model-operations.js';
import { defined, readModel, text } from './model-shape.js';
import { readRiskFields, riskFieldIds, shapeRisk, type RiskFields } from './risk-shape.js';
import { DEFAULT_RISKS, MAX_RISKS } from './schemas.js';

/*
 * Risks are read through Jira's own issue and search APIs, as the caller, so only issues they may browse are read.
 * The project's model is read once Jira has found the issue or project for them.
 */

const NOT_ASSESSED = 'This issue has no risk assessment: its Impact and Probability fields are empty.';

const riskFields = async (): Promise<RiskFields> =>
  readRiskFields(await callRiskRegister({ method: 'GET', url: '/fields' }, 'Risk Register\'s fields'));

const modelSummary = (model: { id: number; name?: string }) => defined({ id: model.id, name: model.name });

export async function getRisk(issueKey: string) {
  const risk = await riskFields();
  const issue = asRecord(await IssueService.getIssue1(issueKey.toUpperCase(), undefined, riskFieldIds(risk, true).join(',')));
  const fields = asRecord(issue.fields);
  const model = readModel(await relevantModel(asRecord(fields.project).id));
  const shaped = shapeRisk(issue, risk, model, true);
  return defined({
    ...shaped,
    project: text(asRecord(fields.project).key),
    issueType: text(asRecord(fields.issuetype).name),
    model: modelSummary(model),
    note: shaped.inherent ? undefined : NOT_ASSESSED,
  });
}

/** JQL for the project's assessed risks: those whose Impact or Probability is set. */
function risksQuery(risk: RiskFields, projectId: unknown): string {
  const scales = [risk.ids.inherentImpact, risk.ids.inherentProbab].filter((id): id is string => !!id);
  if (!scales.length) throw new Error('Risk Register\'s Impact and Probability fields weren\'t found.');
  const clauses = scales.map((id) => `cf[${id.replace(/^customfield_/, '')}] is not EMPTY`).join(' OR ');
  return `project = ${projectId} AND (${clauses}) ORDER BY key ASC`;
}

export interface FindRisksArgs {
  projectKey: string;
  startAt?: number;
  maxResults?: number;
}

export async function findRisks({ projectKey, startAt = 0, maxResults = DEFAULT_RISKS }: FindRisksArgs) {
  const [risk, project] = await Promise.all([riskFields(), ProjectService.getProject(projectKey.toUpperCase()).then(asRecord)]);
  const [model, result] = await Promise.all([
    relevantModel(project.id).then(readModel),
    SearchService.searchUsingSearchRequest({
      jql: risksQuery(risk, project.id), startAt, maxResults: Math.min(maxResults, MAX_RISKS), fields: riskFieldIds(risk, false),
    }).then(asRecord),
  ]);
  const risks = asArray(result.issues).map(asRecord).map((issue) => shapeRisk(issue, risk, model));
  const total = Number(result.total ?? risks.length);
  return defined({
    project: text(project.key),
    model: modelSummary(model),
    total,
    startAt,
    risks,
    nextStartAt: startAt + risks.length < total ? startAt + risks.length : undefined,
  });
}
