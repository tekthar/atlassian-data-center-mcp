import { resolveToolPolicy } from '@mcp-dc/common';
import { CancelablePromise } from '../../confluence-client/core/CancelablePromise.js';
import { request } from '../../confluence-client/core/request.js';
import { detectConfluenceApps } from '../../apps/index.js';
import { CONFLUENCE_TOOL_CATALOG } from '../../tool-catalog.js';

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

const answer = (outcome: () => unknown) => new CancelablePromise((resolve, reject) => {
  try {
    resolve(outcome());
  } catch (error) {
    reject(error);
  }
});

async function detect(env: Record<string, string>) {
  const warnings: string[] = [];
  const policy = resolveToolPolicy(CONFLUENCE_TOOL_CATALOG, env, () => undefined);
  const apps = await detectConfluenceApps(policy, { env, warn: (message) => warnings.push(message), timeoutMs: 50 });
  return { ids: apps.map((app) => app.id), warnings };
}

describe('detectConfluenceApps', () => {
  beforeEach(() => jest.resetAllMocks());

  const DRAWIO_PROBE = '/rest/drawio/1.0/config';
  const GLIFFY_PROBE = '/rest/gliffy/1.0/transform/config';
  const COMALA_PROBE = '/rest/cw/1/cql/hasWorkflow';
  const SCRIPTRUNNER_PROBE = '/rest/scriptrunner-confluence/latest/cql-suggestions/functions';
  const QUESTIONS_PROBE = '/rest/questions/1.0/info/version';
  const SCROLL_PROBE = '/plugins/servlet/scroll-documents/api/settings/app-version';
  const VIEWTRACKER_PROBE = '/rest/viewtracker/1.0/swagger/json';
  const SPREADSHEET_PROBE = '/rest/spreadsheets/internal/0/license/valid';
  const HANDY_PROBE = '/rest/handy-macros/2.0/settings/license';
  const CONFIFORMS_PROBE = '/rest/confiforms/1.0/disabledFieldTypes';
  const OPEN_API_PROBE = '/download/resources/net.oharagroup.confluence.plugins.confluence-open-api/images/open-api-icon.png';
  const EASY_DROPDOWN_PROBE = '/download/resources/eps.focuspro.EasyDropdownMenu/images/pluginIcon.png';
  const REQUIREMENT_YOGI_PROBE = '/rest/reqs/1/info';
  const EXCEL_LIKE_TABLES_PROBE = '/download/resources/com.ricksoft-inc.plugins.excel-like-tables-for-confluence/logo.png';
  const COMALA_PUBLISHING_PROBE = '/download/resources/com.comalatech.publishing/images2/publishing_icon_48.png';
  const notFound = () => { throw Object.assign(new Error('Not Found'), { status: 404 }); };

  /** Answer each app's check by its URL. */
  function answerProbes(outcomes: Record<string, () => unknown>) {
    mockedRequest.mockImplementation((_config: unknown, options: { url: string }) => answer(outcomes[options.url]));
  }

  it('asks draw.io for its editor config, Gliffy for its converters, Comala for a CQL helper, ScriptRunner for its CQL function names, Questions and Scroll Content Manager for their versions, Viewtracker for its REST documentation, Elements Spreadsheet and Handy Macros for their licences, ConfiForms for its turned-off field types, Open API Documentation for the icon of its macro, Easy Dropdown Menu for its icon, Requirement Yogi for its version and Excel-like Tables for its logo, Comala Publishing for its icon when CONFLUENCE_APPS is unset, and offers those that answer', async () => {
    answerProbes({ [DRAWIO_PROBE]: () => ({}), [GLIFFY_PROBE]: () => ({ transformers: [] }), [COMALA_PROBE]: () => ({ suggestedResults: [] }), [SCRIPTRUNNER_PROBE]: () => ({ values: ['linkedPagesOf'] }), [QUESTIONS_PROBE]: () => '9.0.0', [SCROLL_PROBE]: () => ({ appVersion: '4.9.3' }), [VIEWTRACKER_PROBE]: () => ({ swagger: '2.0' }), [SPREADSHEET_PROBE]: () => 'true', [HANDY_PROBE]: () => true, [CONFIFORMS_PROBE]: () => [], [OPEN_API_PROBE]: () => 'PNG', [EASY_DROPDOWN_PROBE]: () => 'PNG', [REQUIREMENT_YOGI_PROBE]: () => ({ status: 'Ok', version: '4.7.3' }), [EXCEL_LIKE_TABLES_PROBE]: () => 'PNG', [COMALA_PUBLISHING_PROBE]: () => 'PNG' });

    expect(await detect({})).toEqual({ ids: ['drawio', 'gliffy', 'comala', 'scriptrunner', 'questions', 'scrollcontent', 'viewtracker', 'elementsspreadsheet', 'handymacros', 'confiforms', 'openapidocs', 'easydropdown', 'requirementyogi', 'excelliketables', 'comalapublishing'], warnings: [] });
    expect(mockedRequest.mock.calls.map((call) => call[1])).toEqual(expect.arrayContaining([
      expect.objectContaining({ method: 'GET', url: DRAWIO_PROBE }),
      expect.objectContaining({ method: 'GET', url: GLIFFY_PROBE }),
      expect.objectContaining({ method: 'GET', url: COMALA_PROBE }),
      expect.objectContaining({ method: 'GET', url: SCRIPTRUNNER_PROBE }),
      expect.objectContaining({ method: 'GET', url: QUESTIONS_PROBE }),
      expect.objectContaining({ method: 'GET', url: SCROLL_PROBE }),
      expect.objectContaining({ method: 'GET', url: VIEWTRACKER_PROBE }),
      expect.objectContaining({ method: 'GET', url: SPREADSHEET_PROBE }),
      expect.objectContaining({ method: 'GET', url: HANDY_PROBE }),
      expect.objectContaining({ method: 'GET', url: CONFIFORMS_PROBE }),
      expect.objectContaining({ method: 'GET', url: OPEN_API_PROBE }),
      expect.objectContaining({ method: 'GET', url: EASY_DROPDOWN_PROBE }),
      expect.objectContaining({ method: 'GET', url: REQUIREMENT_YOGI_PROBE }),
      expect.objectContaining({ method: 'GET', url: EXCEL_LIKE_TABLES_PROBE }),
      expect.objectContaining({ method: 'GET', url: COMALA_PUBLISHING_PROBE }),
    ]));
  });

  it('offers only the apps that are there', async () => {
    answerProbes({ [DRAWIO_PROBE]: notFound, [GLIFFY_PROBE]: () => ({}), [COMALA_PROBE]: notFound, [SCRIPTRUNNER_PROBE]: notFound, [QUESTIONS_PROBE]: notFound, [SCROLL_PROBE]: notFound, [VIEWTRACKER_PROBE]: notFound, [SPREADSHEET_PROBE]: notFound, [HANDY_PROBE]: notFound, [CONFIFORMS_PROBE]: notFound, [OPEN_API_PROBE]: notFound, [EASY_DROPDOWN_PROBE]: notFound, [REQUIREMENT_YOGI_PROBE]: notFound, [EXCEL_LIKE_TABLES_PROBE]: notFound, [COMALA_PUBLISHING_PROBE]: notFound });

    expect(await detect({})).toEqual({ ids: ['gliffy'], warnings: [] });
  });

  it('leaves an app out quietly when the instance answers 404, and with a warning on another error', async () => {
    answerProbes({ [DRAWIO_PROBE]: notFound, [GLIFFY_PROBE]: notFound, [COMALA_PROBE]: notFound, [SCRIPTRUNNER_PROBE]: notFound, [QUESTIONS_PROBE]: notFound, [SCROLL_PROBE]: notFound, [VIEWTRACKER_PROBE]: notFound, [SPREADSHEET_PROBE]: notFound, [HANDY_PROBE]: notFound, [CONFIFORMS_PROBE]: notFound, [OPEN_API_PROBE]: notFound, [EASY_DROPDOWN_PROBE]: notFound, [REQUIREMENT_YOGI_PROBE]: notFound, [EXCEL_LIKE_TABLES_PROBE]: notFound, [COMALA_PUBLISHING_PROBE]: notFound });
    expect(await detect({})).toEqual({ ids: [], warnings: [] });

    answerProbes({ [DRAWIO_PROBE]: () => { throw Object.assign(new Error('Bad Gateway'), { status: 502, statusText: 'Bad Gateway' }); }, [GLIFFY_PROBE]: notFound, [COMALA_PROBE]: notFound, [SCRIPTRUNNER_PROBE]: notFound, [QUESTIONS_PROBE]: notFound, [SCROLL_PROBE]: notFound, [VIEWTRACKER_PROBE]: notFound, [SPREADSHEET_PROBE]: notFound, [HANDY_PROBE]: notFound, [CONFIFORMS_PROBE]: notFound, [OPEN_API_PROBE]: notFound, [EASY_DROPDOWN_PROBE]: notFound, [REQUIREMENT_YOGI_PROBE]: notFound, [EXCEL_LIKE_TABLES_PROBE]: notFound, [COMALA_PUBLISHING_PROBE]: notFound });
    const { warnings } = await detect({});
    expect(warnings).toEqual([expect.stringContaining('Could not check whether draw.io is installed (502 Bad Gateway)')]);
    expect(warnings[0]).toContain('Set CONFLUENCE_APPS=drawio');
  });

  it('offers named apps without checking, and none with CONFLUENCE_APPS=off', async () => {
    expect((await detect({ CONFLUENCE_APPS: 'drawio' })).ids).toEqual(['drawio']);
    expect((await detect({ CONFLUENCE_APPS: 'gliffy, drawio' })).ids).toEqual(['drawio', 'gliffy']);
    expect((await detect({ CONFLUENCE_APPS: 'comala' })).ids).toEqual(['comala']);
    expect((await detect({ CONFLUENCE_APPS: 'scriptrunner' })).ids).toEqual(['scriptrunner']);
    expect((await detect({ CONFLUENCE_APPS: 'questions' })).ids).toEqual(['questions']);
    expect((await detect({ CONFLUENCE_APPS: 'scrollcontent' })).ids).toEqual(['scrollcontent']);
    expect((await detect({ CONFLUENCE_APPS: 'viewtracker' })).ids).toEqual(['viewtracker']);
    expect((await detect({ CONFLUENCE_APPS: 'elementsspreadsheet' })).ids).toEqual(['elementsspreadsheet']);
    expect((await detect({ CONFLUENCE_APPS: 'handymacros' })).ids).toEqual(['handymacros']);
    expect((await detect({ CONFLUENCE_APPS: 'confiforms' })).ids).toEqual(['confiforms']);
    expect((await detect({ CONFLUENCE_APPS: 'openapidocs' })).ids).toEqual(['openapidocs']);
    expect((await detect({ CONFLUENCE_APPS: 'easydropdown' })).ids).toEqual(['easydropdown']);
    expect((await detect({ CONFLUENCE_APPS: 'requirementyogi' })).ids).toEqual(['requirementyogi']);
    expect((await detect({ CONFLUENCE_APPS: 'excelliketables' })).ids).toEqual(['excelliketables']);
    expect((await detect({ CONFLUENCE_APPS: 'comalapublishing' })).ids).toEqual(['comalapublishing']);
    expect((await detect({ CONFLUENCE_APPS: 'off' })).ids).toEqual([]);
    expect(mockedRequest).not.toHaveBeenCalled();
  });
});
