import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Agile User Story Map, Portfolio Roadmaps & Persona for Jira (`com.devsamurai.plugin.jira.story-mapping`), by
 * DevSamurai, keeps a project's story map in its own tables: goals, personas, milestones and notes. Its board reads
 * them from plugin servlets under /plugins/servlet/smb. Paths, parameters and beans were read from version 8.0.19-j12.
 * A servlet filter in front of them only asks that a Jira user is signed in, so a personal access token works. Only
 * the GET routes named here are called; the others create, change, rank and delete these, change issues, versions and
 * the app's settings, and answer the app's raw licence.
 */
const BASE_PATH = '/plugins/servlet/smb';
const SITE_ROOT = 'site';
const INSTALLED = 'Check that Agile User Story Map is installed and enabled, and that it is on for the project.';

/**
 * Reads a GET route, explaining a 404, which the app also answers for a project it is off for, and a refusal. With
 * `refusal`, both are answered with it, so that a goal asked for by id reads the same whether or not it is there.
 */
export const callStoryMap = <T = unknown>(url: string, query: AppRequest['query'], subject: string, refusal?: string) =>
  callApp<T>(BASE_PATH, { method: 'GET', url, query }, {
    notFound: refusal ?? `${subject} was not found (404). ${INSTALLED}`,
    forbidden: (status) => refusal
      ?? `Agile User Story Map refused this (${status}): it shows a story map only in a project you may browse.`,
  }, SITE_ROOT);

/** GET /app, the app's version; it reads none of its tables and changes nothing. */
export const probeStoryMap = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/app' }, SITE_ROOT), timeoutMs);
