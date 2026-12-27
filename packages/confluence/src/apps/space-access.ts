import { SpaceService } from '../confluence-client/services/SpaceService.js';
import { asRecord } from '../tools/context.js';

/*
 * Apps that keep things for a space often answer for any space key they are given, without checking the caller may
 * see that space, so the tools ask Confluence for the space first, as the caller.
 */

/** Whether Confluence shows the caller this space; false for one it doesn't show them or that isn't there. */
export async function spaceShown(spaceKey: string): Promise<boolean> {
  try {
    await SpaceService.space(spaceKey);
    return true;
  } catch (error) {
    if (asRecord(error).status !== 404) throw error;
    return false;
  }
}

/** Refuses a space Confluence doesn't show the caller, as for one that isn't there. */
export async function requireSpace(spaceKey: string): Promise<void> {
  if (!(await spaceShown(spaceKey))) throw new Error(`Space ${spaceKey} was not found (404), or you may not see it.`);
}
