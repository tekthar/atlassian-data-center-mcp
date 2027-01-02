import {
  detectApps,
  mergeToolCatalogs,
  registerApps,
  withTimeout,
  type AppDetectionOptions,
  type PolicyRegistrar,
  type ProductApp,
  type ToolPolicy,
} from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../tools/context.js';
import { COMALA_CATALOG } from './comala/catalog.js';
import { CONFIFORMS_CATALOG } from './confiforms/catalog.js';
import { probeConfiForms } from './confiforms/client.js';
import { registerConfiFormsReadTools } from './confiforms/read-tools.js';
import { probeComala } from './comala/client.js';
import { registerComalaReadTools } from './comala/read-tools.js';
import { COMALA_PUBLISHING_CATALOG } from './comalapublishing/catalog.js';
import { probeComalaPublishing } from './comalapublishing/client.js';
import { registerComalaPublishingReadTools } from './comalapublishing/read-tools.js';
import { DRAWIO_CATALOG } from './drawio/catalog.js';
import { EASY_DROPDOWN_CATALOG } from './easydropdown/catalog.js';
import { probeEasyDropdown } from './easydropdown/client.js';
import { registerEasyDropdownReadTools } from './easydropdown/read-tools.js';
import { startDrawioRequest } from './drawio/client.js';
import { registerDrawioReadTools } from './drawio/read-tools.js';
import { ELEMENTS_SPREADSHEET_CATALOG } from './elementsspreadsheet/catalog.js';
import { probeElementsSpreadsheet } from './elementsspreadsheet/client.js';
import { registerElementsSpreadsheetReadTools } from './elementsspreadsheet/read-tools.js';
import { GLIFFY_CATALOG } from './gliffy/catalog.js';
import { startGliffyRequest } from './gliffy/client.js';
import { registerGliffyReadTools } from './gliffy/read-tools.js';
import { HANDY_MACROS_CATALOG } from './handymacros/catalog.js';
import { probeHandyMacros } from './handymacros/client.js';
import { registerHandyMacrosReadTools } from './handymacros/read-tools.js';
import { OPEN_API_DOCS_CATALOG } from './openapidocs/catalog.js';
import { probeOpenApiDocs } from './openapidocs/client.js';
import { registerOpenApiDocsReadTools } from './openapidocs/read-tools.js';
import { registerOpenApiDocsWriteTools } from './openapidocs/write-tools.js';
import { QUESTIONS_CATALOG } from './questions/catalog.js';
import { probeQuestions } from './questions/client.js';
import { registerQuestionsReadTools } from './questions/read-tools.js';
import { EXCEL_LIKE_TABLES_CATALOG } from './excelliketables/catalog.js';
import { probeExcelLikeTables } from './excelliketables/client.js';
import { registerExcelLikeTablesReadTools } from './excelliketables/read-tools.js';
import { REQUIREMENT_YOGI_CATALOG } from './requirementyogi/catalog.js';
import { probeRequirementYogi } from './requirementyogi/client.js';
import { registerRequirementYogiReadTools } from './requirementyogi/read-tools.js';
import { SCRIPTRUNNER_CATALOG } from './scriptrunner/catalog.js';
import { SCROLL_CONTENT_CATALOG } from './scrollcontent/catalog.js';
import { probeScrollContent } from './scrollcontent/client.js';
import { registerScrollContentReadTools } from './scrollcontent/read-tools.js';
import { probeScriptRunner } from './scriptrunner/client.js';
import { registerScriptRunnerReadTools } from './scriptrunner/read-tools.js';
import { VIEWTRACKER_CATALOG } from './viewtracker/catalog.js';
import { probeViewtracker } from './viewtracker/client.js';
import { registerViewtrackerReadTools } from './viewtracker/read-tools.js';

/** Confluence apps (Marketplace plugins) whose REST APIs this server can use; see detectApps in common. */

export const CONFLUENCE_APPS_ENV_VAR = 'CONFLUENCE_APPS';

export type ConfluenceApp = ProductApp<ConfluenceToolContext>;

