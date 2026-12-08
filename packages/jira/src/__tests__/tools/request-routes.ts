import { request } from '../../jira-client/core/request.js';

/*
 * Answers the mocked request.js by method and URL, for tool tests that mock it themselves. A route answered with
 * inTurn(...) gives its answers one call at a time, so a value can be read before and after a change, and keeps giving
 * the last one. An Error answer is thrown.
 */

export interface RequestOptions {
  method: string;
  url: string;
  query?: Record<string, unknown>;
  body?: unknown;
  mediaType?: string;
  headers?: Record<string, string>;
}

const mockedRequest = request as jest.Mock;

class InTurn {
  constructor(readonly answers: unknown[]) {}
}

export const inTurn = (...answers: unknown[]) => new InTurn(answers);

export const apiError = (status: number, statusText: string, body: unknown = {}) =>
  Object.assign(new Error(statusText), { status, statusText, body });

function answerFor(routes: Record<string, unknown>, counts: Map<string, number>, key: string): unknown {
  if (!(key in routes)) throw new Error(`Unexpected request: ${key}`);
  const answer = routes[key];
  if (!(answer instanceof InTurn)) return answer;
  const index = counts.get(key) ?? 0;
  counts.set(key, index + 1);
  return answer.answers[Math.min(index, answer.answers.length - 1)];
}

/** Answers each request by `METHOD url`. */
export function routeRequests(routes: Record<string, unknown>): void {
  const counts = new Map<string, number>();
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const answer = answerFor(routes, counts, `${options.method} ${options.url}`);
    if (answer instanceof Error) throw answer;
    return answer;
  });
}

/** Every request sent, in order. */
export const requests = () => mockedRequest.mock.calls.map(([, options]) => options as RequestOptions);
