import { displayNamesOfUsernames } from '../people.js';
import { readApprovals } from './client.js';
import { MAX_APPROVALS, periodProblem } from './schemas.js';
import { approvalOf, defined, positive, rowsOf, type Json } from './shape.js';

/*
 * Planyway gives the signed-in user only their own timesheet approvals, the periods of time they submitted, and those
 * submitted to them to approve, with the period, status, approved time and comment of each. Both lists only read,
 * though the app takes them as POST. People are kept by username and named by display name only; one Jira doesn't
 * show the caller is left unnamed.
 */
type Period = { from?: string; to?: string };

const usernames = (rows: Json[]) => rows.flatMap((row) => [row.accountId, row.approverId])
  .filter((name): name is string => typeof name === 'string' && name.length > 0);

async function approvals(route: string, args: Period, subject: string) {
  const problem = periodProblem(args);
  if (problem) throw new Error(problem);
  const period = args.from && args.to ? { from: args.from, to: args.to } : {};
  const rows = rowsOf(await readApprovals(route, period, subject));
  const listed = rows.slice(0, MAX_APPROVALS);
  const people = await displayNamesOfUsernames(usernames(listed));
  return defined({
    from: args.from, to: args.to, total: rows.length, approvals: listed.map((row) => approvalOf(row, people)),
    approvalsNotListed: positive(rows.length - listed.length),
  });
}

export const listMyTimesheetApprovals = (args: Period) =>
  approvals('/getMyApprovals', args, 'your timesheet approvals');

export const listTimesheetApprovalsToReview = (args: Period) =>
  approvals('/getIncomingApprovals', args, 'the timesheet approvals submitted to you');
