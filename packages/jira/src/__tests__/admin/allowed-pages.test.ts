import { ADMIN_PATH_ALLOWLIST } from '../../admin/allowed-pages.js';
import { ADMIN_PROBE_PATH } from '../../admin/sign-in.js';

const allowed = (path: string) => ADMIN_PATH_ALLOWLIST.some((pattern) => pattern.test(path));

describe('ADMIN_PATH_ALLOWLIST', () => {
  it.each([
    '/secure/admin/ViewStatuses.jspa',
    '/secure/admin/EditCustomFieldOptions!add.jspa?fieldConfigId=1',
    '/secure/project/SelectFieldLayoutScheme!default.jspa?projectId=1',
    '/secure/admin/workflows/ListWorkflows.jspa',
    ADMIN_PROBE_PATH,
    '/secure/admin/AddFieldScreenSchemeItem!input.jspa?id=10002',
    '/secure/admin/DeleteFieldScreenSchemeItem.jspa?id=10002&issueOperationId=0&atl_token=tok',
    '/secure/admin/EditCustomFieldOptions!moveToLast.jspa?fieldConfigId=1&selectedValue=2&atl_token=tok',
    '/secure/admin/AddIssueTypeScreenScreenSchemeAssociation!default.jspa?id=10000',
    '/secure/project/SelectIssueTypeScreenScheme!default.jspa?projectId=1',
  ])('opens %s', (path) => {
    expect(allowed(path)).toBe(true);
  });

  it.each([
    '/secure/admin/user/UserBrowser.jspa',
    '/secure/admin/ViewApplicationProperties.jspa',
    '/secure/admin/ViewStatusesX.jspa',
    '/secure/project/EditProject.jspa',
    '/rest/scriptrunner/latest/user/exec/',
    '/secure/admin/ViewStatuses.jspa/../user/UserBrowser.jspa',
    '/secure/admin/workflows/../user/UserBrowser.jspa',
    '/secure/project/ViewStatuses.jspa',
    '/secure/admin/SelectFieldLayoutScheme!default.jspa?projectId=1',
    '/secure/admin/viewstatuses.jspa',
    'https://example.com/secure/admin/ViewStatuses.jspa',
  ])('refuses %s', (path) => {
    expect(allowed(path)).toBe(false);
  });
});
