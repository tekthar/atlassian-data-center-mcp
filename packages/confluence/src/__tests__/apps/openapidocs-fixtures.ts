import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { registerOpenApiDocsReadTools } from '../../apps/openapidocs/read-tools.js';

/*
 * Shared by the Open API Documentation tests, which mock request.js themselves. Page 100 shows an OpenAPI 3
 * description in a macro's body, one fetched from a URL with credentials, one in YAML, and one inside an expand macro;
 * page 200 shows a Swagger 2 description, and page 400 YAML that can't be read. The caller may not see page 300, and
 * 900 is a comment.
 */
export const mockedRequest = request as jest.Mock;

export interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

export const CONTENT = '/rest/api/content/{id}';
export const SEARCH = '/rest/api/search';

export const failure = (status: number, statusText: string) =>
  Object.assign(new Error(statusText), { status, statusText });

const cdata = (text: string) => `<![CDATA[${text.split(']]>').join(']]]]><![CDATA[>')}]]>`;

export const macro = (name: string, params: Record<string, string>, body?: string, inner = '') => {
  const parameters = Object.entries(params)
    .map(([key, value]) => `<ac:parameter ac:name="${key}">${value}</ac:parameter>`).join('');
  const plain = body === undefined ? '' : `<ac:plain-text-body>${cdata(body)}</ac:plain-text-body>`;
  const rich = inner ? `<ac:rich-text-body>${inner}</ac:rich-text-body>` : '';
  return `<ac:structured-macro ac:name="${name}">${parameters}${plain}${rich}</ac:structured-macro>`;
};

const ref = (path: string) => ({ $ref: `#/components/${path}` });
const json = (schema: unknown) => ({ 'application/json': { schema } });
const USER_ID = { name: 'id', in: 'path', required: true, type: 'integer' };
const USER = { $ref: '#/definitions/User' };

