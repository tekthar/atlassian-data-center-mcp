import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Scroll Content Manager's toolset is off by default and offered through the tool search once the app is found. It
 * only reads what the app keeps: its documents with their versions, variants and languages, the read requests sent for
 * them and who confirmed, and the workflow state of a page. It never creates, copies, translates or publishes anything.
 */
const TOOLSET = 'scrollcontent_documents';

export const SCROLL_CONTENT_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Scroll Content Manager: the documents in a space with their versions, variants, languages, owners and workflow, the read requests sent for them and who confirmed, and the workflow state of a page',
      default: false,
    },
  },
  tools: {
    scrollcontent_getDocuments: { toolset: TOOLSET, access: 'read' },
    scrollcontent_getPageStatus: { toolset: TOOLSET, access: 'read' },
    scrollcontent_getReadRequests: { toolset: TOOLSET, access: 'read' },
    scrollcontent_getReadConfirmations: { toolset: TOOLSET, access: 'read' },
  },
};
