import { SpaceService } from '../confluence-client/services/SpaceService.js';
import { asRecord } from '../tools/context.js';

/*
 * Apps that keep things for a space often answer for any space key they are given, without checking the caller may
 * see that space, so the tools ask Confluence for the space first, as the caller.
 */

/** Refuses a space Confluence doesn't show the caller, as for one that isn't there. */
export async function requireSpace(spaceKey: string): Promise<void> {
  try {
    await SpaceService.space(spaceKey);
  } catch (error) {
    if (asRecord(error).status !== 404) throw error;
    throw new Error(`Space ${spaceKey} was not found (404), or you may not see it.`);
  }
}
