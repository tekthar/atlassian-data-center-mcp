import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Questions for Confluence's toolset is off by default and offered through the tool search once the app is found. It
 * only reads the questions and answers people post: their comments, votes and accepted answers, topics and experts.
 */
const TOOLSET = 'questions_qa';

export const QUESTIONS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Questions for Confluence: questions and their answers, comments, votes and accepted answers, topics, and the people who answer most',
      default: false,
    },
  },
  tools: {
    questions_listQuestions: { toolset: TOOLSET, access: 'read' },
    questions_searchQuestions: { toolset: TOOLSET, access: 'read' },
    questions_getQuestion: { toolset: TOOLSET, access: 'read' },
    questions_getAnswers: { toolset: TOOLSET, access: 'read' },
    questions_getTopics: { toolset: TOOLSET, access: 'read' },
    questions_getTopic: { toolset: TOOLSET, access: 'read' },
    questions_getExperts: { toolset: TOOLSET, access: 'read' },
  },
};
