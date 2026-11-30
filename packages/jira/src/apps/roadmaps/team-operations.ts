import { MyselfService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { userKeyFor } from '../user-key.js';
import { callRoadmaps, listByIds, scanList, TEAMS_API } from './client.js';
import { defined, findByTitle, idOf, isoTime, listIfAny, partialNote, type ListQuery } from './operations.js';

/*
 * A team answers without its members. Members are resources, each one person's place in one team with their weekly
 * hours, join and leave dates and periods of other availability, and the resource list can't be filtered, so it is
 * searched. People come from /person/simple (name and Jira user) or /person/{id}, which adds absences. A person's
 * Jira user has jiraUserId, the user key, and jiraUsername.
 */

type Bean = Record<string, unknown>;

const describeTeam = (team: Bean) => defined({ id: team.id, title: team.title, shared: team.shareable });

export async function getTeams(query: ListQuery) {
  const { items, ...rest } = await findByTitle(TEAMS_API, '/team', 'teams', query);
  return { teams: items.map(asRecord).map(describeTeam), ...rest };
}

const personIdOf = (resource: Bean) => idOf(resource.person);

/** The team memberships that pass the filter, from the whole list. */
async function findResources(keep: (resource: Bean) => boolean) {
  const { items, complete } = await scanList(TEAMS_API, '/resource', 'The team members');
  return { resources: items.map(asRecord).filter(keep), note: complete ? undefined : partialNote(items.length, 'team members') };
}

const describeAvailability = (value: unknown) => {
  const period = asRecord(value);
  return defined({ title: period.title, from: isoTime(period.start), to: isoTime(period.end), weeklyHours: period.weeklyHours });
};

const membership = (resource: Bean) => defined({
  weeklyHours: resource.weeklyHours,
  joined: isoTime(resource.joinDate),
  left: isoTime(resource.leaveDate),
  availability: listIfAny(asArray(resource.availability).map(describeAvailability)),
});

const isCurrent = (resource: Bean, now: number) =>
  !(typeof resource.joinDate === 'number' && resource.joinDate > now) && !(typeof resource.leaveDate === 'number' && resource.leaveDate < now);

/** The weekly hours of the members who are in the team today, of those whose hours are set. */
function currentWeeklyHours(resources: Bean[]) {
  const now = Date.now();
  const hours = resources.filter((resource) => isCurrent(resource, now)).map((resource) => resource.weeklyHours);
  return hours.some((value) => typeof value === 'number')
    ? hours.reduce<number>((total, value) => total + (typeof value === 'number' ? value : 0), 0)
    : undefined;
}

const describePerson = (person: Bean) => {
  const user = asRecord(person.jiraUser);
  return defined({ name: person.title ?? user.title, username: user.jiraUsername, userKey: user.jiraUserId });
};

async function peopleById(ids: number[]) {
  const people = await listByIds(TEAMS_API, '/person/simple', ids, 'The team members');
  return new Map(people.map(asRecord).map((person) => [Number(person.id), person]));
}

/** A team with its members, their hours and availability. */
export async function getTeam(teamId: number) {
  const team = asRecord(await callRoadmaps(TEAMS_API, { method: 'GET', url: '/team/{id}', path: { id: teamId } }, `Team ${teamId}`));
  const { resources, note } = await findResources((resource) => Number(resource.teamId) === teamId);
  const people = await peopleById(resources.map(personIdOf));
  const members = resources.map((resource) => defined({
    personId: personIdOf(resource), ...describePerson(people.get(personIdOf(resource)) ?? {}), ...membership(resource),
  }));
  return defined({ ...describeTeam(team), currentWeeklyHours: currentWeeklyHours(resources), members, note });
}

/**
 * The names a Jira user may be found by: the one given and its user key, or your user key and username. The people
 * list gives a person's Jira user by user key only, so a username is looked up.
 */
async function namesToFind(user?: string): Promise<string[]> {
  if (user) return [...new Set([user, await userKeyFor(user)].map((name) => name.toLowerCase()))];
  const myself = asRecord(await MyselfService.getUser());
  return [myself.key, myself.name].filter((name): name is string => typeof name === 'string').map((name) => name.toLowerCase());
}

async function personIdOfUser(user?: string) {
  const names = await namesToFind(user);
  const { items, complete } = await scanList(TEAMS_API, '/person/simple', 'The people');
  const found = items.map(asRecord).find((person) => {
    const jiraUser = asRecord(person.jiraUser);
    return [jiraUser.jiraUserId, jiraUser.jiraUsername].some((name) => typeof name === 'string' && names.includes(name.toLowerCase()));
  });
  if (found) return idOf(found);
  const who = user ? `"${user}"` : 'You';
  throw new Error(`${who} ${user ? 'is' : 'are'} not a member of any Advanced Roadmaps team${complete ? '' : ' in the people searched'}.`);
}

async function teamTitles(ids: number[]) {
  const teams = ids.length ? await listByIds(TEAMS_API, '/team', ids, 'The teams') : [];
  return new Map(teams.map(asRecord).map((team) => [Number(team.id), team.title]));
}

const describeAbsence = (value: unknown) => {
  const absence = asRecord(value);
  return defined({ title: absence.title, from: isoTime(absence.start), to: isoTime(absence.end) });
};

/** A person's absences and teams, with their hours and availability in each; yours by default. */
export async function getPerson({ personId, user }: { personId?: number; user?: string }) {
  const id = personId ?? await personIdOfUser(user);
  const person = asRecord(await callRoadmaps(TEAMS_API, { method: 'GET', url: '/person/{id}', path: { id } }, `Person ${id}`));
  const { resources, note } = await findResources((resource) => personIdOf(resource) === id);
  const titles = await teamTitles(resources.map((resource) => Number(resource.teamId)));
  return defined({
    personId: id,
    ...describePerson(person),
    availableFrom: isoTime(person.startDate),
    availableUntil: isoTime(person.endDate),
    absences: asArray(person.absences).map(describeAbsence),
    teams: resources.map((resource) => defined({ teamId: resource.teamId, team: titles.get(Number(resource.teamId)), ...membership(resource) })),
    note,
  });
}
