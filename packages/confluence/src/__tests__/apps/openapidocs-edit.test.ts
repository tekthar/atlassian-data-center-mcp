import { createRecordingRegistrar } from '@mcp-dc/common';
import { OPEN_API_DOCS_CATALOG } from '../../apps/openapidocs/catalog.js';
import { registerOpenApiDocsReadTools } from '../../apps/openapidocs/read-tools.js';
import { registerOpenApiDocsWriteTools } from '../../apps/openapidocs/write-tools.js';
import { CONTENT, failure, macro, mockedRequest, SPEC_URL, type RequestOptions } from './openapidocs-fixtures.js';

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

/*
 * Page 500 holds, among text: a description in a macro's body, one fetched from a URL with credentials, a code block,
 * one inside an expand macro whose macro keeps a password, and a macro with no body yet. The caller may not see 600.
 */
const UPDATE = '/rest/api/content/{contentId}';
const small = (title: string) => JSON.stringify({ openapi: '3.0.3', info: { title, version: '1' }, paths: {} });
const ORDERS = JSON.stringify({
  openapi: '3.0.3', info: { title: 'Orders', version: '2.4.0', description: 'Ends with ]]> and more' },
  paths: { '/orders': { get: { summary: 'List orders' }, post: { summary: 'Place an order' } } },
});
const ORDERS_YAML = 'openapi: 3.0.3\ninfo:\n  title: Orders\n  version: 2.4.0\npaths:\n  /orders:\n    get: {}\n';

const FIRST = macro('open-api', { docExpansion: 'list' }, small('First'));
const NESTED = macro('open-api', { password: 'ENC1:pw-cipher' }, small('Nested'));
const EMPTY = macro('open-api', { filter: 'pets' });
const STORAGE = [
  '<p>Our APIs &amp; more</p>', FIRST, '<p>Between</p>',
  macro('open-api', { url: SPEC_URL, gitHubToken: 'ENC1:secret-cipher', userName: 'alice' }),
  macro('code', { language: 'json' }, '{"openapi": "3.0.0"}'),
  macro('expand', { title: 'More' }, undefined, NESTED), EMPTY, '<p>End</p>',
].join('');

type Saved = { body: { storage: { value: string } }; version: { number: number; message?: string } }
  & Record<string, unknown>;

interface Sent extends RequestOptions {
  body?: Saved;
}

let page: Record<string, unknown>;

/** Answers as Confluence would, keeping what a PUT saves, unless `refusePut` gives the PUT's refusal. */
function routeRequests(refusePut?: () => Error) {
  page = {
    id: '500', type: 'page', title: 'APIs', status: 'current', space: { key: 'DEV' }, version: { number: 7 },
    body: { storage: { value: STORAGE, representation: 'storage' } },
  };
  mockedRequest.mockImplementation(async (_config: unknown, options: Sent) => {
    if (options.url === CONTENT) {
      if (options.path?.id !== '500') throw failure(404, 'Not Found');
      return page;
    }
    if (options.url === UPDATE && options.method === 'PUT' && options.body) {
      if (refusePut) throw refusePut();
      page = { ...page, body: options.body.body, version: options.body.version };
      return { id: '500', type: 'page', version: options.body.version };
    }
    throw new Error(`Unexpected request to ${options.url}`);
  });
}

const puts = () => mockedRequest.mock.calls.map((call) => call[1] as Sent)
  .filter((options) => options.method === 'PUT');

function setup() {
  const recorder = createRecordingRegistrar();
  const context = { instanceType: 'Confluence Data Center edition instance', getPageSize: () => 10 };
  registerOpenApiDocsReadTools(recorder.registrar, context);
  registerOpenApiDocsWriteTools(recorder.registrar, context);
  return recorder;
}

const update = (args: Record<string, unknown>) =>
  setup().callJson('openapidocs_updateSpec', { pageId: '500', spec: 1, description: ORDERS, ...args });

