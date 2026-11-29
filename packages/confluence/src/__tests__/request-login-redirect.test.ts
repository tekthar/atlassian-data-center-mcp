import { OpenAPI } from '../confluence-client/core/OpenAPI.js';
import { isLoginPageRedirect, request } from '../confluence-client/core/request.js';

function landedOn(url: string, redirected: boolean, body = '<html>login</html>', contentType = 'text/html'): Response {
  const response = new Response(body, { status: 200, headers: { 'Content-Type': contentType } });
  Object.defineProperty(response, 'url', { value: url });
  Object.defineProperty(response, 'redirected', { value: redirected });
  return response;
}

const LOGIN = 'https://confluence.example.com/login.action?permissionViolation=true&os_destination=%2Frest%2Fnot-installed%2F1.0%2Fconfig';

describe('isLoginPageRedirect', () => {
  it('is true when a redirect lands on /login.action', () => {
    expect(isLoginPageRedirect(landedOn(LOGIN, true))).toBe(true);
  });

  it('is true for /login.action under a context path', () => {
    expect(isLoginPageRedirect(landedOn('https://example.com/confluence/login.action?permissionViolation=true', true))).toBe(true);
  });

  it('is false for a redirect elsewhere', () => {
    expect(isLoginPageRedirect(landedOn('https://confluence.example.com/rest/api/latest/moved/2', true, '{}', 'application/json'))).toBe(false);
  });

  it('is false without a redirect', () => {
    expect(isLoginPageRedirect(landedOn('https://confluence.example.com/login.action', false))).toBe(false);
  });
});

describe('request on a login-page redirect', () => {
  const originalFetch = global.fetch;
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    OpenAPI.BASE = 'https://confluence.example.com/rest';
  });

  afterEach(() => {
    global.fetch = originalFetch;
    OpenAPI.BASE = originalBase;
  });

  it('rejects with a 404 instead of resolving with the login page', async () => {
    global.fetch = jest.fn(async () => landedOn(LOGIN, true)) as unknown as typeof fetch;

    await expect(request(OpenAPI, { method: 'GET', url: '/not-installed/1.0/config' })).rejects.toMatchObject({ status: 404 });
  });

  it('still resolves a redirect that lands on JSON', async () => {
    global.fetch = jest.fn(async () => landedOn('https://confluence.example.com/rest/api/latest/moved/2', true, '{"id":"2"}', 'application/json')) as unknown as typeof fetch;

    await expect(request(OpenAPI, { method: 'GET', url: '/api/latest/moved/1' })).resolves.toEqual({ id: '2' });
  });
});
