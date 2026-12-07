import { spawn } from 'node:child_process';

/*
 * Opens one of this server's one-time pages (an admin approval, a file request) in the person's default browser, the
 * way command-line sign-ins do, so they see it as soon as a tool asks. Only those 127.0.0.1 addresses are ever opened,
 * and no shell parses them: Windows hands the URL to the protocol handler, macOS to `open`, other systems to `xdg-open`.
 */

const LOCAL_PAGE_URL = /^http:\/\/127\.0\.0\.1:\d{1,5}\/(approve|files)\/[A-Za-z0-9_-]+$/;

type Launch = (command: string, args: string[], options: { detached: boolean; stdio: 'ignore'; windowsHide: boolean }) => {
  on(event: 'error', listener: () => void): unknown;
  unref(): void;
};

export function browserCommand(url: string, platform: NodeJS.Platform): [string, string[]] {
  if (platform === 'win32') return ['rundll32', ['url.dll,FileProtocolHandler', url]];
  return [platform === 'darwin' ? 'open' : 'xdg-open', [url]];
}

/** Returns whether the browser could be started; never throws. */
export function openInBrowser(url: string, platform: NodeJS.Platform = process.platform, launch: Launch = spawn): boolean {
  if (!LOCAL_PAGE_URL.test(url)) return false;
  const [command, args] = browserCommand(url, platform);
  try {
    const child = launch(command, args, { detached: true, stdio: 'ignore', windowsHide: true });
    child.on('error', () => undefined);
    child.unref();
    return true;
  } catch {
    return false;
  }
}
