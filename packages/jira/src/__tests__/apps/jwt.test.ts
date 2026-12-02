import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { JWT_CATALOG } from '../../apps/jwt/catalog.js';
import { registerJwtReadTools } from '../../apps/jwt/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

const TOOLBOX = '/decadis-jwt/1.0';
const AUTOMATION = '/toolbox-automation/1.0';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return route;
  });
}

const sent = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerJwtReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

/** A row as templates/web/component/table/rule/row.vm draws it, cut to what the tools read. */
function ruleRow(id: number, name: string, opts: { status: string; trigger: string; triggerLabel: string; event?: string; runNow?: boolean }) {
  const statusCell = opts.status.startsWith('manual')
    ? `<a class="aui-button aui-button-compact ${opts.status === 'manual-error' ? 'aui-button-error ' : ''}run-rule-now" data-id="${id}">`
    : `<aui-toggle id="rule-sate-trigger-${id}" label="${opts.status === 'active' ? 'enabled' : 'disabled'}" class="status-trigger${opts.status === 'error' ? ' aui-toggle-view-error' : ''}" data-id="${id}"></aui-toggle>`;
  return `<tr data-id="${id}">
    <td class="cell-type-collapsed"><div>${statusCell}</div></td>
    <td><a href="/secure/admin/ToolboxAutomationRuleAction!default.jspa?mode=view&id=${id}"><b>${name}</b></a>
      <div class="description secondary-text">Keeps &quot;${name}&quot; tidy</div></td>
    <td class="toolbox-automation-rule-attribute"><span class="toolbox-automation-trigger-type aui-lozenge ${opts.trigger}"> ${opts.triggerLabel} </span></td>
    <td class="toolbox-automation-rule-attribute">${opts.event ? `<span>${opts.event}</span>` : ''}</td>
    <td class="toolbox-automation-rule-attribute" data-cell-type="fullname">Anna Berg</td>
    <td class="toolbox-automation-rule-attribute">01/Dec/26 9:00 AM</td>
    <td class="toolbox-automation-rule-attribute">02/Dec/26 10:30 AM <br>Ben Ode</td>
    <td class="cell-type-collapsed"><div class="aui-dropdown2">${opts.runNow ? `<a href="#" id="run-rule-now" class="run-rule-now" data-id="${id}">Run now</a>` : ''}</div></td>
  </tr>`;
}

const FOOTER = `</tbody></table><div class="aui-group count-pagination"><div class="results-count aui-item">
  Showing <span class="results-count-start">1</span> to <span class="results-count-end">20</span> of <span class="results-count-total results-count-link">23</span>
  </div><div class="pagination aui-item">
  <a href="/secure/admin/jwt/automation/rules!default.jspa?start=20" rel="20" data-start="20" class="icon icon-next pagination-link"><span>Next &gt;&gt;</span></a>
  </div></div></div>`;

const TABLE = `<div class="toolbox-automation-rules-container"><table><tbody>
  ${ruleRow(3, 'Close &amp; notify', { status: 'active', trigger: 'ISSUE_EVENT', triggerLabel: 'Issue event', event: 'Issue Resolved' })}
  ${ruleRow(4, 'Nightly sweep', { status: 'active', trigger: 'SCHEDULED', triggerLabel: 'Scheduled', runNow: true })}
  ${ruleRow(5, 'Old cleanup', { status: 'inactive', trigger: 'SCHEDULED', triggerLabel: 'Scheduled' })}
  ${ruleRow(6, 'Broken sync', { status: 'error', trigger: 'FIELD_CHANGED_EVENT', triggerLabel: 'Field changed' })}
  ${ruleRow(7, 'Recalculate', { status: 'manual', trigger: 'MANUAL', triggerLabel: 'Manual' })}
  ${FOOTER}`;

const LOG_ENTRY = {
  id: 812, createdDate: Date.parse('2026-12-01T12:00:00Z'), status: 'ERROR', featureName: 'Update or copy field values', category: 'postFunction',
  issueKey: 'PROJ-12', userKey: 'JIRAUSER10000', user: { value: 'JIRAUSER10000', description: 'Anna Berg', html: '<span>Anna</span>' },
  errorMessage: 'Field "Story Points" is not on the edit screen', errorMessageKey: 'jwt.error.field', configurationId: '1-21-1',
  contextInformation: { workflow: 'Software Simplified Workflow', transition: 'Done' },
  configuration: { targetField: { RAW: { expression: '%{issue.storyPoints} + 1', value: 'null' } } },
};

