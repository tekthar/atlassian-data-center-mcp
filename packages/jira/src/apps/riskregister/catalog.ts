import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Risk Register's toolset is off by default and offered through the tool search once the app is found. It only reads:
 * the risk models that score risks, and the risks in the projects and issues Jira lets the caller browse, each with
 * its inherent and residual probability, impact and level of risk. It never assesses a risk or changes a model.
 */
const TOOLSET = 'riskregister_risks';

export const RISK_REGISTER_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Risk Register: the risk models (probability and impact scales, levels of risk and the matrix) and the risks in a project or issue, with their inherent and residual level of risk',
      default: false,
    },
  },
  tools: {
    riskregister_getRiskModels: { toolset: TOOLSET, access: 'read' },
    riskregister_getRiskModel: { toolset: TOOLSET, access: 'read' },
    riskregister_getRisk: { toolset: TOOLSET, access: 'read' },
    riskregister_findRisks: { toolset: TOOLSET, access: 'read' },
  },
};
