import http from 'node:http';
import crypto from 'node:crypto';

/*
 * The one-time page where a person approves an administrator session with their Jira password. It is served on
 * 127.0.0.1 only, at a random path, and answers only requests whose Host and Origin are that address, so another
 * site can't post to it. The password goes from the page to this process and straight to `onPassword`; it is never
 * logged, stored or returned to the agent. The account can't be changed on the page: it is always the token's own.
 */

export interface ApprovalDetails {
  jiraUrl: string;
  account: string;
  purpose: string;
  minutes: number;
}

export interface ApprovalResult {
  ok: boolean;
  /** Shown to the person; may ask them to try again when `retry` is true. */
  message: string;
  retry?: boolean;
}

export interface ApprovalPage {
  url: string;
  code: string;
  close: () => void;
}

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const MAX_BODY = 8192;

const escape = (text: string): string =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);

const shell = (body: string): string => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Approve Jira administrator access</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1rem;color:#172b4d}
.code{font:600 1.6rem ui-monospace,monospace;letter-spacing:.2em}dt{font-weight:600}dd{margin:0 0 .6rem}
input{font-size:1rem;padding:.45rem;width:100%;box-sizing:border-box}button{font-size:1rem;padding:.45rem 1.1rem;margin-top:.8rem}
.note{color:#5e6c84;font-size:13px}.error{color:#ae2a19}</style></head><body>${body}</body></html>`;

function askPage(details: ApprovalDetails, code: string, path: string, error = ''): string {
  return shell(`<h1>Approve Jira administrator access</h1>
<p>An agent asks for Jira's administrator access for up to ${details.minutes} minutes. Check that the code matches the one in the chat.</p>
<dl><dt>Code</dt><dd class="code">${code}</dd><dt>Jira</dt><dd>${escape(details.jiraUrl)}</dd><dt>Account</dt><dd>${escape(details.account)}</dd>
<dt>Purpose</dt><dd>${escape(details.purpose)}</dd></dl>
${error ? `<p class="error">${escape(error)}</p>` : ''}
<form method="post" action="${path}" autocomplete="off">
<label for="password">Your Jira password for ${escape(details.account)}</label>
<input id="password" name="password" type="password" required autofocus>
<button type="submit">Approve for ${details.minutes} minutes</button></form>
<p class="note">The password goes from this page to the MCP server on this computer, which uses it once to sign a Jira session in and pass Jira's "Administrator Access" check. It isn't shown to the agent, stored or logged. Close this page to refuse.</p>`);
}

function readBody(request: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk: Buffer) => {
      body += chunk.toString('utf8');
      if (body.length > MAX_BODY) { request.destroy(); reject(new Error('too large')); }
    });
    request.on('end', () => resolve(body));
    request.on('error', reject);
  });
}

// `Connection: close`: the page answers a handful of requests, so no socket outlives its reply once the link closes.
function send(response: http.ServerResponse, status: number, html: string): void {
  response.writeHead(status, {
    Connection: 'close',
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",
  });
  response.end(html);
}

/** Serves the approval page until `close` is called. `onPassword` runs once per submit, never in parallel. */
export function openApprovalPage(details: ApprovalDetails, onPassword: (password: string) => Promise<ApprovalResult>): Promise<ApprovalPage> {
  const code = Array.from(crypto.randomBytes(4), (byte) => CODE_LETTERS[byte % CODE_LETTERS.length]).join('');
  const path = `/approve/${crypto.randomBytes(18).toString('base64url')}`;
  let busy = false;
  let done = false;
  const server = http.createServer((request, response) => {
    void handle(request, response).catch(() => send(response, 500, shell('<p>Something went wrong. Close this page and ask the agent again.</p>')));
  });
  const handle = async (request: http.IncomingMessage, response: http.ServerResponse) => {
    const host = `127.0.0.1:${(server.address() as { port: number }).port}`;
    if (request.headers.host !== host || (request.method === 'POST' && request.headers.origin !== `http://${host}`)) {
      return send(response, 403, shell('<p>Refused: this request didn\'t come from the approval page.</p>'));
    }
    if (request.url !== path || done) return send(response, 404, shell('<p>This approval link has expired. Ask the agent for a new one.</p>'));
    if (request.method === 'GET') return send(response, 200, askPage(details, code, path));
    if (request.method !== 'POST' || busy) return send(response, 409, shell('<p>One approval at a time. Wait for the first to finish.</p>'));
    busy = true;
    try {
      let password = new URLSearchParams(await readBody(request)).get('password') ?? '';
      const result = await onPassword(password);
      password = '';
      if (!result.ok && result.retry) return send(response, 200, askPage(details, code, path, result.message));
      done = true;
      return send(response, 200, shell(`<h1>${result.ok ? 'Approved' : 'Not approved'}</h1><p>${escape(result.message)}</p><p>You can close this page.</p>`));
    } finally {
      busy = false;
    }
  };
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number };
      // Closing lets a reply in flight finish, so the person still sees the last page.
      const close = () => {
        done = true;
        server.close();
        setTimeout(() => server.closeAllConnections?.(), 2000).unref();
      };
      resolve({ url: `http://127.0.0.1:${port}${path}`, code, close });
    });
  });
}
