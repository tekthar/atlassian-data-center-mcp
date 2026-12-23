import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * Elements Connect's toolset is off by default and offered through the tool search once the app is found. It only
 * reads: which fields are connected, a field's values on an issue and the options it offers, as the issue and edit
 * screens show them, and, for Jira administrators, each field's data source, query, templates and dependencies. It
 * never sets a field, tests a query or changes a data source, and never reads a data source's credentials. The app's
 * admin routes need Jira's Administer permission, so the permission filter hides those three tools from anyone else.
 */
const TOOLSET = 'elementsconnect_fields';

export const ELEMENTS_CONNECT_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Elements Connect: the fields connected to external data sources, their values on an issue and the options they offer, and, for administrators, each field\'s data source, query, templates and dependencies',
      default: false,
    },
  },
  tools: {
    elementsconnect_getConnectedFields: { toolset: TOOLSET, access: 'read' },
    elementsconnect_getFieldValue: { toolset: TOOLSET, access: 'read' },
    elementsconnect_searchFieldOptions: { toolset: TOOLSET, access: 'read' },
    elementsconnect_getFieldConfigurations: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    elementsconnect_getFieldConfiguration: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    elementsconnect_getDataSources: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
  },
};
