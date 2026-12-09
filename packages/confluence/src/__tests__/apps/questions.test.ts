import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { QUESTIONS_CATALOG } from '../../apps/questions/catalog.js';
import { registerQuestionsReadTools } from '../../apps/questions/read-tools.js';

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  query?: Record<string, unknown>;
}

const BASE = '/rest/questions/1.0';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (!(options.url in routes)) throw new Error(`Unexpected request to ${options.url}`);
    const response = routes[options.url];
    if (response instanceof Error) throw response;
    return response;
  });
}

const sent = () => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).map((options) => [options.method, options.url, options.query]);
const failure = (status: number, statusText: string) => Object.assign(new Error(statusText), { status, statusText });

function setup() {
  const recorder = createRecordingRegistrar();
  registerQuestionsReadTools(recorder.registrar, { instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const anna = { key: 'k1', name: 'anna', fullName: 'Anna Smith', email: 'anna@example.com', phone: '555-0100', department: 'R&D', avatarDownloadPath: '/a.png' };
const bob = { key: 'k2', name: 'bob', fullName: 'Bob Jones', email: 'bob@example.com' };
const votes = { up: 3, down: 1, total: 2, upVoted: false, downVoted: false };

const question = {
  id: 42, title: 'How do I deploy?', body: { content: '<p>Steps <b>please</b></p>', bodyFormat: 'VIEW' }, url: '/questions/42',
  author: anna, dateAsked: Date.parse('2026-11-20T10:00:00Z'), friendlyDateAsked: '3 weeks ago', answersCount: 2, acceptedAnswerId: 7,
  votes, topics: [{ id: 5, name: 'deploy', idAsString: '5' }], space: { spaceKey: 'ENG', spaceName: 'Engineering' }, trashed: false, idAsString: '42',
};

const answer = {
  id: 7, questionId: 42, body: { content: '<p>Run the <i>pipeline</i></p>' }, author: bob, dateAnswered: '2026-11-21T09:00:00Z',
  votes: { up: 4, down: 0 }, accepted: true, dateAccepted: Date.parse('2026-11-22T00:00:00Z'),
  comments: [{ id: 9, parentId: 7, questionId: 42, body: { content: 'Thanks' }, rawBody: 'Thanks', author: anna, dateCommented: Date.parse('2026-11-22T01:00:00Z') }],
  space: { spaceKey: 'ENG' }, url: '/questions/42#answer-7',
};

const summary = {
  id: 42, title: 'How do I deploy?', space: 'ENG', author: 'Anna Smith (anna)', asked: '2026-11-20T10:00:00.000Z', answers: 2, acceptedAnswerId: 7,
  votes: { up: 3, down: 1 }, topics: ['deploy'], url: '/questions/42',
};

const shapedAnswer = {
  id: 7, questionId: 42, author: 'Bob Jones (bob)', answered: '2026-11-21T09:00:00Z', accepted: true, acceptedAt: '2026-11-22T00:00:00.000Z',
  votes: { up: 4, down: 0 }, body: 'Run the pipeline', comments: [{ id: 9, author: 'Anna Smith (anna)', commented: '2026-11-22T01:00:00.000Z', body: 'Thanks' }],
  url: '/questions/42#answer-7',
};

describe('Questions for Confluence tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(QUESTIONS_CATALOG.tools).sort());
    expect(Object.values(QUESTIONS_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(QUESTIONS_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('lists questions by filter, space, topic and person, and leaves out email addresses and phone numbers', async () => {
    routeRequests({ [`${BASE}/questions`]: [question] });
    const tools = setup();

    const result = await tools.callJson('questions_listQuestions', { filter: 'answered_by', spaceKey: 'ENG', topicId: 5, username: 'bob', limit: 1, start: 10 });
    await tools.callJson('questions_listQuestions', {});

    expect(sent()).toEqual([
      ['GET', `${BASE}/questions`, { limit: 1, start: 10, filter: 'answered_by', spaceKey: 'ENG', topicId: 5, username: 'bob' }],
      ['GET', `${BASE}/questions`, { limit: 25, start: 0, filter: 'recent', spaceKey: undefined, topicId: undefined, username: undefined }],
    ]);
    expect(result.data).toEqual({ filter: 'answered_by', start: 10, questions: [summary], more: true });
    expect(JSON.stringify(result.data)).not.toMatch(/example\.com|555-0100|R&D/);
  });

  it('searches questions, saying what Questions expanded the words to and whether more pages follow', async () => {
    routeRequests({ [`${BASE}/search`]: { search: { limit: 25, query: 'deploy', expandedQuery: 'deploy OR deployment' }, results: [question], lastPage: false } });

    const result = await setup().callJson('questions_searchQuestions', { query: 'deploy', spaceKey: 'ENG' });

    expect(sent()).toEqual([['GET', `${BASE}/search`, { type: 'question', query: 'deploy', spaceKey: 'ENG', highlightMatches: false, limit: 25, start: 0 }]]);
    expect(result.data).toEqual({ query: 'deploy', searchedFor: 'deploy OR deployment', start: 0, questions: [summary], more: true });
  });

  it('reads a question in full, with its text, comments and every answer as plain text', async () => {
    routeRequests({ [`${BASE}/questions/42`]: { ...question, comments: [{ id: 8, body: { content: '<p>Which <b>env</b>?</p>' }, author: bob, dateCommented: '2026-11-20T11:00:00Z' }], answers: [answer] } });

    const result = await setup().callJson('questions_getQuestion', { questionId: 42 });

    expect(result.data).toEqual({
      ...summary, body: 'Steps please', comments: [{ id: 8, author: 'Bob Jones (bob)', commented: '2026-11-20T11:00:00Z', body: 'Which env?' }], answerList: [shapedAnswer],
    });
  });

  it('pages through a question\'s answers, or one person\'s answers with the question each answers', async () => {
    routeRequests({ [`${BASE}/questions/42/answers`]: [answer], [`${BASE}/answers`]: [{ ...answer, question: { id: 42, title: 'How do I deploy?' } }] });
    const tools = setup();

    const forQuestion = await tools.callJson('questions_getAnswers', { questionId: 42, limit: 5 });
    const byPerson = await tools.callJson('questions_getAnswers', { username: 'bob' });
    const both = await tools.callJson('questions_getAnswers', { questionId: 42, username: 'bob' });
    const neither = await tools.callJson('questions_getAnswers', {});

    expect(sent()).toEqual([
      ['GET', `${BASE}/questions/42/answers`, { limit: 5, start: 0 }],
      ['GET', `${BASE}/answers`, { limit: 25, start: 0, username: 'bob' }],
    ]);
    expect(forQuestion.data).toEqual({ questionId: 42, start: 0, answers: [shapedAnswer] });
    expect(byPerson.data).toEqual({ username: 'bob', start: 0, answers: [{ ...shapedAnswer, question: 'How do I deploy?' }] });
    expect(both.error).toContain('Give either questionId or username');
    expect(neither.error).toContain('Give either questionId or username');
  });

  it('lists topics with their question counts, or finds one by name', async () => {
    routeRequests({
      [`${BASE}/topic`]: [{ topic: { id: 5, name: 'deploy', description: '<p>Shipping</p>', avatarDownloadPath: '/t.png' }, questionsCount: 12, latestQuestionTitle: 'How do I deploy?', featured: true }],
      [`${BASE}/topic/search`]: { id: 5, name: 'deploy', featured: false, watching: true, url: '/topics/5' },
    });
    const tools = setup();

    const list = await tools.callJson('questions_getTopics', { featured: true });
    const named = await tools.callJson('questions_getTopics', { name: 'deploy' });

    expect(sent()).toEqual([
      ['GET', `${BASE}/topic`, { limit: 25, start: 0, isFeatured: true, loadQuestionsCount: true, loadLatestQuestionTitle: true, loadAvatar: false }],
      ['GET', `${BASE}/topic/search`, { name: 'deploy' }],
    ]);
    expect(list.data).toEqual({ start: 0, topics: [{ id: 5, name: 'deploy', description: 'Shipping', featured: true, questions: 12, latestQuestion: 'How do I deploy?' }] });
    expect(named.data).toEqual({ topics: [{ id: 5, name: 'deploy', url: '/topics/5' }] });
  });

  it('reads a topic\'s statistics and who watches it', async () => {
    routeRequests({ [`${BASE}/topic/5/stats`]: { topic: { id: 5, name: 'deploy' }, questionsCount: 12, answersCount: 30, totalWatchersCount: 2, watchers: [anna, bob] } });

    const result = await setup().callJson('questions_getTopic', { topicId: 5 });

    expect(result.data).toEqual({ id: 5, name: 'deploy', questions: 12, answers: 30, watchers: 2, watchedBy: ['Anna Smith (anna)', 'Bob Jones (bob)'] });
  });

  it('ranks experts over a period with the leader in full, or within one topic', async () => {
    routeRequests({
      [`${BASE}/experts/period/alltime`]: { list: [{ expert: bob, reputation: 120 }], topExpert: {
        expert: bob, reputation: 120, answerCount: 40, acceptedAnswerCount: 12, mostAnsweredTopics: [{ id: 5, name: 'deploy' }],
        mostRecentQuestionAsked: { id: 1, title: 'Why?' }, mostRecentQuestionAnswered: question,
      } },
      [`${BASE}/experts/period/4`]: { list: [] },
      [`${BASE}/experts`]: [{ expert: anna, reputation: 9 }, { expert: bob, reputation: 3 }],
    });
    const tools = setup();

    const allTime = await tools.callJson('questions_getExperts', {});
    const recent = await tools.callJson('questions_getExperts', { weeks: 4, limit: 3 });
    const inTopic = await tools.callJson('questions_getExperts', { topicId: 5, limit: 1 });

    expect(sent()).toEqual([
      ['GET', `${BASE}/experts/period/alltime`, { limit: 25 }],
      ['GET', `${BASE}/experts/period/4`, { limit: 3 }],
      ['GET', `${BASE}/experts`, { topicId: 5 }],
    ]);
    expect(allTime.data).toEqual({
      period: 'all time',
      experts: [{ person: 'Bob Jones (bob)', reputation: 120 }],
      top: { person: 'Bob Jones (bob)', reputation: 120, answers: 40, acceptedAnswers: 12, mostAnsweredTopics: ['deploy'], latestQuestionAsked: 'Why?', latestQuestionAnswered: 'How do I deploy?' },
    });
    expect(recent.data).toEqual({ period: 'last 4 weeks', experts: [] });
    expect(inTopic.data).toEqual({ topicId: 5, experts: [{ person: 'Anna Smith (anna)', reputation: 9 }] });
  });

  it('explains a missing question and a refusal', async () => {
    routeRequests({ [`${BASE}/questions/99`]: failure(404, 'Not Found'), [`${BASE}/topic`]: failure(403, 'Forbidden') });
    const tools = setup();

    const missing = await tools.callJson('questions_getQuestion', { questionId: 99 });
    const refused = await tools.callJson('questions_getTopics', {});

    expect(missing.error).toContain('Question 99 was not found (404)');
    expect(missing.error).toContain('Questions for Confluence is installed');
    expect(refused.error).toContain('Questions for Confluence refused this (403)');
    expect(refused.error).toContain('permission to use Questions');
  });
});
