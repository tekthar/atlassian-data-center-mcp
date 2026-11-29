import { z } from 'zod';
import { formatToolResponse, respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import * as charts from './chart-operations.js';
import { compareToBaseline, getSchedule } from './schedule-operations.js';
import { ganttToolSchemas as schemas } from './schemas.js';

const oneChart = (args: charts.ChartRef) =>
  (Boolean(args.structureId) === Boolean(args.ganttId) ? 'Give structureId or ganttId, not both.' : undefined);

const refuse = (error: string) => formatToolResponse({ success: false, error });

function registerScheduleTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('gantt_getSchedule', {
    description: `Read a Gantt Charts for Structure schedule in the ${context.instanceType}: each row's scheduled start and finish, milestone date, duration in working hours, progress, total slack, whether it is on the critical path, its scheduling mode and any scheduling error, as the chart computes them. Optionally only critical rows, rows with errors, or milestones.`,
    inputSchema: z.object(schemas.getSchedule),
  }, async (args) => {
    const problem = oneChart(args);
    return problem ? refuse(problem) : respond(() => getSchedule(args), 'Error reading the Gantt schedule');
  });

  tools.registerTool('gantt_compareToBaseline', {
    description: `Compare a Gantt Charts for Structure schedule with one of its baselines in the ${context.instanceType}: each row's start and finish now and in the baseline, and how many calendar days each moved (later is positive). Optionally only rows that moved. Find baselines with gantt_getBaselines.`,
    inputSchema: z.object(schemas.compareToBaseline),
  }, async (args) => respond(() => compareToBaseline(args), 'Error comparing with the Gantt baseline'));
}

export function registerGanttReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerScheduleTools(tools, context);

  tools.registerTool('gantt_getCharts', {
    description: `List Gantt Charts for Structure charts in the ${context.instanceType}: each chart's structure, name, start date and configuration. Every structure has at most one chart; filter by structure, name or chart id.`,
    inputSchema: z.object(schemas.getCharts),
  }, async (args) => respond(() => charts.getCharts(args), 'Error listing Gantt charts'));

  tools.registerTool('gantt_getBaselines', {
    description: `List the baselines of a Gantt Charts for Structure chart in the ${context.instanceType}: saved schedules with their names, types, creators and dates, to compare with gantt_compareToBaseline.`,
    inputSchema: z.object(schemas.chartRef),
  }, async (args) => {
    const problem = oneChart(args);
    return problem ? refuse(problem) : respond(() => charts.getBaselines(args), 'Error listing Gantt baselines');
  });

  tools.registerTool('gantt_getLevelingStatus', {
    description: `Get the latest resource leveling run of a Gantt Charts for Structure chart in the ${context.instanceType}: who started it, from which day, for which resources, and its progress.`,
    inputSchema: z.object(schemas.chartRef),
  }, async (args) => {
    const problem = oneChart(args);
    return problem ? refuse(problem) : respond(() => charts.getLevelingStatus(args), 'Error reading the Gantt leveling run');
  });
}
