import { asArray, asRecord } from '../../tools/context.js';
import { callConfigurationExport } from './client.js';
import { assignee, customFields, defined, list, named, text, type Names } from './values.js';

/*
 * The schemes and templates are read from the app's configuration export, which answers Jira system administrators
 * only. A scheme maps issue types to templates and is given to projects; "All Unmapped Projects" is the scheme for the
 * projects given none, and a template paired with "all other issue types" fills in for the types not paired. Template
 * values are given as stored, so a date such as {currentdate+7} is the expression the create screen works out.
 */

const ALL_OTHER_TYPES = '__ALL_UNMAPPED__';
const FALLBACK_SCHEME = /^all unmapped projects$/i;

type Entry = Record<string, unknown>;

interface Configuration {
  templates: Entry[];
  schemes: Entry[];
  pairs: Entry[];
  projectSchemes: Entry[];
  projects: Entry[];
  issueTypes: Names;
  fields: Names;
  versions: Names;
  components: Names;
}

const records = (value: unknown): Entry[] => asArray(value).map(asRecord);
const namesFrom = (value: unknown, idKey = 'id'): Names => new Map(records(value).map((entry) => [String(entry[idKey]), String(entry.name ?? '')]));
const nonEmpty = <T>(items: T[]) => (items.length ? items : undefined);

async function loadConfiguration(): Promise<Configuration> {
  const data = asRecord(await callConfigurationExport());
  return {
    templates: records(data.fieldDefaultTemplates), schemes: records(data.defaultSchemes), pairs: records(data.schemeTemplatePairs),
    projectSchemes: records(data.projectSchemes), projects: records(data.usedProjects), issueTypes: namesFrom(data.usedIssueTypes),
    fields: namesFrom(data.usedCustomFields, 'key'), versions: namesFrom(data.usedVersions), components: namesFrom(data.usedComponents),
  };
}

const project = (config: Configuration, id: unknown) => {
  const found = config.projects.find((entry) => String(entry.id) === String(id));
  return found ? defined({ id: text(found.id), key: text(found.key), name: text(found.name) }) : { id: text(id) };
};

const issueType = (config: Configuration, id: unknown) => {
  const key = String(id ?? '');
  if (key === ALL_OTHER_TYPES) return 'All other issue types';
  return config.issueTypes.has(key) ? `${config.issueTypes.get(key)} (${key})` : key;
};

const templateName = (config: Configuration, id: unknown) => text(config.templates.find((entry) => entry.id === id)?.templateName);

function shapeScheme(config: Configuration, scheme: Entry) {
  const pairs = config.pairs.filter((pair) => pair.scheme === scheme.id);
  return defined({
    id: scheme.id, name: text(scheme.schemeName), description: text(scheme.schemeDescription),
    forProjectsWithoutScheme: FALLBACK_SCHEME.test(String(scheme.schemeName ?? '')) ? true : undefined,
    projects: nonEmpty(config.projectSchemes.filter((entry) => entry.scheme === scheme.id).map((entry) => project(config, entry.projectId))),
    templates: nonEmpty(pairs.map((pair) => defined({
      issueType: issueType(config, pair.issueType), templateId: pair.template, template: templateName(config, pair.template),
    }))),
  });
}

/** The scheme a project is given, or the one for projects given none. */
function schemeFor(config: Configuration, projectKey: string) {
  const wanted = projectKey.toUpperCase();
  const found = config.projects.find((entry) => String(entry.key).toUpperCase() === wanted || String(entry.id) === projectKey);
  const given = found && config.projectSchemes.find((entry) => String(entry.projectId) === String(found.id));
  const scheme = config.schemes.find((entry) => (given ? entry.id === given.scheme : FALLBACK_SCHEME.test(String(entry.schemeName ?? ''))));
  const note = given ? undefined : `${projectKey} is given no scheme, so the scheme for projects without one applies${scheme ? '' : ', and there is none: nothing is filled in'}.`;
  return defined({ projectKey, scheme: scheme && shapeScheme(config, scheme), note });
}

export async function getSchemes(projectKey?: string) {
  const config = await loadConfiguration();
  if (projectKey) return schemeFor(config, projectKey);
  return { total: config.schemes.length, schemes: config.schemes.map((scheme) => shapeScheme(config, scheme)) };
}

function templateValues(config: Configuration, template: Entry) {
  const pick = (main: string, overflow: string) => (text(template[overflow]) ? template[overflow] : template[main]);
  const values = defined({
    summary: text(template.summary), description: text(template.description), environment: text(template.environment),
    dueDate: text(template.duedate), labels: list(template.labels),
    fixVersions: named(list(template.fixversions), config.versions), affectsVersions: named(list(template.versions), config.versions),
    components: named(list(template.components), config.components), assignee: assignee(template.assignee2),
    securityLevel: text(template.securityLevel), originalEstimate: text(template.originalEstimate),
    remainingEstimate: text(template.remainingEstimate),
    customFields: customFields(pick('fieldid', 'fieldid2'), pick('fieldvalue', 'fieldvalue2'), config.fields),
  });
  return Object.keys(values).length ? values : undefined;
}

function shapeTemplate(config: Configuration, template: Entry) {
  const usedBy = config.pairs.filter((pair) => pair.template === template.id).map((pair) => defined({
    scheme: text(config.schemes.find((scheme) => scheme.id === pair.scheme)?.schemeName) ?? pair.scheme,
    issueType: issueType(config, pair.issueType),
  }));
  return defined({
    id: template.id, name: text(template.templateName), description: text(template.templateDescription),
    usedBy: nonEmpty(usedBy), values: templateValues(config, template),
  });
}

export async function getTemplates(query?: string, templateId?: number) {
  const config = await loadConfiguration();
  const wanted = query?.toLowerCase();
  const templates = config.templates.filter((template) => (templateId === undefined || template.id === templateId)
    && (!wanted || String(template.templateName ?? '').toLowerCase().includes(wanted)));
  if (templateId !== undefined && !templates.length) throw new Error(`Default Values has no template ${templateId}. defaultvalues_getSchemes lists the templates each scheme uses.`);
  return { total: templates.length, templates: templates.map((template) => shapeTemplate(config, template)) };
}
