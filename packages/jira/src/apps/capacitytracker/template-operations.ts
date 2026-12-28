import { asArray, asRecord } from '../../tools/context.js';
import { requireJiraAdministrator } from '../admin-access.js';
import { displayNames, type People } from '../people.js';
import { callCapacityTracker } from './client.js';
import { nameMatches } from './report-operations.js';
import { amount, authorRefs, authorsOf, defined, named, text, texts } from './shape.js';

/*
 * GET /global-template lists the capacity templates, without their people, and GET /global-template/{id} gives one
 * with each person's role, capacity per day and working days, keyed by user key. The app checks its own permission to
 * manage templates only when an administrator turns its permission checks on, and a template names people from across
 * Jira, so the tools read templates for Jira administrators only, and name people by display name. A person's own
 * working week days and days off are left out; only whether they follow the team's days is said.
 */
type Json = Record<string, unknown>;

export const NOT_ADMIN = 'Capacity Tracker\'s templates are read for Jira administrators only, as they set the '
  + 'capacity of people from across Jira.';

const WORKING_DAYS = new Map([['Default', 'the team\'s'], ['CustomWeekDays', 'own week days'],
  ['CustomDays', 'own days']]);

async function templateList(): Promise<Json[]> {
  await requireJiraAdministrator(NOT_ADMIN);
  return asArray(await callCapacityTracker('/global-template', {}, 'Capacity Tracker\'s templates')).map(asRecord);
}

const summaryOf = (template: Json, people: People) =>
  defined({ id: text(template.templateId, 60), name: text(template.name), ...authorsOf(template, people) });

/** The templates as the app lists them, optionally only those whose name contains some text. */
export async function listTemplates({ name }: { name?: string }) {
  const templates = (await templateList()).filter((template) => nameMatches(template, name));
  const people = await displayNames(templates.flatMap(authorRefs));
  return { total: templates.length, templates: templates.map((template) => summaryOf(template, people)) };
}

function personOf(setting: unknown, person: string) {
  const typed = asRecord(setting);
  return defined({
    person, role: text(typed.role, 100), capacityPerDay: amount(typed.capacityPerDay),
    workingDays: named(WORKING_DAYS, asRecord(typed.workingDaySettings).settingsType),
  });
}

/** One template listed for the caller, with its people by display name. */
export async function getTemplate({ templateId }: { templateId: string }) {
  const wanted = templateId.toLowerCase();
  const listed = (await templateList()).some((template) => text(template.templateId, 60)?.toLowerCase() === wanted);
  if (!listed) {
    throw new Error(`Template ${templateId} was not found. Find templates with capacitytracker_listTemplates.`);
  }
  const template = asRecord(await callCapacityTracker('/global-template/{templateId}', { path: { templateId } },
    `Template ${templateId}`));
  const settings = Object.entries(asRecord(template.userSettings));
  const people = await displayNames([...settings.map(([ref]) => ref), ...authorRefs(template)]);
  const shown = settings.flatMap(([ref, setting]) => {
    const person = people.get(ref);
    return person ? [personOf(setting, person)] : [];
  });
  return defined({
    ...summaryOf(template, people), defaultCapacity: amount(template.defaultCapacity),
    roles: texts(template.roles, 100), people: shown, peopleHidden: settings.length - shown.length || undefined,
  });
}
