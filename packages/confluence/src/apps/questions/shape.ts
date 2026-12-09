import { asArray, asRecord } from '../../tools/context.js';
import { defined, isoTime, people, person, scalar, text } from '../shape.js';

/*
 * Questions for Confluence answers its DTOs as Jackson writes their getters. Each shape keeps the content and who wrote
 * it: a person's email address, phone, position, department, location and avatar, the "friendly" dates and the ids
 * repeated as strings are left out.
 */

const QUESTION_TEXT = 5000;
const ANSWER_TEXT = 3000;
const COMMENT_TEXT = 1000;
const MAX_WATCHERS = 50;

const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
const bodyText = (value: unknown, max: number) => text(asRecord(value).content, max);
const onlyTrue = (value: unknown) => (value === true ? true : undefined);

function votes(value: unknown) {
  const tally = asRecord(value);
  return defined({ up: count(tally.up), down: count(tally.down) });
}

const topicNames = (value: unknown): string[] =>
  asArray(value).map((topic) => scalar(asRecord(topic).name)).filter((name): name is string => typeof name === 'string' && name !== '');

export const comment = (value: unknown) => {
  const entry = asRecord(value);
  return defined({ id: entry.id, author: person(entry.author), commented: isoTime(entry.dateCommented), body: bodyText(entry.body, COMMENT_TEXT) });
};

/** A question as lists give it: who asked, where, when, how many answers, and whether one was accepted. */
export function questionSummary(value: unknown) {
  const question = asRecord(value);
  return defined({
    id: question.id,
    title: scalar(question.title),
    space: scalar(asRecord(question.space).spaceKey),
    author: person(question.author),
    asked: isoTime(question.dateAsked),
    answers: count(question.answersCount),
    acceptedAnswerId: count(question.acceptedAnswerId),
    votes: votes(question.votes),
    topics: topicNames(question.topics),
    trashed: onlyTrue(question.trashed),
    url: scalar(question.url),
  });
}

/** An answer with its votes and comments; a user's answers also name their question. */
export function answer(value: unknown) {
  const entry = asRecord(value);
  const question = asRecord(entry.question);
  return defined({
    id: entry.id,
    questionId: count(entry.questionId),
    question: scalar(question.title),
    author: person(entry.author),
    answered: isoTime(entry.dateAnswered),
    accepted: onlyTrue(entry.accepted),
    acceptedAt: isoTime(entry.dateAccepted),
    votes: votes(entry.votes),
    body: bodyText(entry.body, ANSWER_TEXT),
    comments: asArray(entry.comments).map(comment),
    url: scalar(entry.url),
  });
}

/** A question in full: its text and comments, and every answer with its own. */
export function questionDetail(value: unknown) {
  const question = asRecord(value);
  return defined({
    ...questionSummary(question),
    body: bodyText(question.body, QUESTION_TEXT),
    comments: asArray(question.comments).map(comment),
    answerList: asArray(question.answers).map(answer),
  });
}

/** A topic, from a topic or from the list's topic info, which adds its question count and latest question. */
export function topic(value: unknown) {
  const entry = asRecord(value);
  const item = entry.topic ? asRecord(entry.topic) : entry;
  return defined({
    id: item.id,
    name: scalar(item.name),
    description: text(item.description, COMMENT_TEXT),
    featured: onlyTrue(item.featured ?? entry.featured),
    questions: count(entry.questionsCount),
    latestQuestion: scalar(entry.latestQuestionTitle),
    url: scalar(item.url),
  });
}

/** A topic with how many questions and answers it has and who watches it. */
export function topicStatistics(value: unknown) {
  const stats = asRecord(value);
  const watchers = people(stats.watchers);
  return defined({
    ...topic(stats.topic),
    questions: count(stats.questionsCount),
    answers: count(stats.answersCount),
    watchers: count(stats.totalWatchersCount),
    watchedBy: watchers.slice(0, MAX_WATCHERS),
  });
}

export const expert = (value: unknown) => {
  const entry = asRecord(value);
  return defined({ person: person(entry.expert), reputation: count(entry.reputation) });
};

/** The leading expert in full: answers, accepted answers, the topics they answer most, and their latest questions. */
export function topExpert(value: unknown) {
  const entry = asRecord(value);
  if (!entry.expert) return undefined;
  return defined({
    ...expert(entry),
    answers: count(entry.answerCount),
    acceptedAnswers: count(entry.acceptedAnswerCount),
    mostAnsweredTopics: topicNames(entry.mostAnsweredTopics),
    latestQuestionAsked: scalar(asRecord(entry.mostRecentQuestionAsked).title),
    latestQuestionAnswered: scalar(asRecord(entry.mostRecentQuestionAnswered).title),
  });
}
