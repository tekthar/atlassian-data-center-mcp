import type http from 'node:http';
import { escapeHtml, openLocalPage, pageShell, type LocalPage, type LocalPageReply } from '../local-page.js';

/*
 * The page that asks the person about a file when the chat can't: Allow or Deny for a file the agent named, or a
 * "Choose file" button when it named none. The chosen file goes from the page straight to this server.
 */

export interface FileQuestion {
  productName: string;
  purpose: string;
  /** The files folder the file is copied into. */
  folder: string;
  /** The file the agent named; without it the page offers a file picker. */
  file?: { name: string; from: string; size: string };
  /** Extensions for the picker, lower case without the dot. */
  accept?: readonly string[];
}

export interface ConsentHandlers {
  /** Allow or Deny; returns what the page then says. */
  onAnswer: (allow: boolean) => Promise<string>;
  /** A file chosen with the picker; `done: false` keeps the page open to choose another. */
  onFile?: (name: string, request: http.IncomingMessage) => Promise<{ done: boolean; message: string }>;
}

const button = (path: string, answer: string, label: string) =>
  `<form method="post" action="${path}"><input type="hidden" name="answer" value="${answer}"><button type="submit">${label}</button></form>`;

function fileBody(question: FileQuestion, path: string): string {
  const file = question.file!;
  return `<h1>Send this file to ${escapeHtml(question.productName)}?</h1>
<p>An agent asks to send a file from your computer. It is copied into your files folder first; the original stays where it is.</p>
<dl><dt>File</dt><dd>${escapeHtml(file.name)}</dd><dt>From</dt><dd>${escapeHtml(file.from)}</dd><dt>Size</dt><dd>${escapeHtml(file.size)}</dd>
<dt>Purpose</dt><dd>${escapeHtml(question.purpose)}</dd><dt>Copied into</dt><dd>${escapeHtml(question.folder)}</dd></dl>
${button(path, 'allow', 'Allow')}${button(path, 'deny', 'Deny')}
<p class="note">Only this file is read, and only if you click Allow.</p>`;
}

function pickBody(question: FileQuestion, path: string, nonce: string): string {
  const accept = (question.accept ?? []).map((type) => `.${type}`).join(',');
  return `<h1>Choose a file to send to ${escapeHtml(question.productName)}</h1>
<dl><dt>Purpose</dt><dd>${escapeHtml(question.purpose)}</dd><dt>Copied into</dt><dd>${escapeHtml(question.folder)}</dd></dl>
<input id="file" type="file"${accept ? ` accept="${escapeHtml(accept)}"` : ''}>
<button id="send" type="button">Send</button>${button(path, 'deny', 'Cancel')}
<p id="status" class="note">Only the file you choose is read.</p>
<script nonce="${nonce}">
const input = document.getElementById('file'), status = document.getElementById('status');
document.getElementById('send').addEventListener('click', async () => {
  const file = input.files[0];
  if (!file) { status.textContent = 'Choose a file first.'; return; }
  status.textContent = 'Sending…';
  try {
    const response = await fetch(location.pathname, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name) }, body: file });
    const text = await response.text();
    if (!response.ok) { status.textContent = text; return; }
    document.body.replaceChildren(Object.assign(document.createElement('p'), { textContent: text }));
  } catch { status.textContent = 'Sending failed. Close this page and ask the agent again.'; }
});
</script>`;
}

const finished = (title: string, text: string): LocalPageReply =>
  ({ done: true, html: pageShell(title, `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(text)}</p><p>You can close this page.</p>`) });

/** Serves the question until it is answered or `close` is called. */
export function openConsentPage(question: FileQuestion, handlers: ConsentHandlers): Promise<LocalPage> {
  const title = question.file ? `Send a file to ${question.productName}?` : `Choose a file to send to ${question.productName}`;
  return openLocalPage({
    kind: 'files',
    title,
    script: !question.file,
    render: ({ path, nonce }) => (question.file ? fileBody(question, path) : pickBody(question, path, nonce)),
    onForm: async (form) => {
      const allow = form.get('answer') === 'allow' && !!question.file;
      return finished(allow ? 'Allowed' : 'Not sent', await handlers.onAnswer(allow));
    },
    onUpload: async (request) => {
      const name = decodeURIComponent(String(request.headers['x-file-name'] ?? ''));
      if (!handlers.onFile || !name) return { text: true, status: 400, html: 'No file came with the request.' };
      const result = await handlers.onFile(name, request);
      return { text: true, status: result.done ? 200 : 422, done: result.done, html: result.message };
    },
  });
}
