import { setMappings, readMappings, type MappingKind, type MappingWanted, type Target } from './issue-type-mappings.js';
import { listRows, NamedAdmin, nameAndDescription, type NamedKind } from './named-pages.js';
import { idIn, optionValue, type AdminPages } from './pages.js';
import { linkNames } from './screens.js';

/*
 * Field configurations and field configuration schemes on Jira's admin pages: adding, copying, renaming and deleting
 * them, a field's description and renderer in a configuration, and which configuration each issue type gets. Which
 * fields a configuration requires or hides changes through the REST API with the token (jira_updateFieldConfigurationItem).
 * The default field configuration is -1, as in that REST API; its admin pages know it by another id, read from its list.
 */

const DEFAULT = -1;
const RENDERERS: Record<string, string> = { wiki: 'atlassian-wiki-renderer', text: 'jira-text-renderer', default: 'jira-text-renderer' };

export interface FieldText {
  description?: string;
  /** wiki, text, or a renderer key Jira offers. */
  renderer?: string;
}

const FIELD_CONFIGURATION_SCHEME_MAPPINGS: MappingKind = {
  targetWhat: 'field configuration',
  configure: (id) => `ConfigureFieldLayoutScheme.jspa?id=${id}`,
  table: 'scheme_entries',
  targetLink: /ConfigureFieldLayout\.jspa/,
  targetFallbackId: DEFAULT,
  add: (id) => [`AddIssueTypeToFieldConfigurationAssociation!default.jspa?id=${id}`, /AddIssueTypeToFieldConfigurationAssociation\.jspa/],
  edit: (id, issueTypeId) => [`ViewEditFieldLayoutSchemeEntity.jspa?id=${id}${issueTypeId ? `&issueTypeId=${issueTypeId}` : ''}`, /EditFieldLayoutSchemeEntity\.jspa/],
  remove: 'DeleteFieldLayoutSchemeEntity.jspa',
  targetField: 'fieldConfigurationId',
  optionOf: (wanted) => (String(wanted) === String(DEFAULT) ? '' : wanted),
};

export class FieldLayoutAdmin {
  readonly configurations: NamedAdmin;
  readonly schemes: NamedAdmin;
  /** The default field configuration's id on the admin pages. */
  private defaultPageId?: number;

  constructor(private readonly pages: AdminPages) {
    this.configurations = new NamedAdmin(pages, this.configurationKind());
    this.schemes = new NamedAdmin(pages, this.schemeKind());
  }

  private pageId(id: number): number {
    if (id !== DEFAULT) return id;
    if (this.defaultPageId === undefined) throw new Error('Jira didn\'t show the default field configuration in its list.');
    return this.defaultPageId;
  }

  private configurationKind(): NamedKind {
    return {
      what: 'field configuration',
      add: ['AddFieldConfiguration!default.jspa', /AddFieldConfiguration\.jspa/],
      page: (verb, id) => ({
        copy: [`CopyFieldLayout!default.jspa?id=${this.pageId(id)}`, /CopyFieldLayout\.jspa/],
        edit: [`EditFieldLayout!default.jspa?id=${this.pageId(id)}`, /EditFieldLayout\.jspa/],
        remove: [`DeleteFieldLayout!default.jspa?id=${this.pageId(id)}`, /DeleteFieldLayout\.jspa/],
      } as const)[verb] as [string, RegExp],
      fields: { name: 'fieldLayoutName', description: 'fieldLayoutDescription' },
      list: async () => (await listRows(this.pages, 'ViewFieldLayouts.jspa', 'field-configurations-table')).map((row) => {
        const id = idIn(row.links[0] ?? [], /ConfigureFieldLayout/);
        if (id === undefined) this.defaultPageId = idIn(row.links[2] ?? [], /CopyFieldLayout/);
        return { id: id ?? DEFAULT, ...nameAndDescription(row), usedBy: linkNames(row, 1) };
      }),
    };
  }