describe('Open API Documentation: replacing a description', () => {
  beforeEach(() => jest.resetAllMocks());

  it('is one writing tool in an editing toolset that is off by default', () => {
    expect(OPEN_API_DOCS_CATALOG.tools.openapidocs_updateSpec)
      .toEqual({ toolset: 'openapidocs_edit', access: 'write' });
    expect(OPEN_API_DOCS_CATALOG.toolsets.openapidocs_edit.default).toBe(false);
  });

  it('replaces only the macro\'s body, saving the next version with the page\'s title, space and status', async () => {
    routeRequests();

    const result = await update({ pageVersion: 7, versionMessage: 'API 2.4.0' });

    const [put] = puts();
    expect(put.path).toEqual({ contentId: '500' });
    expect(put.body?.body.storage.value)
      .toBe(STORAGE.replace(FIRST, macro('open-api', { docExpansion: 'list' }, ORDERS)));
    expect(put.body).toMatchObject({
      id: '500', type: 'page', title: 'APIs', space: { key: 'DEV' }, status: 'current',
      body: { storage: { representation: 'storage' } }, version: { number: 8, message: 'API 2.4.0' },
    });
    expect(result.data).toEqual({
      pageId: '500', title: 'APIs', type: 'page', space: 'DEV', pageVersion: 8, spec: 1,
      specSummary: {
        specVersion: 'OpenAPI 3.0.3', title: 'Orders', version: '2.4.0', description: 'Ends with ]]> and more',
        operations: 2,
      },
    });
  });

  it('writes `]]>` as two CDATA sections, which read back as the description it was given', async () => {
    routeRequests();

    await update({});
    const read = await setup().callJson('openapidocs_getSpec', { pageId: '500', spec: 1 });

    expect(puts()[0].body?.body.storage.value).toContain('Ends with ]]]]><![CDATA[> and more');
    expect(read.data).toMatchObject({ description: 'Ends with ]]> and more', total: 2 });
  });

  it('replaces a description inside another macro, and adds a body to a macro without one', async () => {
    routeRequests();
    const recorder = setup();

    await recorder.callJson('openapidocs_updateSpec', { pageId: '500', spec: 3, description: ORDERS_YAML });
    const nested = puts()[0].body?.body.storage.value;
    routeRequests();
    await recorder.callJson('openapidocs_updateSpec', { pageId: '500', spec: 4, description: ORDERS });
    const added = puts()[1].body?.body.storage.value;

    expect(nested).toBe(STORAGE.replace(NESTED, macro('open-api', { password: 'ENC1:pw-cipher' }, ORDERS_YAML)));
    expect(added).toBe(STORAGE.replace(EMPTY, macro('open-api', { filter: 'pets' }, ORDERS)));
  });

  it.each([
    ['JSON that can\'t be read', { description: '{"openapi": ' }, 'Its JSON can\'t be read'],
    ['YAML that can\'t be read', { description: 'openapi: [3.0.3' }, 'Its YAML can\'t be read'],
    ['a document that isn\'t an OpenAPI description', { description: '{"title": "x"}' }, 'isn\'t an OpenAPI'],
    ['control characters', { description: '{"openapi": "3.0.3", "info": {"title": "a\u0001"}}' }, 'characters a'],
    ['a macro that shows a URL', { spec: 2 }, 'fetched by the reader\'s browser from a URL'],
    ['a place the page lacks', { spec: 9 }, 'Page 500 has no OpenAPI description 9. It has 4.'],
    ['a page the caller may not see', { pageId: '600' }, 'Page 600 was not found (404), or you may not see it.'],
    ['a page that moved on', { pageVersion: 6 }, 'Page 500 is at version 7, not 6'],
  ])('refuses %s without saving anything', async (_case, args, message) => {
    routeRequests();

    const result = await update(args);

    expect(result.error).toContain(message);
    expect(puts()).toEqual([]);
  });

  it.each([
    [409, 'Conflict', 'Page 500 changed since it was read (409). Read it again'],
    [403, 'Forbidden', 'You may not edit page 500 (403)'],
  ])('explains a %i from Confluence', async (status, statusText, message) => {
    routeRequests(() => failure(status, statusText));

    const result = await update({});

    expect(result.error).toContain(message);
    expect(JSON.stringify(result)).not.toMatch(/ENC1|secret-cipher|pw-cipher/);
  });
});
