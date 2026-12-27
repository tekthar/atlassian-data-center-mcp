import { z } from 'zod';

const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A project key such as RISK');

export const DEFAULT_RISKS = 25;
export const MAX_RISKS = 50;

export const riskRegisterToolSchemas = {
  getRiskModels: {},
  getRiskModel: {
    modelId: z.number().int().min(1).optional().describe('The risk model, by id, from riskregister_getRiskModels'),
    projectKey: projectKey.optional().describe('Or the project whose risks the model scores, such as RISK; give one of the two'),
  },
  getRisk: {
    issueKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'An issue key such as RISK-12').describe('The risk, by issue key, such as RISK-12'),
  },
  findRisks: {
    projectKey: projectKey.describe('The project, such as RISK'),
    startAt: z.number().int().min(0).optional().describe('How many risks to skip, for the next page'),
    maxResults: z.number().int().min(1).max(MAX_RISKS).optional().describe(`How many risks to return, up to ${MAX_RISKS}; ${DEFAULT_RISKS} by default`),
  },
};
