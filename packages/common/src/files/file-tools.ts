import type { ServerContext } from '@modelcontextprotocol/server';
import { basename } from 'node:path';
import { z } from 'zod';
import type { PolicyRegistrar } from '../policy-registrar.js';
import { formatToolResponse } from '../tool-response.js';
import type { AskInChat, FileRequestResult, FileRequests, Permission } from './file-requests.js';

/*
 * `<prefix>_requestFile` and `<prefix>_listFiles`: the two tools that let an agent work with the person's files
 * folder. Uploading and downloading stay with each server's attachment tools.
 */

export interface FileToolsOptions {
  /** `jira` or `confluence`. */
  prefix: string;
  productName: string;
  requests: FileRequests;
  /** Whether the client said it can show questions in the chat (MCP elicitation). */
  canAskInChat: () => boolean;
  /** The tool that sends a file from the folder, such as jira_uploadAttachment. */
  uploadTool: string;
}

// The person may take a while to read the question; past this, the browser page asks instead.
const CHAT_QUESTION_TIMEOUT_MS = 5 * 60_000;

// Plain choices, readable as they are: clients that show only the values still read well. Deny is the client's own
// Decline button.
const CHOICES = new Map<string, Permission>([
  ['Allow this file', 'once'],
  ['Allow until the app restarts', 'restart'],
  ['Always allow', 'always'],
]);

/** Asks in the chat through MCP elicitation; `unavailable` when the client can't or the request fails. */
export function chatAsker(ctx: ServerContext, canAsk: () => boolean): AskInChat {
  return async (message) => {
    if (!canAsk()) return 'unavailable';
    try {
      const result = await ctx.mcpReq.elicitInput({
        mode: 'form',
        message,
        requestedSchema: {
          type: 'object',
          properties: { answer: { type: 'string', title: 'Send this file?', enum: [...CHOICES.keys()], default: 'Allow this file' } },
          required: ['answer'],
        },
      }, { timeout: CHAT_QUESTION_TIMEOUT_MS });
      if (result.action !== 'accept') return 'deny';
      const answer = result.content?.answer;
      return (typeof answer === 'string' && CHOICES.get(answer)) || 'once';
    } catch {
      return 'unavailable';
    }
  };
}

function withNextStep(result: FileRequestResult, options: FileToolsOptions): Record<string, unknown> {
  switch (result.status) {
    case 'ready':
      return {
        ...result,
        next: `Send it with ${options.uploadTool}, sourcePath "${result.name}".${result.copied ? ' The copy is removed once it is sent.' : ''}`
          + `${result.note ? ` Tell the person, in your own words: ${result.note}` : ''}`,
      };
    case 'waiting':
      return {
        ...result,
        next: `The person is asked on a page${result.openedInBrowser ? ' that opened in their browser' : `; give them this link: ${result.url}`}. `
          + `Tell them to answer there, then call ${options.prefix}_requestFile again with the same arguments to get the answer.`,
      };
    case 'refused':
      return { success: false, ...result, next: 'Tell the person why, and give them the steps in howToTurnOn as they are. Do not try another way to read the file.' };
    default:
      return { ...result };
  }
}

export function registerFileTools(tools: PolicyRegistrar, options: FileToolsOptions): void {
  const { prefix, productName, requests } = options;
  const off = requests.offGuidance();
  const registrar = tools.optIn(requests.enabled, off.settings, off.why);
  const folderName = basename(requests.folder);
  registrar.registerTool(`${prefix}_requestFile`, {
    description: `Get a file from the person's computer ready to send to ${productName}. Give the full path of a file they named, or no path to let them pick one. `
      + `The server checks the file's type and size, asks the person itself (in this chat, or on a page in their browser), and copies the file into their "${folderName}" folder; `
      + `the file's content is never returned. Then send it with ${options.uploadTool}, using the name this returns. A file already in that folder needs no request.`,
    inputSchema: z.object({
      path: z.string().optional().describe('Full path of the file, as the person gave it. Leave it out to let them choose a file on a page.'),
      purpose: z.string().min(1).describe('What the file is for, shown to the person, e.g. "attach to ACS-123".'),
    }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  }, async ({ path, purpose }, ctx) => formatToolResponse(withNextStep(await requests.request({ path, purpose }, chatAsker(ctx, options.canAskInChat)), options)));
  registrar.registerTool(`${prefix}_listFiles`, {
    description: `List the files in the person's "${folderName}" folder (${requests.folder}), newest first: files they put there, copies made by ${prefix}_requestFile, and saved downloads. Any of them can be sent with ${options.uploadTool}.`,
    inputSchema: z.object({}),
  }, async () => formatToolResponse(await requests.list()));
}
