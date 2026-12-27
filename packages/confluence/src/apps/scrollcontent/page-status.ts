import { ContentResourceService } from '../../confluence-client/services/ContentResourceService.js';
import { asRecord } from '../../tools/context.js';
import { defined, scalar } from '../shape.js';
import { named, resolveUsers, userKeys } from './people.js';

/*
 * Scroll Content Manager keeps a page's workflow state in the page's `K15tWorkflowInfo` content property, and the
 * page's Scroll page id, which stays the same across a document's versions, in `K15tDocsPage`. Both are read through
 * Confluence's own content API, which shows them only to those who may see the page.
 */

const WORKFLOW_KEY = 'K15tWorkflowInfo';
const PAGE_KEY = 'K15tDocsPage';
const EXPAND = `space,version,metadata.properties.${WORKFLOW_KEY},metadata.properties.${PAGE_KEY}`;

/* The states of the workflows the app ships. */
const STATES: Record<string, string> = { startId: 'Draft', reviewId: 'Under review', finalId: 'Approved' };

const NO_STATE = 'No Scroll Content Manager workflow state is set on this page: its document has no workflow, or the page has not entered it yet.';

async function readPage(pageId: string): Promise<Record<string, unknown>> {
  try {
    return asRecord(await ContentResourceService.getContentById(pageId, EXPAND));
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`Page ${pageId} was not found (404), or you may not see it.`);
    throw error;
  }
}

const property = (page: Record<string, unknown>, key: string) =>
  asRecord(asRecord(asRecord(asRecord(page.metadata).properties)[key]).value);

function stateName(workflow: Record<string, unknown>): string | undefined {
  const name = scalar(asRecord(workflow.name).value);
  if (typeof name === 'string' && name) return name;
  return typeof workflow.stateId === 'string' ? STATES[workflow.stateId] ?? workflow.stateId : undefined;
}

/** A page's workflow state and approvers, and its Scroll page id. */
export async function getPageStatus(pageId: string) {
  const page = await readPage(pageId);
  const workflow = property(page, WORKFLOW_KEY);
  const users = await resolveUsers(userKeys(workflow.approverUserKeys));
  const state = stateName(workflow);
  return defined({
    pageId: scalar(page.id) ?? pageId, title: scalar(page.title), space: scalar(asRecord(page.space).key),
    version: scalar(asRecord(page.version).number), scrollPageId: scalar(property(page, PAGE_KEY).scrollPageId),
    workflowState: state, stateId: scalar(workflow.stateId), approvers: named(users, workflow.approverUserKeys),
    note: state === undefined ? NO_STATE : undefined,
  });
}
