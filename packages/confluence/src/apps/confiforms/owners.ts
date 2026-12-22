import { UserService } from '../../confluence-client/services/UserService.js';
import { asRecord } from '../../tools/context.js';
import { scalar } from '../shape.js';
import { ownEntriesOnly, type Page } from './page.js';
import { idsOf } from './values.js';

/*
 * A form whose `showOnlyOwnRecords` is on shows people only the entries whose `ownedBy` names them, and the app keeps
 * the rest from them. The tools don't rely on the app alone for this: they keep only the entries whose `ownedBy` names
 * the caller, by the username or user key Confluence gives for them, and count the others without naming them. They
 * can't tell a form's admins from others, so this holds for form admins too. The app doesn't take `createdBy` as an
 * owner, and neither do the tools. The caller is asked for only when the form has the setting on.
 */
export type Owner = Set<string>;

/** The caller's username and user key, when the form shows people only their own entries. */
export async function ownerOf(page: Page, formName: string): Promise<Owner | undefined> {
  if (!ownEntriesOnly(page, formName)) return undefined;
  const user = asRecord(await UserService.getCurrent());
  return new Set([user.username, user.userKey].map((id) => String(scalar(id) ?? '').trim()).filter(Boolean));
}

/** Whether the entry's owners include the caller. */
export const isOwn = (entry: Record<string, unknown>, owner: Owner): boolean =>
  idsOf(entry.ownedBy).some((id) => owner.has(id));
