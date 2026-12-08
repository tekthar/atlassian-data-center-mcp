import { readMappings, setMappings, type MappingKind, type MappingWanted, type Target } from './issue-type-mappings.js';
import { listRows, NamedAdmin, nameAndDescription, type NamedKind } from './named-pages.js';
import { idIn, optionValue, type AdminPages } from './pages.js';
import { linkNames } from './screens.js';

/*
 * Issue type screen schemes on Jira's admin pages: which screen scheme each issue type of a project gets, with a
 * default for the others. A project picks one with jira_setProjectScreenAndFieldSchemes.
 */

const MAPPINGS: MappingKind = {
  targetWhat: 'screen scheme',
  configure: (id) => `ConfigureIssueTypeScreenScheme.jspa?id=${id}`,
  table: 'issue-type-table',
  targetLink: /ConfigureFieldScreenScheme\.jspa/,
  add: (id) => [`AddIssueTypeScreenScreenSchemeAssociation!default.jspa?id=${id}`, /AddIssueTypeScreenScreenSchemeAssociation\.jspa/],
  edit: (id, issueTypeId) => [`ViewEditIssueTypeScreenSchemeEntity.jspa?id=${id}${issueTypeId ? `&issueTypeId=${issueTypeId}` : ''}`, /EditIssueTypeScreenSchemeEntity\.jspa/],
  remove: 'DeleteIssueTypeScreenSchemeEntity.jspa',
  targetField: 'fieldScreenSchemeId',
};

function kind(pages: AdminPages): NamedKind {
  return {
    what: 'issue type screen scheme',
    add: ['AddIssueTypeScreenScheme!default.jspa', /AddIssueTypeScreenScheme\.jspa/],
    page: (verb, id) => ({
      copy: [`ViewCopyIssueTypeScreenScheme.jspa?id=${id}`, /CopyIssueTypeScreenScheme\.jspa/],
      edit: [`EditIssueTypeScreenScheme!default.jspa?id=${id}`, /EditIssueTypeScreenScheme\.jspa/],
      remove: [`ViewDeleteIssueTypeScreenScheme.jspa?id=${id}`, /DeleteIssueTypeScreenScheme\.jspa/],
    } as const)[verb] as [string, RegExp],
    fields: { name: 'schemeName', description: 'schemeDescription' },
    list: async () => (await listRows(pages, 'ViewIssueTypeScreenSchemes.jspa', 'issue-type-screen-schemes-table')).map((row) => ({
      id: Number(idIn(row.links[0] ?? [], /ConfigureIssueTypeScreenScheme/)),
      ...nameAndDescription(row),
      usedBy: linkNames(row, 1),
    })),
  };
}

export class IssueTypeScreenSchemeAdmin {
  readonly schemes: NamedAdmin;

  constructor(private readonly pages: AdminPages) {
    this.schemes = new NamedAdmin(pages, kind(pages));
  }

  async get(idOrName: Target) {
    const scheme = await this.schemes.require(idOrName);
    return { ...scheme, ...(await readMappings(this.pages, MAPPINGS, scheme.id)) };
  }

  /** A new scheme, or a copy of one; a new one needs the screen scheme its issue types get by default. */
  async create(values: { name: string; description?: string; copyFrom?: Target }, wanted: MappingWanted = {}) {
    let scheme;
    if (values.copyFrom !== undefined) {
      scheme = await this.schemes.copy(values.copyFrom, values);
    } else {
      if (wanted.default === undefined) throw new Error('A new issue type screen scheme needs a default screen scheme: give defaultScreenScheme.');
      const fallback = wanted.default;
      scheme = await this.schemes.create(values, (form) => ({ fieldScreenSchemeId: optionValue(form, 'fieldScreenSchemeId', fallback, 'screen scheme') }));
    }
    const rest = values.copyFrom === undefined ? { issueTypes: wanted.issueTypes } : wanted;
    if (rest.default === undefined && !Object.keys(rest.issueTypes ?? {}).length) return this.get(scheme.id);
    return { ...scheme, ...(await this.setMappings(scheme.id, rest)) };
  }

  async setMappings(idOrName: Target, wanted: MappingWanted, dryRun = false) {
    const scheme = await this.schemes.require(idOrName);
    return { scheme, ...(await setMappings(this.pages, MAPPINGS, scheme.id, wanted, dryRun)) };
  }
}