  private schemeKind(): NamedKind {
    return {
      what: 'field configuration scheme',
      add: ['AddFieldConfigurationScheme!default.jspa', /AddFieldConfigurationScheme\.jspa/],
      page: (verb, id) => ({
        copy: [`CopyFieldLayoutScheme!default.jspa?id=${id}`, /CopyFieldLayoutScheme\.jspa/],
        edit: [`EditFieldLayoutScheme!default.jspa?id=${id}`, /EditFieldLayoutScheme\.jspa/],
        remove: [`DeleteFieldLayoutScheme!default.jspa?id=${id}`, /DeleteFieldLayoutScheme\.jspa/],
      } as const)[verb] as [string, RegExp],
      fields: { name: 'fieldLayoutSchemeName', description: 'fieldLayoutSchemeDescription' },
      list: async () => (await listRows(this.pages, 'ViewFieldLayoutSchemes.jspa', 'field-configuration-schemes-table')).map((row) => ({
        id: Number(idIn(row.links[0] ?? [], /ConfigureFieldLayoutScheme/)),
        ...nameAndDescription(row),
        usedBy: linkNames(row, 1),
      })),
    };
  }

  /** A field's description and renderer in a configuration, as its edit pages show them. */
  async fieldText(configuration: Target, fieldId: string) {
    const layout = await this.configurations.require(configuration);
    const where = `id=${this.pageId(layout.id)}&fieldId=${encodeURIComponent(fieldId)}`;
    const item = await this.pages.form(`EditFieldLayoutItem!default.jspa?${where}`, /EditFieldLayoutItem\.jspa/, 'field description');
    const renderer = await this.pages.form(`EditFieldLayoutItemRenderer!default.jspa?${where}`, /EditFieldLayoutItemRendererConfirmation\.jspa/, 'field renderer');
    const offered = renderer.fields.find((field) => field.name === 'selectedRendererType')?.options?.map((option) => option.value);
    return { configuration: layout, fieldId, description: item.values.description ?? '', renderer: renderer.values.selectedRendererType, renderersOffered: offered ?? [] };
  }

  async setFieldText(configuration: Target, fieldId: string, text: FieldText) {
    const layout = await this.configurations.require(configuration);
    const where = `id=${this.pageId(layout.id)}&fieldId=${encodeURIComponent(fieldId)}`;
    if (text.description !== undefined) {
      await this.pages.fill(`EditFieldLayoutItem!default.jspa?${where}`, /EditFieldLayoutItem\.jspa/, { description: text.description }, `change the description of ${fieldId}`);
    }
    if (text.renderer !== undefined) {
      const form = await this.pages.form(`EditFieldLayoutItemRenderer!default.jspa?${where}`, /EditFieldLayoutItemRendererConfirmation\.jspa/, 'field renderer');
      if (!form.fields.some((field) => field.name === 'selectedRendererType')) throw new Error(`${fieldId} has no renderer to choose, or an app locks it.`);
      const value = optionValue(form, 'selectedRendererType', RENDERERS[text.renderer.toLowerCase()] ?? text.renderer, 'renderer');
      const confirm = await this.pages.step(form, { selectedRendererType: value }, /EditFieldLayoutItemRenderer\.jspa/, `ask to change the renderer of ${fieldId}`);
      await this.pages.submit(confirm, {}, `change the renderer of ${fieldId}`);
    }
    return { done: true, ...(await this.fieldText(layout.id, fieldId)) };
  }

  async getScheme(idOrName: Target) {
    const scheme = await this.schemes.require(idOrName);
    return { ...scheme, ...(await readMappings(this.pages, FIELD_CONFIGURATION_SCHEME_MAPPINGS, scheme.id)) };
  }

  async createScheme(values: { name: string; description?: string; copyFrom?: Target }, wanted: MappingWanted = {}) {
    const scheme = values.copyFrom === undefined ? await this.schemes.create(values) : await this.schemes.copy(values.copyFrom, values);
    if (wanted.default === undefined && !Object.keys(wanted.issueTypes ?? {}).length) return this.getScheme(scheme.id);
    return { ...scheme, ...(await this.setMappings(scheme.id, wanted)) };
  }

  async setMappings(idOrName: Target, wanted: MappingWanted, dryRun = false) {
    const scheme = await this.schemes.require(idOrName);
    return { scheme, ...(await setMappings(this.pages, FIELD_CONFIGURATION_SCHEME_MAPPINGS, scheme.id, wanted, dryRun)) };
  }
}
