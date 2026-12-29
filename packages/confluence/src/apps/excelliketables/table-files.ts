import { AttachmentsService } from '../../confluence-client/services/AttachmentsService.js';
import { ContentPropertyService } from '../../confluence-client/services/ContentPropertyService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { startAppRequest } from '../request.js';
import { defined, scalar } from '../shape.js';
import { fileNameOf } from './page-tables.js';

/*
 * A table's file and title are read through Confluence's own APIs as the caller: the file's details from the page's
 * attachments, its contents from Confluence's download of that version of it, and the title from the content property
 * `excel-like-tables-meta_<name>` the app's editor keeps on the page. Confluence answers each only for a page the
 * caller may see. Who last saved a file is named by display name only.
 */
const MEDIA_TYPE = 'application/json';
const TITLE_PROPERTY = 'excel-like-tables-meta_';
const MAX_TITLE = 255;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export interface TableFile {
  version: number;
  size?: number;
  savedAt?: string;
  savedBy?: string;
}

/** The table's file on the page, at its current version, or nothing when the page has none. */
export async function findTableFile(pageId: string, name: string): Promise<TableFile | undefined> {
  const fileName = fileNameOf(name);
  const found = asRecord(
    await AttachmentsService.getAttachments(pageId, 'version', fileName, undefined, undefined, MEDIA_TYPE),
  );
  const file = asArray(found.results).map(asRecord).find((entry) => entry.title === fileName);
  const version = asRecord(file?.version);
  if (typeof version.number !== 'number') return undefined;
  const size = scalar(asRecord(file?.extensions).fileSize);
  return {
    version: version.number,
    ...defined({
      size: typeof size === 'number' ? size : undefined,
      savedAt: scalar(version.when)?.toString(),
      savedBy: scalar(asRecord(version.by).displayName)?.toString(),
    }),
  };
}

/** The title the app's editor gave the table, when it gave one. */
export async function findTableTitle(pageId: string, name: string): Promise<string | undefined> {
  let property: Record<string, unknown>;
  try {
    property = asRecord(await ContentPropertyService.findByKey(pageId, `${TITLE_PROPERTY}${name}`));
  } catch (error) {
    if (asRecord(error).status === 404) return undefined;
    throw error;
  }
  const title = asRecord(property.value).tableDisplayName;
  return typeof title === 'string' && title.trim() ? title.trim().slice(0, MAX_TITLE) : undefined;
}

const tooLarge = (size: number) => new Error(`The table's file is ${(size / 1024 / 1024).toFixed(1)} MB, more than `
  + `the ${MAX_FILE_BYTES / 1024 / 1024} MB these tools read; download it with confluence_downloadAttachment instead.`);

/** The table's workbook as the app saved it, at this version of its file, downloaded from Confluence as the caller. */
export async function readWorkbook(pageId: string, name: string, file: TableFile): Promise<Record<string, unknown>> {
  if (file.size !== undefined && file.size > MAX_FILE_BYTES) throw tooLarge(file.size);
  const body = await startAppRequest<unknown>('/download/attachments', {
    method: 'GET',
    url: '/{pageId}/{fileName}',
    path: { pageId, fileName: fileNameOf(name) },
    query: { version: file.version },
  });
  let workbook: unknown = body;
  try {
    if (typeof body === 'string') workbook = JSON.parse(body);
  } catch {
    workbook = undefined;
  }
  if (!workbook || typeof workbook !== 'object' || Array.isArray(workbook)) {
    throw new Error('The table\'s file is not a workbook these tools can read.');
  }
  return workbook as Record<string, unknown>;
}
