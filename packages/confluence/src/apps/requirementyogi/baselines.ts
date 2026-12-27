import { asArray, asRecord } from '../../tools/context.js';
import { contentShown } from '../content-access.js';
import { defined, isoTime, scalar, text } from '../shape.js';
import { requireSpace } from '../space-access.js';
import { callRy, orNotInstalled } from './client.js';
import { lower } from './shape.js';

/*
 * A baseline freezes a space's requirements under a number and a name, with the page it was frozen from. The app
 * lists a space's latest 100 to anyone who may view the space. The tools name a baseline's page only when
 * Confluence's search shows it to the caller, and leave out the record of who changed a baseline, which names people
 * by user key.
 */
type Json = Record<string, unknown>;

const idOf = (value: unknown) => {
  const id = scalar(value);
  return id === undefined || id === '' ? undefined : String(id);
};

function baselineOf(baseline: Json, page?: { id: string; title?: string }) {
  return defined({
    number: typeof baseline.baseline === 'number' ? baseline.baseline : undefined,
    name: text(baseline.name, 200),
    status: lower(baseline.status),
    requirements: typeof baseline.count === 'number' ? baseline.count : undefined,
    pages: typeof baseline.pageCount === 'number' ? baseline.pageCount : undefined,
    frozen: isoTime(baseline.freezeDate),
    comment: text(baseline.comment, 1000),
    query: text(baseline.searchQuery, 500),
    parentBaseline: typeof baseline.parentBaseline === 'number' ? baseline.parentBaseline : undefined,
    page: page && defined({ id: page.id, title: page.title }),
  });
}

export async function listBaselines({ spaceKey }: { spaceKey: string }) {
  await requireSpace(spaceKey);
  const listed = asArray(await callRy({
    method: 'GET', url: '/baseline/{spaceKey}', path: { spaceKey }, query: { expand: 'details' },
  }, orNotInstalled(`The baselines of space ${spaceKey} were not found.`))).map(asRecord);
  const pages = await contentShown(listed.map((baseline) => idOf(baseline.pageId)).filter((id) => id !== undefined));
  const baselines = listed.map((baseline) => baselineOf(baseline, pages.get(idOf(baseline.pageId) ?? '')));
  return { spaceKey, baselines };
}
