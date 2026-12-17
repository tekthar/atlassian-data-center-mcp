import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { findTestCases, findTestCycles, getTestCase, getTestCycle, listProjects } from './operations.js';
import { qmetryToolSchemas as schemas } from './schemas.js';

const SHOWN = 'Only projects you may browse in Jira. People are named by display name only.';

export function registerQmetryReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('qmetry_listProjects', {
    description: `List the projects QMetry Test Management is switched on for in the ${context.instanceType}, a page at a time: each project's id, key, name and whether QMetry's own permissions are switched on there. ${SHOWN} Call this first to find the project key the other QMetry tools take.`,
    inputSchema: z.object(schemas.listProjects),
  }, async (args) => respond(() => listProjects(args), 'Error listing QMetry projects'));

  tools.registerTool('qmetry_findTestCases', {
    description: `Find QMetry test cases in a project of the ${context.instanceType}, a page at a time, optionally by text: each test case's key, id, version, summary, status, priority, assignee, labels, components and folders. ${SHOWN} qmetry_getTestCase reads one with its steps.`,
    inputSchema: z.object(schemas.findTestCases),
  }, async (args) => respond(() => findTestCases(args), 'Error finding QMetry test cases'));

  tools.registerTool('qmetry_getTestCase', {
    description: `Read a QMetry test case in the ${context.instanceType}, by key or id, at its latest version or the one given: its summary, description and precondition as text, status, priority, people, labels, versions, sprint, folders and its steps with test data and expected results, including those of shared test cases it links, a page at a time. ${SHOWN} Steps a shared test case brings in from a project you may not browse are left out and counted.`,
    inputSchema: z.object(schemas.getTestCase),
  }, async (args) => respond(() => getTestCase(args), 'Error reading the QMetry test case'));

  tools.registerTool('qmetry_findTestCycles', {
    description: `Find QMetry test cycles in a project of the ${context.instanceType}, a page at a time, optionally by text: each cycle's key, id, summary, status, priority, assignee, folder, planned dates, number of test cases and how many have each result. ${SHOWN} qmetry_getTestCycle reads one with its test cases.`,
    inputSchema: z.object(schemas.findTestCycles),
  }, async (args) => respond(() => findTestCycles(args), 'Error finding QMetry test cycles'));

  tools.registerTool('qmetry_getTestCycle', {
    description: `Read a QMetry test cycle in the ${context.instanceType}, by key or id: its summary, description as text, status, people, dates, progress and defect count, and its test cases with their latest execution result, who ran them, environment, build and comment, a page at a time. ${SHOWN} Test cases the cycle links from projects you may not browse are left out and counted.`,
    inputSchema: z.object(schemas.getTestCycle),
  }, async (args) => respond(() => getTestCycle(args), 'Error reading the QMetry test cycle'));
}
