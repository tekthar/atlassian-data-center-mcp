import { asArray, asRecord } from '../../tools/context.js';
import { requireAppAccess } from './access.js';
import { readReportsTimesheets } from './client.js';
import { dateOf, reportOf, teamOf, timesheetOf } from './shape.js';

export type ReportScope = 'saved' | 'shared' | 'all';
export type TeamScope = 'own' | 'shared' | 'all';
export type ApprovalState = 'pending' | 'past';

const readList = async (url: string, subject: string) => asArray(await readReportsTimesheets(url, subject));

/** GET /user/reports and /user/reports/shared, the caller's saved reports and those shared with them. */
export async function listReports(scope: ReportScope = 'all') {
  await requireAppAccess();
  const saved = scope === 'shared' ? undefined : await readList('/user/reports', 'Your saved reports');
  const shared = scope === 'saved' ? undefined : await readList('/user/reports/shared', 'The reports shared with you');
  return {
    ...(saved ? { saved: saved.map(reportOf) } : {}),
    ...(shared ? { sharedWithYou: shared.map(reportOf) } : {}),
  };
}

/** GET /user/teams and /user/teams/shared, the teams the caller made and those shared with them. */
export async function listTeams(scope: TeamScope = 'all') {
  await requireAppAccess();
  const own = scope === 'shared' ? undefined : await readList('/user/teams', 'Your teams');
  const shared = scope === 'own' ? undefined : await readList('/user/teams/shared', 'The teams shared with you');
  return {
    ...(own ? { own: own.map(teamOf) } : {}),
    ...(shared ? { sharedWithYou: shared.map(teamOf) } : {}),
  };
}

/** GET /timesheet/pastApprovals, the timesheets the caller's reportees submitted that are no longer pending. */
async function pastApprovals() {
  const past = asRecord(await readReportsTimesheets('/timesheet/pastApprovals', 'Your past approvals'));
  return { endingAfter: dateOf(past.cutOffEndDate), timesheets: asArray(past.results).map(timesheetOf) };
}

/** GET /timesheet/approvalQueue and /backUpApprovalQueue, as the caller's reportees' approver and as a backup. */
async function pendingApprovals() {
  const direct = await readList('/timesheet/approvalQueue', 'Your approval queue');
  const backup = await readList('/timesheet/backUpApprovalQueue', 'Your backup approval queue');
  return {
    timesheets: [
      ...direct.map(timesheetOf),
      ...backup.map((timesheet) => ({ ...timesheetOf(timesheet), asBackupApprover: true })),
    ],
  };
}

/** The timesheets waiting for the caller's approval, or those already decided. */
export async function listTimesheetApprovals(state: ApprovalState = 'pending') {
  await requireAppAccess();
  return state === 'past' ? pastApprovals() : pendingApprovals();
}
