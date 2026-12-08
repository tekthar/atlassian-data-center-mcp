import { open, rm } from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';

/*
 * Writing a file into the files folder (or a download into it) without ever overwriting one: the destination is
 * opened exclusively, the bytes are counted as they arrive, and a file that grows past the limit is removed again.
 */

export class TooLargeError extends Error {}

/** Writes `source` to a new file at `destination`; returns the bytes written. Throws TooLargeError past `cap`. */
export async function writeCapped(source: AsyncIterable<Uint8Array>, destination: string, cap: number | undefined, describe: () => string): Promise<number> {
  const out = await open(destination, 'wx');
  let total = 0;
  try {
    for await (const chunk of source) {
      total += chunk.byteLength;
      if (cap !== undefined && total > cap) throw new TooLargeError(describe());
      await out.write(chunk);
    }
  } catch (error) {
    await out.close();
    await rm(destination, { force: true });
    throw error;
  }
  await out.close();
  return total;
}

export interface CheckedFile {
  /** Real path, after resolving the folders on the way. */
  path: string;
  size: number;
  /** Exact ids: on Windows they don't fit in a number. */
  dev: bigint;
  ino: bigint;
}

async function openSame(file: CheckedFile): Promise<FileHandle> {
  const handle = await open(file.path, 'r');
  const info = await handle.stat({ bigint: true });
  // The file the person was asked about, not one swapped in since (a link opens a different file).
  if (!info.isFile() || info.dev !== file.dev || info.ino !== file.ino) {
    await handle.close();
    throw new Error(`${file.path} changed after it was checked. Ask again.`);
  }
  return handle;
}

/** Copies a checked file to a new file at `destination`. */
export async function copyCheckedFile(file: CheckedFile, destination: string, cap: number): Promise<number> {
  const handle = await openSame(file);
  try {
    return await writeCapped(handle.createReadStream({ autoClose: false }), destination, cap, () => `${file.path} grew past ${cap} bytes while it was copied.`);
  } finally {
    await handle.close();
  }
}
