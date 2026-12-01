import { asArray, asRecord, stripNoise } from '../../tools/context.js';
import type { PpmClient } from '../softwareplant.js';
import { BIGPICTURE_PPM } from './client.js';

/*
 * The public API answers which tasks a box plans with its own task ids, so the Jira issue behind each is read
 * with its bulk field read: by default the task's Key and Summary, which every task has. Both routes are POSTs
 * that only read. GET /ppm/boxarea/tasks/date-range (TaskQueryServer) lists the Jira tasks whose Start Date and
 * End Date fields fall in a range, by their ext platform task keys, which the bulk read takes too.
 */
export const DEFAULT_ISSUE_FIELDS = ['Key', 'Summary'];

/** The scheduling fields SchedulingTaskFieldDefinitions names, which a Gantt chart draws. */
export const SCHEDULE_FIELDS = ['Key', 'Summary', 'Start Date', 'End Date'];

interface BoxTask {
  taskId?: string;
  childTaskIds?: string[];
}

interface TaskFields {
  taskId?: string;
  fields?: Array<{ name?: string; value?: unknown }>;
}

/**
 * A field value as the API sends it, such as `{ dataTypeId, value }`, `{ dataTypeId, number }` or
 * `{ summary }`, reduced to the value when it holds only one.
 */
export function plainValue(value: unknown): unknown {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
  const { dataTypeId: _type, ...rest } = value as Record<string, unknown>;
  const keys = Object.keys(rest);
  return keys.length === 1 ? rest[keys[0]] : rest;
}

const fieldMap = (task: TaskFields) =>
  Object.fromEntries((task.fields ?? []).map((field) => [String(field.name), plainValue(field.value)]));

async function boxTasks(client: PpmClient, boxId: string): Promise<BoxTask[]> {
  const scope = await client.call<{ taskInBoxes?: Array<{ boxId?: string; tasks?: BoxTask[] }> }>({
    method: 'POST', url: '/ppm/boxarea/task/scope', body: { boxIds: [boxId] },
  }, `Box ${boxId}`);
  return (scope?.taskInBoxes ?? []).find((box) => box.boxId === boxId)?.tasks ?? [];
}

async function bulkFields(client: PpmClient, taskKeys: string[], fieldNames: string[], subject: string): Promise<TaskFields[]> {
  const answer = await client.call<{ tasksFields?: TaskFields[] }>({
    method: 'POST', url: '/ppm/task/core/task/field/bulk', body: { taskIdOrExtPlatformTaskKeys: taskKeys, fieldNames },
  }, subject);
  return answer?.tasksFields ?? [];
}

async function taskFields(client: PpmClient, taskIds: string[], fieldNames: string[]): Promise<Map<string, Record<string, unknown>>> {
  const tasks = await bulkFields(client, taskIds, fieldNames, `The ${client.appName} fields of the box's issues`);
  return new Map(tasks.map((task) => [String(task.taskId), fieldMap(task)]));
}

export interface BoxIssuesPage {
  boxId: string;
  fieldNames?: string[];
  startAt?: number;
  limit?: number;
}

/** A page of the issues a box plans, each with the fields asked for and its sub-tasks' task ids. */
export async function getBoxIssues(
  { boxId, fieldNames, startAt = 0, limit }: BoxIssuesPage, pageSize: number,
  client: PpmClient = BIGPICTURE_PPM, defaultFields: string[] = DEFAULT_ISSUE_FIELDS,
) {
  const tasks = await boxTasks(client, boxId);
  const page = tasks.slice(startAt, startAt + (limit ?? pageSize)).filter((task) => task.taskId !== undefined);
  const fields = page.length ? await taskFields(client, page.map((task) => String(task.taskId)), fieldNames?.length ? fieldNames : defaultFields) : new Map();
  const issues = page.map(({ taskId, childTaskIds }) => ({
    taskId,
    fields: fields.get(String(taskId)) ?? {},
    ...(childTaskIds?.length ? { childTaskIds } : {}),
  }));
  return stripNoise({ boxId, total: tasks.length, startAt, issues });
}

export interface ScheduledPage {
  startDate: string;
  endDate: string;
  fieldNames?: string[];
  startAt?: number;
  limit?: number;
}

/** A page of the Jira issues scheduled in a date range, each with the fields asked for, by default its schedule. */
export async function getIssuesScheduledBetween(client: PpmClient, { startDate, endDate, fieldNames, startAt = 0, limit }: ScheduledPage, pageSize: number) {
  const { ids } = asRecord(await client.call({
    method: 'GET', url: '/ppm/boxarea/tasks/date-range', query: { startDate, endDate },
  }, `The issues scheduled from ${startDate} to ${endDate}`));
  const taskKeys = asArray(ids).map(String);
  const page = taskKeys.slice(startAt, startAt + (limit ?? pageSize));
  const subject = `The ${client.appName} fields of the issues scheduled from ${startDate} to ${endDate}`;
  const tasks = page.length ? await bulkFields(client, page, fieldNames?.length ? fieldNames : SCHEDULE_FIELDS, subject) : [];
  const issues = tasks.map((task) => ({ taskId: task.taskId, fields: fieldMap(task) }));
  return stripNoise({ startDate, endDate, total: taskKeys.length, startAt, issues });
}
