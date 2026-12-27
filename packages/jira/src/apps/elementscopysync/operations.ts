import { asArray, asRecord } from '../../tools/context.js';
import { readConfiguration, requireAdministrator } from './client.js';
import { shapeConfluenceDataPanel, shapeDataPanel, shapeFieldMapping, shapePageMapping } from './config-shape.js';
import { loadNames, type Names } from './jira-names.js';
import { shapeOperation } from './operation-shape.js';
import { nameMatches } from './shape.js';
import { shapeSynchronisation } from './sync-shape.js';

/*
 * Each tool first checks that the caller is a Jira administrator, then reads the lists the app's administration pages
 * read, and names Jira's ids from Jira's own lists.
 */

const list = async (url: string) => asArray(await readConfiguration(url));
const namesById = (entries: unknown[], key = 'name') =>
  new Map(entries.map(asRecord).filter((entry) => entry.id !== undefined).map((entry) => [String(entry.id), String(entry[key] ?? entry.id)]));

export async function getOperations(query?: string) {
  await requireAdministrator();
  const [operations, names] = await Promise.all([list('/operations'), loadNames(['projects', 'issueTypes', 'linkTypes', 'fields'])]);
  const shown = operations.filter(nameMatches(query, 'name'));
  return { total: shown.length, operations: shown.map((entry) => shapeOperation(entry, names)) };
}

export async function getOperation(operationId: number) {
  await requireAdministrator();
  const missing = `Elements Copy & Sync has no operation ${operationId}. elementscopysync_getOperations lists them.`;
  const [value, fieldMappings, pageMappings, names] = await Promise.all([
    readConfiguration(`/operations/${operationId}`, missing), list('/mappings/jira'), list('/mappings/confluence'),
    loadNames(['projects', 'issueTypes', 'linkTypes', 'fields']),
  ]);
  const operation = asRecord(value);
  const confluence = operation.targetType === 'CONFLUENCE';
  const mappingId = asRecord(confluence ? operation.confluenceTarget : operation.jiraTarget).mappingId;
  const mapping = (confluence ? pageMappings : fieldMappings).map(asRecord).find((entry) => entry.id === mappingId);
  const shaped = shapeOperation(operation, names, true);
  if (!mapping) return shaped;
  return { ...shaped, mapping: confluence ? shapePageMapping(mapping, names) : shapeFieldMapping(mapping, names) };
}

export async function getSynchronisations(query?: string) {
  await requireAdministrator();
  const [synchronisations, mappings, names] = await Promise.all([list('/synchronisations'), list('/mappings/jira'), loadNames(['linkTypes'])]);
  const shown = synchronisations.filter(nameMatches(query, 'name'));
  const mappingNames: Names = namesById(mappings);
  return { total: shown.length, synchronisations: shown.map((entry) => shapeSynchronisation(entry, names, mappingNames)) };
}

export async function getFieldMappings(mappingId?: number, kind?: 'jira' | 'confluence') {
  await requireAdministrator();
  const [jira, confluence, names] = await Promise.all([
    kind === 'confluence' ? [] : list('/mappings/jira'), kind === 'jira' ? [] : list('/mappings/confluence'), loadNames(['fields']),
  ]);
  const wanted = (entry: unknown) => mappingId === undefined || asRecord(entry).id === mappingId;
  const fieldMappings = jira.filter(wanted).map((entry) => shapeFieldMapping(entry, names));
  const pageMappings = confluence.filter(wanted).map((entry) => shapePageMapping(entry, names));
  return { fieldMappings, pageMappings };
}

export async function getDataPanels() {
  await requireAdministrator();
  const [panels, confluencePanels, operations, names] = await Promise.all([
    list('/datapanels'), list('/confluencedatapanels'), list('/operations'), loadNames(['projects', 'linkTypes', 'fields']),
  ]);
  const operationNames = namesById(operations);
  return {
    dataPanels: panels.map((entry) => shapeDataPanel(entry, names, operationNames)),
    confluenceDataPanels: confluencePanels.map((entry) => shapeConfluenceDataPanel(entry, names)),
  };
}