export const CONFLUENCE_APPS: ConfluenceApp[] = [
  {
    id: 'drawio',
    name: 'draw.io',
    pluginKeys: ['com.mxgraph.confluence.plugins.diagramly'],
    catalog: DRAWIO_CATALOG,
    // The diagram editor reads this for every user; administrators get more of it.
    probe: (timeoutMs) => withTimeout(startDrawioRequest({ method: 'GET', url: '/config' }), timeoutMs),
    register: registerDrawioReadTools,
  },
  {
    id: 'gliffy',
    name: 'Gliffy',
    pluginKeys: ['com.gliffy.integration.confluence'],
    catalog: GLIFFY_CATALOG,
    // Lists Gliffy's file converters for any signed-in user.
    probe: (timeoutMs) => withTimeout(startGliffyRequest({ method: 'GET', url: '/transform/config' }), timeoutMs),
    register: registerGliffyReadTools,
  },
  {
    id: 'comala',
    name: 'Comala Document Management',
    pluginKeys: ['com.comalatech.workflow'],
    catalog: COMALA_CATALOG,
    probe: probeComala,
    register: registerComalaReadTools,
  },
  {
    id: 'scriptrunner',
    name: 'ScriptRunner for Confluence',
    pluginKeys: ['com.onresolve.confluence.groovy.groovyrunner'],
    catalog: SCRIPTRUNNER_CATALOG,
    // GET /rest/scriptrunner-confluence/latest/cql-suggestions/functions, the names of its CQL functions, for any signed-in user.
    probe: probeScriptRunner,
    register: registerScriptRunnerReadTools,
  },
  {
    id: 'questions',
    name: 'Questions for Confluence',
    pluginKeys: ['com.atlassian.confluence.plugins.confluence-questions'],
    catalog: QUESTIONS_CATALOG,
    // GET /rest/questions/1.0/info/version, the app's version, which needs only its licence and the "use Questions" permission.
    probe: probeQuestions,
    register: registerQuestionsReadTools,
  },
  {
    id: 'scrollcontent',
    name: 'Scroll Content Manager',
    pluginKeys: ['k15t-scroll-document-versions-for-confluence'],
    catalog: SCROLL_CONTENT_CATALOG,
    // GET /plugins/servlet/scroll-documents/api/settings/app-version, the app's version, for anyone.
    probe: probeScrollContent,
    register: registerScrollContentReadTools,
  },
  {
    id: 'viewtracker',
    name: 'Viewtracker',
    pluginKeys: ['ch.bitvoodoo.confluence.plugins.viewtracker'],
    catalog: VIEWTRACKER_CATALOG,
    // GET /rest/viewtracker/1.0/swagger/json, the app's REST documentation, for any signed-in user.
    probe: probeViewtracker,
    register: registerViewtrackerReadTools,
  },
  {
    id: 'elementsspreadsheet',
    name: 'Elements Spreadsheet',
    pluginKeys: ['com.valiantys.spreadsheets'],
    catalog: ELEMENTS_SPREADSHEET_CATALOG,
    // GET /rest/spreadsheets/internal/0/license/valid, whether the app's licence is valid, for anyone.
    probe: probeElementsSpreadsheet,
    register: registerElementsSpreadsheetReadTools,
  },
  {
    id: 'handymacros',
    name: 'Handy Macros for Confluence',
    pluginKeys: ['com.stiltsoft.confluence.handy.macros'],
    catalog: HANDY_MACROS_CATALOG,
    // GET /rest/handy-macros/2.0/settings/license, whether the app's licence is valid, for anyone using Confluence.
    probe: probeHandyMacros,
    register: registerHandyMacrosReadTools,
  },
  {
    id: 'confiforms',
    name: 'ConfiForms for Confluence',
    pluginKeys: ['com.vertuna.confluence.plugins.confiforms'],
    catalog: CONFIFORMS_CATALOG,
    // GET /rest/confiforms/1.0/disabledFieldTypes, the field types an administrator turned off, for anyone.
    probe: probeConfiForms,
    register: registerConfiFormsReadTools,
  },
  {
    id: 'openapidocs',
    name: 'Open API Documentation for Confluence',
    pluginKeys: ['net.oharagroup.confluence.plugins.confluence-open-api'],
    catalog: OPEN_API_DOCS_CATALOG,
    // GET /download/resources/<plugin key>/images/open-api-icon.png, the macro's icon, which Confluence serves anyone.
    probe: probeOpenApiDocs,
    register: (tools, context) => {
      registerOpenApiDocsReadTools(tools, context);
      registerOpenApiDocsWriteTools(tools, context);
    },
  },
  {
    id: 'easydropdown',
    name: 'Easy Dropdown Menu',
    pluginKeys: ['eps.focuspro.EasyDropdownMenu'],
    catalog: EASY_DROPDOWN_CATALOG,
    // GET /download/resources/<plugin key>/images/pluginIcon.png, the app's icon, which Confluence serves anyone.
    probe: probeEasyDropdown,
    register: registerEasyDropdownReadTools,
  },
  {
    id: 'requirementyogi',
    name: 'Requirement Yogi for Confluence',
    pluginKeys: ['com.playsql.requirementyogi'],
    catalog: REQUIREMENT_YOGI_CATALOG,
    // GET /rest/reqs/1/info, the app's version and where its REST documentation is, which it answers anyone.
    probe: probeRequirementYogi,
    register: registerRequirementYogiReadTools,
  },
  {
    id: 'excelliketables',
    name: 'Excel-like Tables for Confluence',
    pluginKeys: ['com.ricksoft-inc.plugins.excel-like-tables-for-confluence'],
    catalog: EXCEL_LIKE_TABLES_CATALOG,
    // GET /download/resources/<plugin key>/logo.png, the app's logo, which Confluence serves anyone.
    probe: probeExcelLikeTables,
    register: registerExcelLikeTablesReadTools,
  },
  {
    id: 'comalapublishing',
    name: 'Comala Publishing',
    pluginKeys: ['com.comalatech.publishing'],
    catalog: COMALA_PUBLISHING_CATALOG,
    // GET /download/resources/<plugin key>/images2/publishing_icon_48.png, the app's icon, which Confluence serves anyone.
    probe: probeComalaPublishing,
    register: registerComalaPublishingReadTools,
  },
];

export const CONFLUENCE_APPS_CATALOG = mergeToolCatalogs(...CONFLUENCE_APPS.map((app) => app.catalog));

/** The Confluence apps whose tools to register: named in CONFLUENCE_APPS, or found on the instance when it is unset or `auto`. */
export function detectConfluenceApps(policy: ToolPolicy, options: AppDetectionOptions = {}): Promise<ConfluenceApp[]> {
  return detectApps(CONFLUENCE_APPS, CONFLUENCE_APPS_ENV_VAR, policy, options);
}

export function registerConfluenceAppTools(tools: PolicyRegistrar, context: ConfluenceToolContext, apps: ConfluenceApp[]): void {
  registerApps(tools, context, apps);
}
