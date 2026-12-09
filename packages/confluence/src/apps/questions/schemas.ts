import { z } from 'zod';

export const MAX_RESULTS = 100;

const spaceKey = z.string().regex(/^~?[A-Za-z0-9_-]+$/, 'Expected a space key such as ENG');
const id = (what: string, from: string) => z.number().int().positive().describe(`The ${what}'s id, from ${from}`);
const username = z.string().min(1).max(255);
const limit = z.number().int().min(1).max(MAX_RESULTS).optional().describe(`Most results to return (default: the server page size, up to ${MAX_RESULTS})`);
const start = z.number().int().min(0).optional().describe('Results to skip, for the next page (default 0)');

export const QUESTION_FILTERS = ['recent', 'popular', 'unanswered', 'my', 'watched', 'answered_by'] as const;

export const questionsToolSchemas = {
  listQuestions: {
    filter: z.enum(QUESTION_FILTERS).optional().describe(
      'recent (default), popular, unanswered, my (asked by you, or by username), watched (in topics you watch) or answered_by (answered by you, or by username)'),
    spaceKey: spaceKey.optional().describe('Only questions in this space, e.g. "ENG"'),
    topicId: id('topic', 'questions_getTopics').optional().describe('Only questions with this topic, by its id from questions_getTopics'),
    username: username.optional().describe('For my and answered_by: whose questions, by username, instead of yours'),
    limit,
    start,
  },
  searchQuestions: {
    query: z.string().min(1).max(500).describe('Words to look for in questions and their answers'),
    spaceKey: spaceKey.optional().describe('Only questions in this space, e.g. "ENG"'),
    limit,
    start,
  },
  getQuestion: {
    questionId: id('question', 'questions_listQuestions or questions_searchQuestions'),
  },
  getAnswers: {
    questionId: id('question', 'questions_listQuestions').optional().describe('A question whose answers to page through'),
    username: username.optional().describe('Instead of questionId: the answers this user wrote, by username'),
    limit,
    start,
  },
  getTopics: {
    name: z.string().min(1).max(255).optional().describe('Instead of a list: the one topic with exactly this name'),
    featured: z.boolean().optional().describe('Only the topics an administrator featured (default false)'),
    limit,
    start,
  },
  getTopic: {
    topicId: id('topic', 'questions_getTopics'),
  },
  getExperts: {
    weeks: z.number().int().min(1).max(520).optional().describe('Rank by reputation earned in the last this many weeks (default: all time)'),
    topicId: id('topic', 'questions_getTopics').optional().describe('Instead: the experts in this topic, over all time'),
    limit,
  },
};
