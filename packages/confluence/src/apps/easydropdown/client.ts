import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Easy Dropdown Menu (`eps.focuspro.EasyDropdownMenu`), by EPS Software Engineering, adds dropdown and status menus
 * to pages. Each chooses from an option set, kept for everyone or for one space, in the app's own tables, at
 * /rest/edm/1.0. EPS doesn't publish this API, so paths, parameters and beans were read from version 8.1.1. Its routes
 * act as the signed-in Confluence user, so a personal access token works, but they check only that the caller is
 * signed in, not that they may see the space a set is kept for.
 */
const BASE_PATH = '/rest/edm/1.0';
const PLUGIN_KEY = 'eps.focuspro.EasyDropdownMenu';

const INSTALLED = 'Check that Easy Dropdown Menu is installed and enabled here.';

const refused = (status: number) =>
  `Easy Dropdown Menu refused this (${status}): it answers signed-in users, and anonymous ones only when allowed.`;

/** Calls Easy Dropdown Menu, explaining a 404 as `notFound` and a refusal. */
export const callEdm = <T = unknown>(request: AppRequest, notFound: string): Promise<T> =>
  callApp<T>(BASE_PATH, request, { notFound: `${notFound} ${INSTALLED}`, forbidden: refused });

/**
 * GET the app's icon, a download resource it declares, which Confluence serves to anyone and answers 404 for when the
 * app isn't installed. The app's own licence check answers 403 when its licence has lapsed, though its option sets are
 * still read. It changes nothing.
 */
export const probeEasyDropdown = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(`/download/resources/${PLUGIN_KEY}`, { method: 'GET', url: '/images/pluginIcon.png' }),
    timeoutMs);
