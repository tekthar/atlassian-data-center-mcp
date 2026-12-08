import http from 'node:http';
import crypto from 'node:crypto';

/*
 * A one-time page this server shows the person, such as an admin approval or a file request. It is served on
 * 127.0.0.1 only, at a random path, and answers only requests whose Host and Origin are that address, so another site
 * can't post to it. One answer at a time; once the page is done or closed, the link expires.
 */

export interface LocalPage {
  url: string;
  /** Four letters the person matches against the ones the agent shows. */
  code: string;
  close: () => void;
}

export interface LocalPageReply {
  html: string;
  status?: number;
  /** Ends the page: later requests get "expired". */
  done?: boolean;
  /** Sent as plain text, for answers to the page's own script. */
  text?: boolean;
}

export interface LocalPageOptions {
  /** `approve` or `files`: the first part of the page's path. */
  kind: 'approve' | 'files';
  title: string;
  /** The page's body for a GET. `nonce` is set when `script` is true. */
  render: (page: { path: string; code: string; nonce: string }) => string;
  /** A form post (url-encoded, small). */
  onForm?: (form: URLSearchParams) => Promise<LocalPageReply>;
  /** A raw post from the page's own script, such as a chosen file; the handler reads the body itself. */
  onUpload?: (request: http.IncomingMessage) => Promise<LocalPageReply>;
  /** Lets the page run one inline script, with a nonce, that may post back to the page. */
  script?: boolean;
}

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const MAX_FORM = 8192;

export const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);

export const pageShell = (title: string, body: string): string => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1rem;color:#172b4d}
.code{font:600 1.6rem ui-monospace,monospace;letter-spacing:.2em}dt{font-weight:600}dd{margin:0 0 .6rem;overflow-wrap:anywhere}
input{font-size:1rem;padding:.45rem;width:100%;box-sizing:border-box}button{font-size:1rem;padding:.45rem 1.1rem;margin:.8rem .5rem 0 0}
.note{color:#5e6c84;font-size:13px}.error{color:#ae2a19}form{display:inline}</style></head><body>${body}</body></html>`;

export function readFormBody(request: http.IncomingMessage, max = MAX_FORM): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk: Buffer) => {
      body += chunk.toString('utf8');
      if (body.length > max) { request.destroy(); reject(new Error('too large')); }
    });
    request.on('end', () => resolve(body));
    request.on('error', reject);
  });
}

function securityPolicy(nonce: string | undefined): string {
  const script = nonce ? `script-src 'nonce-${nonce}'; connect-src 'self'; ` : '';
  return `default-src 'none'; ${script}style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'`;
}

// `Connection: close`: the page answers a handful of requests, so no socket outlives its reply once the link closes.
function send(response: http.ServerResponse, reply: LocalPageReply, nonce?: string): void {
  response.writeHead(reply.status ?? 200, {
    Connection: 'close',
    'Content-Type': reply.text ? 'text/plain; charset=utf-8' : 'text/html; charset=utf-8',
    'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin',
    'Content-Security-Policy': securityPolicy(nonce),
  });
  response.end(reply.html);
}

const message = (title: string, text: string, status: number): LocalPageReply => ({ status, html: pageShell(title, `<p>${text}</p>`) });

/** Serves the page until `close` is called or a reply ends it. Posts run one at a time. */
export function openLocalPage(options: LocalPageOptions): Promise<LocalPage> {
  const code = Array.from(crypto.randomBytes(4), (byte) => CODE_LETTERS[byte % CODE_LETTERS.length]).join('');
  const path = `/${options.kind}/${crypto.randomBytes(18).toString('base64url')}`;
  const state = { busy: false, done: false };
  const server = http.createServer((request, response) => {
    void handle(request, response).catch(() => send(response, message(options.title, 'Something went wrong. Close this page and ask the agent again.', 500)));
  });
  const handle = async (request: http.IncomingMessage, response: http.ServerResponse) => {
    const host = `127.0.0.1:${(server.address() as { port: number }).port}`;
    if (request.headers.host !== host || (request.method === 'POST' && request.headers.origin !== `http://${host}`)) {
      return send(response, message(options.title, 'Refused: this request didn\'t come from this page.', 403));
    }
    if (request.url !== path || state.done) return send(response, message(options.title, 'This link has expired. Ask the agent for a new one.', 404));
    if (request.method === 'GET') {
      const nonce = options.script ? crypto.randomBytes(16).toString('base64') : undefined;
      return send(response, { html: pageShell(options.title, options.render({ path, code, nonce: nonce ?? '' })) }, nonce);
    }
    if (request.method !== 'POST' || state.busy) return send(response, message(options.title, 'One answer at a time. Wait for the first to finish.', 409));
    state.busy = true;
    try {
      const reply = await answerPost(request, options);
      if (reply.done) state.done = true;
      return send(response, reply);
    } finally {
      state.busy = false;
    }
  };
  return listen(server, path, code, state);
}

async function answerPost(request: http.IncomingMessage, options: LocalPageOptions): Promise<LocalPageReply> {
  const isForm = (request.headers['content-type'] ?? '').startsWith('application/x-www-form-urlencoded');
  if (isForm && options.onForm) return options.onForm(new URLSearchParams(await readFormBody(request)));
  if (!isForm && options.onUpload) return options.onUpload(request);
  return message(options.title, 'This page doesn\'t take that.', 400);
}

function listen(server: http.Server, path: string, code: string, state: { done: boolean }): Promise<LocalPage> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number };
      // Closing lets a reply in flight finish, so the person still sees the last page.
      const close = () => {
        state.done = true;
        server.close();
        setTimeout(() => server.closeAllConnections?.(), 2000).unref();
      };
      resolve({ url: `http://127.0.0.1:${port}${path}`, code, close });
    });
  });
}
