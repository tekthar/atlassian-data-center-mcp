import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import * as questions from './operations.js';
import { questionsToolSchemas as schemas } from './schemas.js';

function registerQuestionTools(tools: PolicyRegistrar, context: ConfluenceToolContext, pageSize: () => number): void {
  tools.registerTool('questions_listQuestions', {
    description: `List questions asked in Questions for Confluence on the ${context.instanceType}: recent, popular, unanswered, yours, in topics you watch, or answered by you or someone, optionally in one space or topic. Each comes with who asked, when, how many answers it has and whether one was accepted. Read one with questions_getQuestion.`,
    inputSchema: z.object(schemas.listQuestions),
  }, async (request) => respond(() => questions.listQuestions(request, pageSize()), 'Error listing questions'));

  tools.registerTool('questions_searchQuestions', {
    description: `Search Questions for Confluence on the ${context.instanceType} for questions whose text or answers match some words, optionally in one space. Read one with questions_getQuestion.`,
    inputSchema: z.object(schemas.searchQuestions),
  }, async (request) => respond(() => questions.searchQuestions(request, pageSize()), 'Error searching questions'));

  tools.registerTool('questions_getQuestion', {
    description: `Read a question from Questions for Confluence on the ${context.instanceType} in full: its text, topics, votes and comments, and every answer with its votes, comments and whether it was accepted.`,
    inputSchema: z.object(schemas.getQuestion),
  }, async ({ questionId }) => respond(() => questions.getQuestion(questionId), 'Error reading the question'));

  tools.registerTool('questions_getAnswers', {
    description: `Page through a question's answers in Questions for Confluence on the ${context.instanceType}, or list the answers one person wrote with the question each answers.`,
    inputSchema: z.object(schemas.getAnswers),
  }, async (request) => respond(() => questions.getAnswers(request, pageSize()), 'Error reading answers'));
}

function registerTopicTools(tools: PolicyRegistrar, context: ConfluenceToolContext, pageSize: () => number): void {
  tools.registerTool('questions_getTopics', {
    description: `List the topics questions are filed under in Questions for Confluence on the ${context.instanceType}, with how many questions each has and its latest one, or find one topic by its exact name. Use a topic's id with questions_listQuestions or questions_getTopic.`,
    inputSchema: z.object(schemas.getTopics),
  }, async (request) => respond(() => questions.getTopics(request, pageSize()), 'Error listing topics'));

  tools.registerTool('questions_getTopic', {
    description: `Read a Questions for Confluence topic on the ${context.instanceType}: its description, how many questions and answers it has, and who watches it.`,
    inputSchema: z.object(schemas.getTopic),
  }, async ({ topicId }) => respond(() => questions.getTopic(topicId), 'Error reading the topic'));

  tools.registerTool('questions_getExperts', {
    description: `List the people with the most reputation in Questions for Confluence on the ${context.instanceType}, from answering and being voted up, over all time, the last few weeks or one topic. The leader comes with their answer counts and the topics they answer most.`,
    inputSchema: z.object(schemas.getExperts),
  }, async (request) => respond(() => questions.getExperts(request, pageSize()), 'Error listing experts'));
}

export function registerQuestionsReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  const pageSize = () => context.getPageSize();
  registerQuestionTools(tools, context, pageSize);
  registerTopicTools(tools, context, pageSize);
}
