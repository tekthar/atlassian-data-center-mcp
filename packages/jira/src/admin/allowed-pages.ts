/*
 * Which Jira admin pages an approved administrator session may open. Each page is named; anything else is refused before
 * a request is sent.
 */

/**
 * The issue configuration pages the session may open, each by name: statuses, resolutions and priorities; screens and
 * their schemes; field configurations and their schemes; custom field options and defaults.
 */
const CONFIGURATION_PAGES = [
  'ViewResolutions', 'AddResolution', 'EditResolution', 'DeleteResolution', 'MakeDefaultResolution',
  'ViewPriorities', 'AddNewPriority', 'AddPriority', 'EditPriority', 'DeletePriority',
  'ViewStatuses', 'AddStatus', 'EditStatus', 'DeleteStatus',
  'AddNewFieldScreen', 'AddFieldScreen', 'EditFieldScreen', 'ViewCopyFieldScreen', 'CopyFieldScreen', 'ViewDeleteFieldScreen', 'DeleteFieldScreen',
  'ViewFieldScreenSchemes', 'AddNewFieldScreenScheme', 'AddFieldScreenScheme', 'ConfigureFieldScreenScheme', 'EditFieldScreenScheme',
  'ViewCopyFieldScreenScheme', 'CopyFieldScreenScheme', 'ViewDeleteFieldScreenScheme', 'DeleteFieldScreenScheme',
  'AddFieldScreenSchemeItem', 'EditFieldScreenSchemeItem', 'DeleteFieldScreenSchemeItem',
  'ViewIssueTypeScreenSchemes', 'AddIssueTypeScreenScheme', 'ConfigureIssueTypeScreenScheme', 'EditIssueTypeScreenScheme',
  'ViewCopyIssueTypeScreenScheme', 'CopyIssueTypeScreenScheme', 'ViewDeleteIssueTypeScreenScheme', 'DeleteIssueTypeScreenScheme',
  'AddIssueTypeScreenScreenSchemeAssociation', 'ViewEditIssueTypeScreenSchemeEntity', 'EditIssueTypeScreenSchemeEntity', 'DeleteIssueTypeScreenSchemeEntity',
  'ViewFieldLayouts', 'AddFieldConfiguration', 'EditFieldLayout', 'CopyFieldLayout', 'DeleteFieldLayout',
  'EditFieldLayoutItem', 'EditFieldLayoutItemRenderer', 'EditFieldLayoutItemRendererConfirmation',
  'ViewFieldLayoutSchemes', 'AddFieldConfigurationScheme', 'ConfigureFieldLayoutScheme', 'EditFieldLayoutScheme', 'CopyFieldLayoutScheme',
  'DeleteFieldLayoutScheme', 'AddIssueTypeToFieldConfigurationAssociation', 'ViewEditFieldLayoutSchemeEntity', 'EditFieldLayoutSchemeEntity',
  'DeleteFieldLayoutSchemeEntity',
  'EditCustomFieldOptions', 'EditCustomFieldDefaults',
];

/** Choosing a project's issue type screen scheme, field configuration scheme and workflow scheme. */
const PROJECT_PAGES = ['SelectIssueTypeScreenScheme', 'SelectFieldLayoutScheme', 'SelectProjectWorkflowScheme', 'SelectProjectWorkflowSchemeStep2'];

const pages = (prefix: string, names: string[]) => new RegExp(`^${prefix}(?:${names.join('|')})(?:![A-Za-z]+)?\\.jspa(\\?|$)`);

/**
 * The admin pages reachable through the session: workflows, the issue configuration pages above, and the two project
 * pages. Never the script console, users and groups, apps, licences or system settings.
 */
export const ADMIN_PATH_ALLOWLIST = [
  /^\/secure\/admin\/workflows\/[A-Za-z]+(!\w+)?\.jspa(\?|$)/,
  pages('\\/secure\\/admin\\/', CONFIGURATION_PAGES),
  pages('\\/secure\\/project\\/', PROJECT_PAGES),
];
