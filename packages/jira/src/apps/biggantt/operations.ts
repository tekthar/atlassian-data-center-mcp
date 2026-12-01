import { getBoxIssues, getIssuesScheduledBetween, SCHEDULE_FIELDS, type BoxIssuesPage, type ScheduledPage } from '../bigpicture/box-issues.js';
import { PpmReads } from '../bigpicture/operations.js';
import { TaskKeys } from '../bigpicture/task-key.js';
import { BIGGANTT_PPM } from './client.js';

/*
 * BigGantt serves BigPicture's public API from BigPicture's own code, so its reads are BigPicture's, made against
 * BigGantt's base path with BigGantt's token and its own id for this Jira. A box's issues come with their
 * schedule by default: SchedulingTaskFieldDefinitions' Start Date and End Date, beside Key and Summary.
 */
const taskKeys = new TaskKeys(BIGGANTT_PPM);

export const bigGantt = new PpmReads(BIGGANTT_PPM, taskKeys);

/** Forgets BigGantt's id for this Jira, so the next call reads it again. */
export const forgetBigGanttPlatformId = (): void => taskKeys.forget();

export const getBoxSchedule = (page: BoxIssuesPage, pageSize: number) => getBoxIssues(page, pageSize, BIGGANTT_PPM, SCHEDULE_FIELDS);

export const getScheduledBetween = (page: ScheduledPage, pageSize: number) => getIssuesScheduledBetween(BIGGANTT_PPM, page, pageSize);
