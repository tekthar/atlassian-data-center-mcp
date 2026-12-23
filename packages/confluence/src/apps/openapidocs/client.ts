import { withTimeout } from '@mcp-dc/common';
import { startAppRequest } from '../request.js';

/*
 * Open API Documentation for Confluence (`net.oharagroup.confluence.plugins.confluence-open-api`), by O'Hara Group,
 * adds the `open-api` macro, which shows an OpenAPI or Swagger description with Swagger UI. The description is kept
 * in the macro's own body on the page, or fetched by the reader's browser from a URL the macro names. The app keeps no
 * descriptions of its own: its REST API, read from version 5.4.4, holds only its settings, for system administrators,
 * and encrypts and decrypts the credentials a macro uses to fetch a URL. So the tools read the page, not the app.
 */
const PLUGIN_KEY = 'net.oharagroup.confluence.plugins.confluence-open-api';

/**
 * GET the macro's icon, a download resource the app declares, which Confluence serves to anyone and answers 404 for
 * when the app isn't installed. The app's own REST API answers only system administrators, so it can't tell others
 * whether it is installed. It changes nothing.
 */
export const probeOpenApiDocs = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(`/download/resources/${PLUGIN_KEY}`, { method: 'GET', url: '/images/open-api-icon.png' }),
    timeoutMs);
