import { asArray, asRecord } from '../../tools/context.js';
import { callJmwe } from './client.js';
import { configurationArgs } from './shape.js';

/*
 * JMWE's own "Workflow extensions" page renders server-side, and its /workflows routes answer with every
 * workflow and only its transitions. The one REST route that lists the extensions on workflows is the
 * configuration export; javap -c on it found nothing that saves or changes anything.
 */

type Extension = Record<string, unknown>;

async function exportedExtensions(): Promise<Extension[]> {
  const exported = await callJmwe({ method: 'GET', url: '/configurations/export' }, 'JMWE\'s configuration export');
  return asArray(asRecord(exported).workflowExtensions).map(asRecord);
}

const projectsOf = (extensions: Extension[]) => [...new Set(extensions.flatMap((extension) => asArray(extension.projects)))];

function groupBy<K>(extensions: Extension[], key: (extension: Extension) => K): Map<K, Extension[]> {
  const groups = new Map<K, Extension[]>();
  for (const extension of extensions) groups.set(key(extension), [...(groups.get(key(extension)) ?? []), extension]);
  return groups;
}

function countByType(extensions: Extension[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { extensionType } of extensions) counts[String(extensionType)] = (counts[String(extensionType)] ?? 0) + 1;
  return counts;
}

/** The workflows with JMWE extensions, the projects that use each, and how many extensions of each type. */
function summarize(extensions: Extension[]) {
  return [...groupBy(extensions, (extension) => String(extension.workflowName))].map(([workflowName, mine]) => ({
    workflowName, projects: projectsOf(mine), extensions: countByType(mine),
  }));
}

const describeExtension = ({ extensionType, extensionName, disabled, configuration }: Extension) => ({
  extensionType, extensionName, disabled,
  args: typeof configuration === 'string' ? configurationArgs(configuration) : {},
});

/** One workflow's JMWE extensions, by transition. */
function detail(workflowName: string, extensions: Extension[]) {
  const mine = extensions.filter((extension) => extension.workflowName === workflowName);
  if (mine.length === 0) {
    throw new Error(`No workflow named "${workflowName}" has JMWE extensions. Leave out workflowName to list the workflows that do.`);
  }
  const transitions = [...groupBy(mine, (extension) => extension.transitionId)].map(([transitionId, onTransition]) => ({
    transitionId, transitionName: onTransition[0].transitionName, extensions: onTransition.map(describeExtension),
  }));
  return { workflowName, projects: projectsOf(mine), transitions };
}

export async function getWorkflowExtensions(workflowName?: string) {
  const extensions = await exportedExtensions();
  return workflowName === undefined ? summarize(extensions) : detail(workflowName, extensions);
}
