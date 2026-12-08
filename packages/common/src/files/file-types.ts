import { extname } from 'node:path';

/*
 * The kinds of file the server may copy in from elsewhere on the person's computer: documents, images, video, audio,
 * logs and zip. Config and secret files (.json, .env, .yaml, .xml, .pem, .key, scripts, and files without an
 * extension such as id_rsa) aren't on it. `<PRODUCT>_FILES_TYPES` changes it: `default,json` adds to the list,
 * `pdf,png` replaces it.
 */

export const DEFAULT_FILE_TYPES: readonly string[] = [
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'rtf', 'txt', 'md', 'csv',
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'tif', 'tiff', 'heic', 'svg',
  'mp4', 'mov', 'm4v', 'avi', 'mkv', 'webm', 'wmv', 'mp3', 'wav', 'm4a',
  'log', 'zip',
];

/** The allowed extensions, lower case without the dot, from a `<PRODUCT>_FILES_TYPES` value. */
export function parseFileTypes(value: string | undefined): Set<string> {
  const tokens = (value ?? '').split(',').map((token) => token.trim().toLowerCase().replace(/^\*?\./, '')).filter(Boolean);
  if (tokens.length === 0) return new Set(DEFAULT_FILE_TYPES);
  return new Set(tokens.flatMap((token) => (token === 'default' ? DEFAULT_FILE_TYPES : [token])));
}

/** The file's extension, lower case without the dot; empty for `.env`, `id_rsa` and other names without one. */
export function fileType(name: string): string {
  return extname(name).slice(1).toLowerCase();
}

export function isAllowedFileType(name: string, allowed: ReadonlySet<string>): boolean {
  const type = fileType(name);
  return type !== '' && allowed.has(type);
}

/** The allowed types grouped for a sentence, e.g. "documents, images, videos, audio, logs and zip" for the default list. */
export function describeFileTypes(allowed: ReadonlySet<string>): string {
  const isDefault = allowed.size === DEFAULT_FILE_TYPES.length && DEFAULT_FILE_TYPES.every((type) => allowed.has(type));
  if (isDefault) return 'documents, images, videos, audio, logs and zip files';
  const extra = [...allowed].filter((type) => !DEFAULT_FILE_TYPES.includes(type));
  const base = DEFAULT_FILE_TYPES.every((type) => allowed.has(type)) ? ['documents, images, videos, audio, logs and zip files'] : [];
  return [...base, ...(base.length ? extra : [...allowed]).map((type) => `.${type}`)].join(', ');
}