describe('Jira Workflow Toolbox tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(JWT_CATALOG.tools).sort());
    expect(Object.values(JWT_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(JWT_CATALOG.toolsets.jwt_automation.default).toBe(false);
  });

  describe('jwt_searchAuditLog', () => {
    it('sends the filters as the app reads them, newest first, and reads each entry', async () => {
      routeRequests({ [`GET ${TOOLBOX}/auditlog/logs`]: { entries: [LOG_ENTRY], totalItems: 30, maxResults: 10, page: 1 } });

      const { data } = await setup().callJson('jwt_searchAuditLog', {
        search: ['PROJ-12'], kinds: ['postFunction', 'validator'], onlyErrors: true,
        from: '2026-12-01T10:00:00+01:00', to: '2026-12-02T00:00:00Z', page: 1, limit: 10,
      });

      expect(sent(`${TOOLBOX}/auditlog/logs`)[0].query).toEqual({
        searchTerms: ['PROJ-12'], searchCategories: ['postFunction', 'validator'], onlyErrors: true,
        from: '2026-12-01 09:00:00 +0000', to: '2026-12-02 00:00:00 +0000', page: 1, maxResults: 10, sort: '-date',
      });
      expect(data).toEqual({
        total: 30, page: 1, nextPage: 2,
        entries: [{
          id: 812, at: '2026-12-01T12:00:00.000Z', status: 'ERROR', function: 'Update or copy field values', kind: 'postFunction',
          issueKey: 'PROJ-12', user: 'Anna Berg', error: 'Field "Story Points" is not on the edit screen', configurationId: '1-21-1',
          context: { workflow: 'Software Simplified Workflow', transition: 'Done' },
        }],
      });
    });

    it('adds the configuration when asked, and says when there is no next page', async () => {
      routeRequests({ [`GET ${TOOLBOX}/auditlog/logs`]: { entries: [LOG_ENTRY], totalItems: 1, maxResults: 25, page: 0 } });

      const { data } = await setup().callJson('jwt_searchAuditLog', { withConfiguration: true });

      expect(sent(`${TOOLBOX}/auditlog/logs`)[0].query).toEqual({ page: 0, maxResults: 25, sort: '-date' });
      expect(data.entries[0].configuration).toEqual(LOG_ENTRY.configuration);
      expect(data).not.toHaveProperty('nextPage');
    });

    it('cuts long text and long configuration', async () => {
      const long = 'x'.repeat(5000);
      routeRequests({ [`GET ${TOOLBOX}/auditlog/logs`]: { entries: [{ ...LOG_ENTRY, errorMessage: long, configuration: { big: long } }], totalItems: 1 } });

      const { data } = await setup().callJson('jwt_searchAuditLog', { withConfiguration: true });

      expect(data.entries[0].error).toHaveLength(2000 + '… (cut at 2000 characters)'.length);
      expect(typeof data.entries[0].configuration).toBe('string');
    });

    it('explains a refusal', async () => {
      routeRequests({ [`GET ${TOOLBOX}/auditlog/logs`]: apiError(403) });

      const result = await setup().callJson('jwt_searchAuditLog', {});

      expect(result.success).toBe(false);
      expect(JSON.stringify(result)).toContain('need a Jira administrator');
    });
  });

  describe('jwt_getAutomationRules', () => {
    it('reads the rules from the app\'s table, with the total and the next page', async () => {
      routeRequests({ [`GET ${AUTOMATION}/rule/table`]: { html: TABLE } });

      const { data } = await setup().callJson('jwt_getAutomationRules', {});

      expect(data.total).toBe(23);
      expect(data.nextStart).toBe(20);
      expect(data.rules[0]).toEqual({
        id: 3, name: 'Close & notify', description: 'Keeps "Close & notify" tidy', status: 'active', triggerType: 'ISSUE_EVENT',
        trigger: 'Issue event', event: 'Issue Resolved', creator: 'Anna Berg', created: '01/Dec/26 9:00 AM',
        changed: '02/Dec/26 10:30 AM', changedBy: 'Ben Ode',
      });
      expect(data.rules.map((rule: { id: number; status: string }) => [rule.id, rule.status])).toEqual([
        [3, 'active'], [4, 'active'], [5, 'inactive'], [6, 'error'], [7, 'manual'],
      ]);
    });

    it('sends the filters by the app\'s names', async () => {
      routeRequests({ [`GET ${AUTOMATION}/rule/table`]: { html: TABLE } });

      await setup().callJson('jwt_getAutomationRules', { name: 'sync', active: false, triggerTypes: ['SCHEDULED', 'MANUAL'], start: 20 });

      expect(sent(`${AUTOMATION}/rule/table`)[0].query).toEqual({ start: 20, NAME: 'sync', STATUS: 'false', TRIGGER_TYPE: ['SCHEDULED', 'MANUAL'] });
    });

    it('reads the empty table as no rules', async () => {
      routeRequests({ [`GET ${AUTOMATION}/rule/table`]: { html: '<div class="toolbox-automation-rules-container"><div class="empty-results"><h3>No rules</h3></div></div>' } });

      expect((await setup().callJson('jwt_getAutomationRules', {})).data).toEqual({ start: 0, rules: [] });
    });
  });

  it('reads one rule as the app exports it, never running it', async () => {
    routeRequests({
      [`GET ${AUTOMATION}/rule/export/{id}`]: {
        name: 'Close & notify', description: 'When resolved', creator: 'JIRAUSER10000', status: true, triggerType: 'ISSUE_EVENT',
        triggerData: '5', configuration: { events: ['5'] }, hasChildren: true,
        children: [
          { sequence: 0, type: 'jql-selector', ruleEntityType: 'SELECTOR', configuration: { jql: 'project = PROJ' }, hasChildren: true,
            children: [{ sequence: 0, type: 'transition-issue', ruleEntityType: 'ACTION', configuration: { transition: 'Close' }, hasChildren: false, children: [] }] },
        ],
      },
    });

    const { data } = await setup().callJson('jwt_getAutomationRule', { ruleId: 3 });

    expect(sent(`${AUTOMATION}/rule/export/{id}`)[0].path).toEqual({ id: 3 });
    expect(data).toEqual({
      id: 3, name: 'Close & notify', description: 'When resolved', active: true, creator: 'JIRAUSER10000', triggerType: 'ISSUE_EVENT',
      triggerData: '5', trigger: { events: ['5'] },
      steps: [{ sequence: 0, kind: 'SELECTOR', type: 'jql-selector', settings: { jql: 'project = PROJ' },
        steps: [{ sequence: 0, kind: 'ACTION', type: 'transition-issue', settings: { transition: 'Close' } }] }],
    });
    expect(mockedRequest.mock.calls.some((call) => String((call[1] as RequestOptions).url).includes('runRuleNow'))).toBe(false);
  });

  it('says a rule that isn\'t there wasn\'t found', async () => {
    routeRequests({ [`GET ${AUTOMATION}/rule/export/{id}`]: apiError(404) });

    const result = await setup().callJson('jwt_getAutomationRule', { ruleId: 99 });

    expect(JSON.stringify(result)).toContain('Automation rule 99 was not found (404)');
  });

  it('lists connections without their token, header values or credentials in the URL', async () => {
    routeRequests({
      [`GET ${TOOLBOX}/connection/getAll`]: [{
        id: 1, name: 'ServiceNow', connectionType: 'REST', baseUrl: 'https://bot:s3cret@sn.example.com/api', authentication: 'BEARER',
        runAs: 'JIRAUSER10000', token: 'tok-123', customHeaders: [{ key: 'X-Api-Key', label: 'key-456', error: false }],
      }],
    });

    const { data } = await setup().callJson('jwt_getConnections', { name: 'service' });

    expect(sent(`${TOOLBOX}/connection/getAll`)[0].query).toEqual({ query: 'service' });
    expect(data.connections).toEqual([{
      id: 1, name: 'ServiceNow', type: 'REST', baseUrl: 'https://sn.example.com/api', authentication: 'BEARER', runAs: 'JIRAUSER10000',
      headerNames: ['X-Api-Key'],
    }]);
    expect(JSON.stringify(data)).not.toMatch(/tok-123|key-456|s3cret/);
  });

  it('lists remote actions with their parameter names but not their body', async () => {
    routeRequests({
      [`GET ${TOOLBOX}/action/getAll`]: [{
        id: 4, name: 'Create incident', connectionId: 1, method: 'POST', restPath: '/table/incident',
        pathParams: {}, queryParams: { sysparm_display_value: { value: 'true' } }, jsonBody: { value: '{"secret":"x"}' },
      }],
    });

    const { data } = await setup().callJson('jwt_getRemoteActions', {});

    expect(sent(`${TOOLBOX}/action/getAll`)[0].query).toEqual({});
    expect(data.actions).toEqual([{
      id: 4, name: 'Create incident', connectionId: 1, method: 'POST', path: '/table/incident', queryParameters: ['sysparm_display_value'], hasBody: true,
    }]);
  });
});
