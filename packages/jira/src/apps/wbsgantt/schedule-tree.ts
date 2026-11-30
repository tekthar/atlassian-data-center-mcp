import { asArray, asRecord } from '../../tools/context.js';
import { defined } from './chart.js';
import { callWbsGantt } from './client.js';

/*
 * GET /task (TaskService.getTaskList) reads filter, node and cp from the request and answers a GanttTaskList:
 * { tasks, message }, where each GanttTask holds its children in `tasks` and says whether it is a `leaf`. node=root
 * builds the chart from its top. A node whose children aren't sent is asked for by its id, as the chart page does
 * when a row is expanded, within a bounded number of requests.
 */

export type Task = Record<string, unknown>;

/** Most extra requests made for the children of rows the first answer didn't expand. */
export const MAX_NODE_REQUESTS = 40;

export interface TaskTree {
  tasks: Task[];
  message?: string;
  incomplete?: boolean;
}

export interface Row {
  task: Task;
  level: number;
  parent?: Task;
}

const tasksOf = (value: unknown): Task[] => asArray(value).map(asRecord);

async function fetchNode(filter: string, node: string, cp: string | undefined) {
  const answer = asRecord(await callWbsGantt({ method: 'GET', url: '/task', query: defined({ filter, node, cp }) }, 'The chart'));
  return { tasks: tasksOf(answer.tasks), message: typeof answer.message === 'string' && answer.message ? answer.message : undefined };
}

const needsChildren = (task: Task) => task.leaf === false && (task.tasks === undefined || task.tasks === null);

/** The chart's tree, with the children of unexpanded rows fetched until maxRows rows or the request budget is reached. */
export async function loadTree(filter: string, cp: string | undefined, maxRows: number): Promise<TaskTree> {
  const root = await fetchNode(filter, 'root', cp);
  const queue = [...root.tasks];
  let requests = 0;
  let rows = 0;
  let incomplete = false;
  while (queue.length) {
    const task = queue.shift() as Task;
    rows += 1;
    if (needsChildren(task)) {
      if (requests >= MAX_NODE_REQUESTS || rows >= maxRows) { incomplete = true; continue; }
      requests += 1;
      task.tasks = (await fetchNode(filter, String(task.id), cp)).tasks;
    }
    queue.push(...tasksOf(task.tasks));
  }
  return defined({ tasks: root.tasks, message: root.message, incomplete: incomplete || undefined }) as unknown as TaskTree;
}

/** The tree as rows, each with its depth and parent, in the chart's order. */
export function flatten(tasks: Task[], level = 0, parent?: Task, rows: Row[] = []): Row[] {
  for (const task of tasks) {
    rows.push({ task, level, parent });
    flatten(tasksOf(task.tasks), level + 1, task, rows);
  }
  return rows;
}
