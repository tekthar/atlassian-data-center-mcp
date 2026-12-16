import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { findSessions, getSession } from './operations.js';
import { captureToolSchemas as schemas } from './schemas.js';

const SHOWN = 'Only sessions in projects you may browse. People are named by username and display name only.';

export function registerCaptureReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('capture_findSessions', {
    description: `Find Capture for Jira's exploratory test sessions in the ${context.instanceType}, a page at a time, by project, assignee, status or name: each session's id, name, status, project, assignee, whether it is shared and its link. ${SHOWN} capture_getSession reads a session's notes, participants and raised issues.`,
    inputSchema: z.object(schemas.findSessions),
  }, async (args) => respond(() => findSessions(args), 'Error finding Capture test sessions'));

  tools.registerTool('capture_getSession', {
    description: `Read a Capture for Jira test session in the ${context.instanceType}, by id: its status, project, assignee, additional information, time spent, the issues it tests and the issues raised in it (only those Jira lets you browse), its participants with when they joined and left, and its notes as text, with their author, time, resolution and tags, a page at a time. ${SHOWN}`,
    inputSchema: z.object(schemas.getSession),
  }, async (args) => respond(() => getSession(args), 'Error reading the Capture test session'));
}
