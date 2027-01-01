import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { listScheduledExportRuns, listScheduledExports } from './schedule-operations.js';
import { DEFAULT_SCHEDULES, LOGGED_RUNS, exporterToolSchemas as schemas } from './schemas.js';

const SCOPE = 'your own, or everyone\'s for a Jira administrator, as the app gives them';
const SCHEDULE = 'its id and name, whether it is active, its owner and the people it mails the file to by display name (ownerHidden, or recipientsHidden counting those Jira doesn\'t show you), the days it runs on (days of the month, or weekdays) and its time zone, when it was created and last ran, the JQL or filter id whose issues it exports, the format (excel, csv with its delimiter, or pdf with its page size and orientation), which columns (user: the owner\'s own, filter: the filter\'s, or default: Jira\'s default) and the extra content exported, such as comments, transitions and attachments';
const RUN = 'when it was queued, started and ended, whether it was started by hand, whether the file was made and mailed, and what went wrong, in plain words';

export function registerExporterReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('exporter_listScheduledExports', {
    description: `List the Exporter for Jira scheduled exports in the ${context.instanceType}, ${SCOPE}, by name, ${DEFAULT_SCHEDULES} at a time unless you say; more says whether there are more. Each with ${SCHEDULE}. Use exporter_listScheduledExportRuns for a schedule's runs. Nothing is exported, run or changed.`,
    inputSchema: z.object(schemas.listScheduledExports),
  }, async (args) => respond(() => listScheduledExports(args), 'Error listing the Exporter scheduled exports'));

  tools.registerTool('exporter_listScheduledExportRuns', {
    description: `List the last ${LOGGED_RUNS} runs of an Exporter for Jira scheduled export in the ${context.instanceType}, newest first: each with ${RUN}. A scheduled export that isn't yours is answered as not found, unless you are a Jira administrator. Nothing is exported, run or changed.`,
    inputSchema: z.object(schemas.listScheduledExportRuns),
  }, async (args) => respond(() => listScheduledExportRuns(args), 'Error listing the Exporter scheduled export runs'));
}
