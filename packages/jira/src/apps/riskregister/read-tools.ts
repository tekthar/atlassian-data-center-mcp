import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getRiskModel, getRiskModels } from './model-operations.js';
import { findRisks, getRisk } from './risk-operations.js';
import { riskRegisterToolSchemas as schemas } from './schemas.js';

const SHOWN = 'A model is shown when it is the default, which scores the risks of every project without a model of its own, or applies to a project you may browse, and to Jira administrators; only the projects you may browse are named.';

function registerModelTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('riskregister_getRiskModels', {
    description: `List Risk Register's risk models in the ${context.instanceType}: each one's id and name, whether it is the default, the projects it scores risks for, and whether the app found it healthy. ${SHOWN}`,
    inputSchema: z.object(schemas.getRiskModels),
  }, async () => respond(() => getRiskModels(), 'Error listing Risk Register risk models'));

  tools.registerTool('riskregister_getRiskModel', {
    description: `Read a Risk Register risk model in the ${context.instanceType}, by id or by the project whose risks it scores: its probability and impact scales and levels of risk, highest first, with their descriptions and magnitudes, and its matrix, the level of risk for each pair of a probability and an impact, laid out as the app draws it. ${SHOWN}`,
    inputSchema: z.object(schemas.getRiskModel),
  }, async (args) => respond(() => getRiskModel(args), 'Error reading the Risk Register risk model'));
}

function registerRiskTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('riskregister_getRisk', {
    description: `Read a risk in the ${context.instanceType}, an issue Risk Register assesses: its inherent and residual probability, impact and level of risk, worked out from its project's risk model as the app does, and its treatment, treatment plan, contingency plan and realization. The issue is read through Jira, so only issues you may browse.`,
    inputSchema: z.object(schemas.getRisk),
  }, async ({ issueKey }) => respond(() => getRisk(issueKey), 'Error reading the Risk Register risk'));

  tools.registerTool('riskregister_findRisks', {
    description: `List the assessed risks in a project in the ${context.instanceType}, those whose Risk Register Impact or Probability is set, a page at a time by issue key: each one's summary, status, inherent and residual level of risk and treatment. Searched through Jira, so only issues you may browse. riskregister_getRisk reads one risk's plans.`,
    inputSchema: z.object(schemas.findRisks),
  }, async (args) => respond(() => findRisks(args), 'Error listing Risk Register risks'));
}

export function registerRiskRegisterReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerModelTools(tools, context);
  registerRiskTools(tools, context);
}