export const PETSTORE = {
  openapi: '3.0.3',
  info: {
    title: 'Pet <b>Store</b>', version: 2, description: 'Pets ]]> and more', license: { name: 'MIT' },
    contact: { name: 'Ana Lopez', email: 'ana@example.com' },
  },
  servers: [{ url: 'https://ana:s3cret@api.example.com/v1?token=abc' }, { url: '/v2' }],
  tags: [{ name: 'pets', description: 'Everything about pets' }, { name: 'stores' }],
  security: [{ oauth: ['read'] }],
  paths: {
    '/pets': {
      get: {
        tags: ['pets'], summary: 'List pets', operationId: 'listPets',
        parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer', default: 20, example: 'sk-example' } }],
        responses: { 200: { description: 'Pets', content: json({ type: 'array', items: ref('schemas/Pet') }) } },
      },
      post: {
        tags: ['pets'], summary: 'Add a pet', requestBody: ref('requestBodies/NewPet'),
        responses: { 201: { description: 'Created' } },
      },
    },
    '/pets/{petId}': {
      parameters: [ref('parameters/PetId')],
      get: { tags: ['pets'], responses: { 200: ref('responses/OnePet'), 404: { description: 'Missing' } } },
      delete: { tags: ['pets'], deprecated: true, security: [], responses: { 204: { description: 'Gone' } } },
    },
    '/stores/{id}': {
      get: { tags: ['stores'], summary: 'A store', responses: { default: { description: 'Store' } } },
    },
  },
  components: {
    parameters: { PetId: { name: 'petId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } } },
    requestBodies: {
      NewPet: {
        required: true,
        content: { 'application/json': { schema: ref('schemas/NewPet'), example: { apiKey: 'sk-live-1' } } },
      },
    },
    responses: { OnePet: { description: 'The pet', content: json(ref('schemas/Pet')) } },
    securitySchemes: {
      oauth: {
        type: 'oauth2', flows: { implicit: { authorizationUrl: 'https://login.example.com/authorize', scopes: {} } },
      },
      key: { type: 'apiKey', in: 'header', name: 'X-Key', 'x-example': 'sk-live-2' },
    },
    schemas: {
      Pet: {
        allOf: [ref('schemas/NewPet'), { required: ['id'], properties: { id: { type: 'integer', format: 'int64' } } }],
      },
      NewPet: {
        required: ['name'],
        properties: {
          name: { type: 'string', description: 'The <i>pet\'s</i> name' },
          status: { type: 'string', enum: ['available', 'sold'], default: 'available' },
          apiKey: { type: 'string', default: 'sk-live-3' },
          tags: { type: 'object', additionalProperties: { type: 'string' } },
          owner: { ...ref('schemas/Owner'), nullable: true },
        },
      },
      Owner: { type: ['object', 'null'], properties: { pets: { type: 'array', items: ref('schemas/Pet') } } },
    },
  },
};

export const USERS_API = {
  swagger: '2.0', info: { title: 'Users', version: '1.0' }, host: 'petstore.example.com:8443', basePath: '/api',
  consumes: ['application/json'], produces: ['application/json', 'application/xml'],
  securityDefinitions: { api_key: { type: 'apiKey', in: 'header', name: 'api_key' } },
  paths: {
    '/users/{id}': {
      get: { parameters: [USER_ID], responses: { 200: { description: 'A user', schema: USER } } },
      post: {
        consumes: ['application/xml'],
        parameters: [USER_ID, { name: 'body', in: 'body', required: true, schema: USER }],
        responses: { 200: { description: 'Saved' } },
      },
    },
  },
  definitions: { User: { type: 'object', properties: { name: { type: 'string' } } } },
};

export const SPEC_URL = 'https://alice:pw@specs.internal.example.com/api.json?token=xyz';

const ORDERS_YAML = [
  'openapi: 3.0.0',
  'info:',
  '  title: Orders',
  "  version: '1.0'",
  'paths:',
  '  /orders/{id}:',
  '    get:',
  '      summary: Get an order',
  '      tags: [orders]',
  '      parameters:',
  '        - { name: id, in: path, required: true, schema: { type: integer } }',
  '      responses:',
  "        '200':",
  '          description: The order',
  '          content:',
  "            application/json: { schema: { $ref: '#/components/schemas/Order' } }",
  'components:',
  '  schemas:',
  '    Order:',
  '      type: object',
  '      required: [id]',
  '      properties:',
  '        id: { type: integer }',
  '        status: { type: string, enum: [open, closed], default: open }',
].join('\n');

/** Each level refers to the one before ten times, so reading it all would expand far past what it holds. */
const ALIAS_BOMB = [
  'a: &a [x, x, x, x, x, x, x, x, x, x]',
  'b: &b [*a, *a, *a, *a, *a, *a, *a, *a, *a, *a]',
  'c: &c [*b, *b, *b, *b, *b, *b, *b, *b, *b, *b]',
  'd: [*c, *c, *c, *c, *c, *c, *c, *c, *c, *c]',
  'openapi: 3.0.0',
].join('\n');

const UNREADABLE_YAML = [
  macro('open-api', {}, 'openapi: [3.0.0\ninfo: x'),
  macro('open-api', {}, ALIAS_BOMB),
  macro('open-api', {}, 'title: Not an API description\n'),
].join('');

const STORAGE = [
  '<p>Our APIs</p>',
  macro('open-api', { docExpansion: 'list', filter: 'pets' }, JSON.stringify(PETSTORE)),
  macro('open-api', { url: SPEC_URL, gitHubToken: 'ENC1:secret-cipher', userName: 'alice' }),
  macro('open-api', {}, ORDERS_YAML),
  macro('code', { language: 'json' }, '{"openapi": "3.0.0"}'),
  macro('expand', { title: 'More' }, undefined, macro('open-api', { url: '/download/attachments/100/old.json' })),
].join('');

export const PAGES: Record<string, unknown> = {
  100: { id: '100', type: 'page', title: 'APIs', space: { key: 'DEV' }, body: { storage: { value: STORAGE } } },
  200: {
    id: '200', type: 'blogpost', title: 'Users API', space: { key: 'DEV' },
    body: { storage: { value: macro('open-api', {}, JSON.stringify(USERS_API)) } },
  },
  400: {
    id: '400', type: 'page', title: 'Drafts', space: { key: 'DEV' }, body: { storage: { value: UNREADABLE_YAML } },
  },
  900: { id: '900', type: 'comment', title: 'Re: APIs' },
};

/** Answers as Confluence would. */
export function routeRequests() {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (options.url === CONTENT) {
      const page = PAGES[String(options.path?.id)];
      if (!page) throw failure(404, 'Not Found');
      return page;
    }
    if (options.url === SEARCH) {
      const content = { id: '100', type: 'page', title: 'APIs', space: { key: 'DEV' } };
      return { results: [{ content }], totalSize: 1 };
    }
    throw new Error(`Unexpected request to ${options.url}`);
  });
}

export const sent = () => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions);

export function setup(pageSize = 2): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerOpenApiDocsReadTools(recorder.registrar, {
    instanceType: 'Confluence Data Center edition instance', getPageSize: () => pageSize,
  });
  return recorder;
}
