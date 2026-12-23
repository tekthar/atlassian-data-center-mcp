import { OPEN_API_DOCS_CATALOG } from '../../apps/openapidocs/catalog.js';
import { CONTENT, mockedRequest, routeRequests, SEARCH, sent, setup } from './openapidocs-fixtures.js';

const operation = (pageId: string, path: string, method: string) =>
  setup().callJson('openapidocs_getOperation', { pageId, spec: 1, path, method });

const schema = (name: string) => setup().callJson('openapidocs_getSchema', { pageId: '100', spec: 1, name });

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

const SECRETS = /s3cret|token=|abc|alice|pw@|xyz|ENC1|secret-cipher|sk-live|sk-example|ana@example|login\.example/;

describe('Open API Documentation tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(OPEN_API_DOCS_CATALOG.tools).sort());
    expect(Object.values(OPEN_API_DOCS_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(OPEN_API_DOCS_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('finds the pages that show a description with Confluence\'s search', async () => {
    routeRequests();

    const result = await setup().callJson('openapidocs_findPages', { spaceKey: 'DEV', title: 'API "v2"' });

    const cql = 'macro = "open-api" AND type in (page, blogpost) AND space = "DEV" AND title ~ "API \\"v2\\""'
      + ' order by lastmodified desc';
    expect(sent()[0]).toMatchObject({ url: SEARCH, query: { cql, limit: '2', start: '0' } });
    expect(result.data).toEqual({
      cql, start: 0, total: 1, pages: [{ pageId: '100', type: 'page', title: 'APIs', space: 'DEV' }],
    });
  });

  it('lists a page\'s descriptions in page order, with a URL\'s host only, and fetches nothing', async () => {
    routeRequests();

    const result = await setup().callJson('openapidocs_listPageSpecs', { pageId: '100' });

    expect(result.data).toEqual({
      pageId: '100', title: 'APIs', type: 'page', space: 'DEV',
      specs: [
        {
          spec: 1, source: 'page', filter: 'pets', specVersion: 'OpenAPI 3.0.3', title: 'Pet Store', version: '2',
          description: 'Pets ]]> and more', license: 'MIT', operations: 5,
        },
        {
          spec: 2, source: 'url', host: 'specs.internal.example.com',
          unreadable: 'It is fetched by the reader\'s browser from specs.internal.example.com, which these tools '
            + 'don\'t do.',
        },
        { spec: 3, source: 'page', specVersion: 'OpenAPI 3.0.0', title: 'Orders', version: '1.0', operations: 1 },
        {
          spec: 4, source: 'url', onThisSite: true,
          unreadable: 'It is fetched by the reader\'s browser from this site, which these tools don\'t do.',
        },
      ],
    });
    expect(JSON.stringify(result.data)).not.toMatch(SECRETS);
    expect(sent().map((options) => options.url)).toEqual([CONTENT]);
    expect(sent()[0]).toMatchObject({ path: { id: '100' }, query: { expand: 'body.storage,space' } });
  });

  it('summarises a description with its servers\' hosts and scheme names, and pages its operations', async () => {
    routeRequests();

    const first = await setup().callJson('openapidocs_getSpec', { pageId: '100', spec: 1 });
    const next = await setup().callJson('openapidocs_getSpec', { pageId: '100', spec: 1, startAt: 4 });

    expect(first.data).toMatchObject({
      spec: 1, title: 'Pet Store', serverHosts: ['api.example.com'], relativeServers: 1,
      tags: [{ name: 'pets', description: 'Everything about pets' }, { name: 'stores' }],
      securitySchemes: [{ name: 'oauth', type: 'oauth2' }, { name: 'key', type: 'apiKey', in: 'header' }],
      schemas: ['Pet', 'NewPet', 'Owner'], total: 5, startAt: 0, nextStartAt: 2,
      operations: [
        { method: 'GET', path: '/pets', summary: 'List pets', operationId: 'listPets', tags: ['pets'] },
        { method: 'POST', path: '/pets', summary: 'Add a pet', tags: ['pets'] },
      ],
    });
    expect(next.data).toMatchObject({ startAt: 4, operations: [{ method: 'GET', path: '/stores/{id}' }] });
    expect(next.data).not.toHaveProperty('nextStartAt');
    expect(JSON.stringify(first.data)).not.toMatch(SECRETS);
    expect(JSON.stringify(first.data)).not.toContain('Ana Lopez');
  });

  it('filters operations by tag and by text in their path', async () => {
    routeRequests();

    const tagged = await setup(10).callJson('openapidocs_getSpec', { pageId: '100', spec: 1, tag: 'STORES' });
    const byPath = await setup(10).callJson('openapidocs_getSpec', { pageId: '100', spec: 1, pathContains: '{PETID}' });

    expect(tagged.data).toMatchObject({ total: 1, operations: [{ method: 'GET', path: '/stores/{id}' }] });
    expect(byPath.data).toMatchObject({
      total: 2, operations: [{ method: 'GET', path: '/pets/{petId}' }, { method: 'DELETE', deprecated: true }],
    });
  });

  it('reads an operation with its path\'s parameters, references followed, and no examples', async () => {
    routeRequests();

    const get = await operation('100', '/pets/{petId}', 'get');
    const remove = await operation('100', '/pets/{petId}', 'delete');
    const post = await operation('100', '/pets', 'post');
    const list = await operation('100', '/pets', 'get');

    expect(get.data).toMatchObject({
      method: 'GET', path: '/pets/{petId}', security: ['oauth'],
      parameters: [{ name: 'petId', in: 'path', required: true, type: 'string (uuid)' }],
      responses: [
        { status: '200', description: 'The pet', content: [{ mediaType: 'application/json', type: 'Pet' }] },
        { status: '404', description: 'Missing' },
      ],
    });
    expect(remove.data).toMatchObject({ method: 'DELETE', deprecated: true, noSecurity: true });
    expect(post.data).toMatchObject({
      requestBody: { required: true, content: [{ mediaType: 'application/json', type: 'NewPet' }] },
    });
    expect(list.data).toMatchObject({
      parameters: [{ name: 'limit', in: 'query', type: 'integer', default: 20 }],
      responses: [{ status: '200', content: [{ type: 'Pet[]' }] }],
    });
    expect(JSON.stringify([get.data, post.data, list.data])).not.toMatch(SECRETS);
  });

  it('reads a schema with what it extends, its properties and allowed values, but no token-like default', async () => {
    routeRequests();

    const pet = await schema('Pet');
    const newPet = await schema('NewPet');
    const owner = await schema('Owner');

    expect(pet.data).toMatchObject({
      schema: {
        name: 'Pet', type: 'object', extends: ['NewPet'],
        properties: [{ name: 'id', type: 'integer (int64)', required: true }],
      },
    });
    expect(newPet.data).toMatchObject({
      schema: {
        name: 'NewPet', type: 'object',
        properties: [
          { name: 'name', type: 'string', required: true, description: 'The pet\'s name' },
          { name: 'status', type: 'string', enum: ['available', 'sold'], default: 'available' },
          { name: 'apiKey', type: 'string' },
          { name: 'tags', type: 'map<string, string>' },
          { name: 'owner', type: 'Owner' },
        ],
      },
    });
    expect(owner.data).toMatchObject({ schema: { properties: [{ name: 'pets', type: 'Pet[]' }] } });
    expect(JSON.stringify(newPet.data)).not.toMatch(SECRETS);
  });

  it('reads a Swagger 2 description, its body parameter as the request body in the operation\'s types', async () => {
    routeRequests();

    const spec = await setup().callJson('openapidocs_getSpec', { pageId: '200', spec: 1 });
    const post = await operation('200', '/users/{id}', 'post');
    const get = await operation('200', '/users/{id}', 'get');

    expect(spec.data).toMatchObject({
      type: 'blogpost', specVersion: 'Swagger 2.0', serverHosts: ['petstore.example.com:8443'],
      securitySchemes: [{ name: 'api_key', type: 'apiKey', in: 'header' }], schemas: ['User'], total: 2,
    });
    expect(post.data).toMatchObject({
      parameters: [{ name: 'id', in: 'path', required: true, type: 'integer' }],
      requestBody: { required: true, content: [{ mediaType: 'application/xml', type: 'User' }] },
    });
    expect(get.data).toMatchObject({
      responses: [{
        status: '200',
        content: [{ mediaType: 'application/json', type: 'User' }, { mediaType: 'application/xml', type: 'User' }],
      }],
    });
  });

  it('refuses a hidden page, content that isn\'t a page, and a description it lacks or can\'t read', async () => {
    routeRequests();
    const recorder = setup();

    const hidden = await recorder.callJson('openapidocs_getSpec', { pageId: '300', spec: 1 });
    const comment = await recorder.callJson('openapidocs_listPageSpecs', { pageId: '900' });
    const missing = await recorder.callJson('openapidocs_getSpec', { pageId: '100', spec: 9 });
    const fetched = await recorder.callJson('openapidocs_getSpec', { pageId: '100', spec: 2 });

    expect(hidden.error).toContain('Page 300 was not found (404), or you may not see it.');
    expect(comment.error).toContain('Page 900 is not a page or blog post.');
    expect(missing.error).toContain('Page 100 has no OpenAPI description 9. It has 4.');
    expect(fetched.error).toContain('fetched by the reader\'s browser from specs.internal.example.com');
    expect(fetched.error).not.toMatch(SECRETS);
    expect(sent().every((options) => options.url === CONTENT)).toBe(true);
  });

  it('reads a description written in YAML, and says why YAML it can\'t read is refused', async () => {
    routeRequests();
    const recorder = setup();

    const get = await recorder.callJson('openapidocs_getOperation',
      { pageId: '100', spec: 3, path: '/orders/{id}', method: 'get' });
    const order = await recorder.callJson('openapidocs_getSchema', { pageId: '100', spec: 3, name: 'Order' });
    const drafts = await recorder.callJson('openapidocs_listPageSpecs', { pageId: '400' });

    expect(get.data).toMatchObject({
      method: 'GET', path: '/orders/{id}', summary: 'Get an order', tags: ['orders'],
      parameters: [{ name: 'id', in: 'path', required: true, type: 'integer' }],
      responses: [
        { status: '200', description: 'The order', content: [{ mediaType: 'application/json', type: 'Order' }] },
      ],
    });
    expect(order.data).toMatchObject({
      schema: {
        name: 'Order', type: 'object',
        properties: [
          { name: 'id', type: 'integer', required: true },
          { name: 'status', type: 'string', enum: ['open', 'closed'], default: 'open' },
        ],
      },
    });
    expect(drafts.data).toMatchObject({
      specs: [
        { spec: 1, unreadable: expect.stringMatching(/^Its YAML can't be read: /) },
        {
          spec: 2, unreadable: 'Its YAML can\'t be read: Excessive alias count indicates a resource exhaustion attack',
        },
        { spec: 3, unreadable: 'It isn\'t an OpenAPI or Swagger description.' },
      ],
    });
    expect(sent().every((options) => options.url === CONTENT)).toBe(true);
  });

  it('refuses an operation or schema the description doesn\'t have, inherited names included', async () => {
    routeRequests();

    const put = await operation('100', '/pets', 'put');
    const proto = await schema('__proto__');
    const inherited = await schema('constructor');

    expect(put.error).toContain('Description 1 on page 100 has no PUT /pets');
    expect(proto.error).toContain('has no schema named "__proto__"');
    expect(inherited.error).toContain('has no schema named "constructor"');
    expect(mockedRequest).toHaveBeenCalled();
  });
});
