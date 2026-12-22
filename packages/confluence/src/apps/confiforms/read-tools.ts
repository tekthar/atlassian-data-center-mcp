import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import { getEntry, getFormFields, listPageForms, searchEntries } from './operations.js';
import { confiFormsToolSchemas as schemas } from './schemas.js';
import { findPages } from './search.js';

export function registerConfiFormsReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('confiforms_findPages', {
    description: `Find the pages and blog posts in the ${context.instanceType} that define a ConfiForms form, newest change first, optionally in one space or by title. Only pages you may see are found. List a page's forms with confiforms_listPageForms.`,
    inputSchema: z.object(schemas.findPages),
  }, async (search) =>
    respond(() => findPages(search, context.getPageSize()), 'Error finding pages with ConfiForms forms'));

  tools.registerTool('confiforms_listPageForms', {
    description: `List the ConfiForms forms a page or blog post in the ${context.instanceType} defines, with the settings that decide who reads which entries: whether people see only their own, whether those who aren't form admins may read entries at all (exportAllowed), and whether the form is locked. Needs permission to see the page.`,
    inputSchema: z.object(schemas.listPageForms),
  }, async ({ pageId }) =>
    respond(() => listPageForms(pageId), 'Error listing the page\'s ConfiForms forms'));

  tools.registerTool('confiforms_getFormFields', {
    description: `Read a ConfiForms form's fields in the ${context.instanceType}: each one's name, label, type, whether it is required, and its options, as the form shows them to you, and which fields the entry tools leave out and why, such as passwords, files and email addresses. Needs permission to see the page.`,
    inputSchema: z.object(schemas.getFormFields),
  }, async (args) =>
    respond(() => getFormFields(args), 'Error reading the ConfiForms form\'s fields'));

  tools.registerTool('confiforms_searchEntries', {
    description: `Search a ConfiForms form's entries in the ${context.instanceType}, as the form shows them to you, optionally filtered by field:value terms and sorted, a page at a time: each entry's id, record number, when it was created, its creator and owners by display name, and its field values. Form admins see every entry, and others only when the form allows it. When the form shows people only their own entries, you get only yours, even as a form admin, and the others are counted as entriesHidden. Filter and sort only by the fields confiforms_getFormFields doesn't leave out. Needs permission to see the page.`,
    inputSchema: z.object(schemas.searchEntries),
  }, async (search) =>
    respond(() => searchEntries(search, context.getPageSize()), 'Error searching the ConfiForms form\'s entries'));

  tools.registerTool('confiforms_getEntry', {
    description: `Read one entry of a ConfiForms form in the ${context.instanceType} by the id confiforms_searchEntries gives, as the form shows it to you: when it was created, its creator and owners by display name, and its field values. When the form shows people only their own entries, only yours can be read, even as a form admin. Needs permission to see the page.`,
    inputSchema: z.object(schemas.getEntry),
  }, async (args) =>
    respond(() => getEntry(args), 'Error reading the ConfiForms entry'));
}
