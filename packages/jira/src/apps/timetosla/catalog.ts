import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Time to SLA's toolsets are off by default and offered through the tool search once the app is found. They only read:
 * resetting or recalculating an issue's SLAs is left for later.
 */
export const TIME_TO_SLA_CATALOG: ToolCatalog = {
  toolsets: {
    tts_issue_slas: {
      description: 'Time to SLA: whether an issue\'s SLAs are running, paused, met, breached or about to breach, with goal, time elapsed and remaining and deadline; SLAs across the issues a JQL search finds, counted by state; and one SLA\'s history on an issue',
      default: false,
    },
    tts_configuration: {
      description: 'Time to SLA: the SLA definitions (goals, the statuses that start, pause and stop the clock, projects, JQL and calendar) and the business calendars with working hours and holidays',
      default: false,
    },
  },
  tools: {
    tts_getIssueSlas: { toolset: 'tts_issue_slas', access: 'read' },
    tts_findIssueSlas: { toolset: 'tts_issue_slas', access: 'read' },
    tts_getIssueSlaHistory: { toolset: 'tts_issue_slas', access: 'read' },
    tts_getSlaDefinitions: { toolset: 'tts_configuration', access: 'read' },
    tts_getCalendars: { toolset: 'tts_configuration', access: 'read' },
  },
};
