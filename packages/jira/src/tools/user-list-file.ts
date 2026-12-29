import { writeFile } from 'node:fs/promises';
import { buildWorkbook, resolveDownloadDestination, type AttachmentGatewaySide, type WorkbookCell } from '@mcp-dc/common';
import type { DirectoryUser } from './user-scan.js';

const two = (value: number) => String(value).padStart(2, '0');

const today = (at = new Date()) => `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;

function signInCell(lastLogin: string | null | undefined): WorkbookCell {
  if (lastLogin === null) return 'Never';
  const at = new Date(lastLogin ?? '');
  return Number.isNaN(at.getTime()) ? lastLogin ?? 'Not read' : at;
}

/** The user list as an Excel file; last sign-ins are in this computer's time zone, which the heading names. */
export function userListWorkbook(users: DirectoryUser[], withLogin: boolean): Buffer {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return buildWorkbook({
    name: 'Jira users',
    header: ['Name', 'Username', 'Email', 'Active', ...(withLogin ? [`Last sign-in (${zone})`] : [])],
    widths: [32, 24, 36, 8, ...(withLogin ? [28] : [])],
    rows: users.map((user) => [
      user.displayName ?? '', user.name, user.emailAddress ?? '', user.active ? 'Yes' : 'No', ...(withLogin ? [signInCell(user.lastLogin)] : []),
    ]),
  });
}

/** Saves the list as "Jira users <date>.xlsx" in the files folder, never over an existing file; returns its path. */
export async function saveUserList(users: DirectoryUser[], withLogin: boolean, side: AttachmentGatewaySide): Promise<string> {
  const destination = await resolveDownloadDestination({ requestedName: `Jira users ${today()}.xlsx`, side });
  await writeFile(destination, userListWorkbook(users, withLogin), { flag: 'wx' });
  return destination;
}
