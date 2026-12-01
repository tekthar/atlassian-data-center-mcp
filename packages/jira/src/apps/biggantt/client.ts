import { ppmClient, SoftwarePlantApi } from '../softwareplant.js';

/*
 * BigGantt (Appfire, formerly SoftwarePlant) is BigPicture's Gantt module sold on its own. Its 8.70.11.6 build is
 * BigPicture's code: the same com.softwareplant resources, served at /rest/softwareplant-biggantt/1.0 (and the
 * alias /rest/biggantt/1.0), with the same 68-route public API under /public and the same JWT filter in front of
 * it. So BigGantt is called like BigPicture, with its own token from its own GET /system/auth (see SoftwarePlantApi).
 */
const APP_PATH = '/softwareplant-biggantt/1.0';

const bigGantt = new SoftwarePlantApi('BigGantt', APP_PATH);

/** BigGantt's copy of BigPicture's public API. */
export const BIGGANTT_PPM = ppmClient(bigGantt, APP_PATH);

/** Starts GET /system/auth, BigGantt's token for the signed-in user; it also tells whether BigGantt is installed. */
export const startBigGanttAuth = () => bigGantt.startAuth();

/** Forgets BigGantt's token, so the next call fetches a new one. */
export const forgetBigGanttToken = (): void => bigGantt.forgetToken();
