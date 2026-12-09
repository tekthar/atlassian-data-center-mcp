import { asArray, asRecord } from '../../tools/context.js';
import { callQuestions } from './client.js';
import { MAX_RESULTS } from './schemas.js';
import { answer, expert, questionDetail, questionSummary, topExpert, topic, topicStatistics } from './shape.js';

export interface Paging {
  limit?: number;
  start?: number;
}

export interface QuestionListRequest extends Paging {
  filter?: string;
  spaceKey?: string;
  topicId?: number;
  username?: string;
}

const pageOf = ({ limit, start }: Paging, pageSize: number) => ({ limit: Math.min(limit ?? pageSize, MAX_RESULTS), start: start ?? 0 });

/** Questions by filter, space, topic or person; Questions answers a page without a total. */
export async function listQuestions(request: QuestionListRequest, pageSize: number) {
  const page = pageOf(request, pageSize);
  const filter = request.filter ?? 'recent';
  const questions = await callQuestions({
    method: 'GET', url: '/questions',
    query: { ...page, filter, spaceKey: request.spaceKey, topicId: request.topicId, username: request.username },
  }, 'The question list');
  const list = asArray(questions).map(questionSummary);
  return { filter, start: page.start, questions: list, more: list.length === page.limit || undefined };
}

/** Questions found by Questions' own search, which also matches their answers and expands the words it was given. */
export async function searchQuestions(request: Paging & { query: string; spaceKey?: string }, pageSize: number) {
  const page = pageOf(request, pageSize);
  const found = asRecord(await callQuestions({
    method: 'GET', url: '/search',
    query: { type: 'question', query: request.query, spaceKey: request.spaceKey, highlightMatches: false, ...page },
  }, 'The question search'));
  const search = asRecord(found.search);
  return {
    query: request.query,
    searchedFor: search.expandedQuery !== request.query ? search.expandedQuery : undefined,
    start: page.start,
    questions: asArray(found.results).map(questionSummary),
    more: found.lastPage === false || undefined,
  };
}

export async function getQuestion(questionId: number) {
  return questionDetail(await callQuestions({ method: 'GET', url: `/questions/${questionId}` }, `Question ${questionId}`));
}

/** A question's answers a page at a time, or the answers one person wrote. */
export async function getAnswers(request: Paging & { questionId?: number; username?: string }, pageSize: number) {
  const { questionId, username } = request;
  if ((questionId === undefined) === (username === undefined)) throw new Error('Give either questionId or username, not both.');
  const page = pageOf(request, pageSize);
  const answers = questionId !== undefined
    ? await callQuestions({ method: 'GET', url: `/questions/${questionId}/answers`, query: page }, `Question ${questionId}`)
    : await callQuestions({ method: 'GET', url: '/answers', query: { ...page, username } }, `User ${username}`);
  const list = asArray(answers).map(answer);
  return { questionId, username, start: page.start, answers: list, more: list.length === page.limit || undefined };
}

/** Topics with how many questions each has and its latest one, or the one topic with a given name. */
export async function getTopics(request: Paging & { name?: string; featured?: boolean }, pageSize: number) {
  if (request.name !== undefined) {
    return { topics: [topic(await callQuestions({ method: 'GET', url: '/topic/search', query: { name: request.name } }, `Topic "${request.name}"`))] };
  }
  const page = pageOf(request, pageSize);
  const topics = await callQuestions({
    method: 'GET', url: '/topic',
    query: { ...page, isFeatured: request.featured ?? false, loadQuestionsCount: true, loadLatestQuestionTitle: true, loadAvatar: false },
  }, 'The topic list');
  const list = asArray(topics).map(topic);
  return { start: page.start, topics: list, more: list.length === page.limit || undefined };
}

export async function getTopic(topicId: number) {
  return topicStatistics(await callQuestions({ method: 'GET', url: `/topic/${topicId}/stats` }, `Topic ${topicId}`));
}

/** The people with the most reputation, over all time or recent weeks, or in one topic. */
export async function getExperts(request: { weeks?: number; topicId?: number; limit?: number }, pageSize: number) {
  const limit = Math.min(request.limit ?? pageSize, MAX_RESULTS);
  if (request.topicId !== undefined) {
    const experts = await callQuestions({ method: 'GET', url: '/experts', query: { topicId: request.topicId } }, `Topic ${request.topicId}`);
    return { topicId: request.topicId, experts: asArray(experts).slice(0, limit).map(expert) };
  }
  const period = request.weeks === undefined ? 'alltime' : String(request.weeks);
  const ranked = asRecord(await callQuestions({ method: 'GET', url: `/experts/period/${period}`, query: { limit } }, 'The expert list'));
  return { period: request.weeks === undefined ? 'all time' : `last ${request.weeks} weeks`, experts: asArray(ranked.list).map(expert), top: topExpert(ranked.topExpert) };
}
