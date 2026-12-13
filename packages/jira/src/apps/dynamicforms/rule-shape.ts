import { asArray, asRecord } from '../../tools/context.js';
import { defined, nonEmpty, shapeContext, shapeSubject, text } from './shape.js';

/*
 * Tab rules, the rule graph and the app's consistency check. A tab rule names the tabs an option of the linked field
 * shows, as the app stores them, one name after another separated by commas. The graph has a node for each field and
 * an edge for each rule: picking `option` in `from` shows `to`.
 */

/** The tab names a rule stores: a JSON list, or names separated by commas. */
export function tabNames(value: unknown): string[] {
  const names = text(value);
  if (!names) return [];
  if (names.startsWith('[')) {
    try {
      return asArray(JSON.parse(names)).map(text).filter((name): name is string => Boolean(name));
    } catch {
      return [names];
    }
  }
  return names.split(',').map((name) => name.trim()).filter(Boolean);
}

/** One context's tab rules: the field whose options pick the tabs, and the tabs each option shows. */
export function shapeTabRules(value: unknown) {
  const rest = asRecord(value);
  const configuration = asRecord(rest.configuration);
  const linkedId = text(rest.linkedFieldId);
  const linked = asArray(rest.linkedFields).map(asRecord).find((field) => text(field.id) === linkedId);
  const rules = asArray(configuration.tabs).map(asRecord).map((rule) => defined({
    option: text(rule.optionName), optionId: text(rule.optionId), showsTabs: nonEmpty(tabNames(rule.tabNames)),
  }));
  return defined({
    ...shapeSubject(rest),
    linkedField: linkedId ? defined({ id: linkedId, name: text(linked?.name) }) : undefined,
    rules: nonEmpty(rules),
    tabs: nonEmpty(asArray(configuration.availableTabs).map((tab) => text(asRecord(tab).name)).filter(Boolean)),
  });
}

/** The fields a field's rules link, and each rule as an edge between two of them. */
export function shapeGraph(value: unknown, contextId: number) {
  const graph = asRecord(value);
  const contexts = asRecord(graph.contexts);
  const names = new Map<string, string>();
  const fields = asArray(graph.nodes).map(asRecord).map((node) => {
    const id = text(node.id) ?? '';
    names.set(id, text(node.name) ?? id);
    return defined({
      id, name: text(node.name), missingFromJira: node.presentInJira === false ? true : undefined,
      contexts: nonEmpty(asArray(contexts[id]).map(shapeContext)),
    });
  });
  const rules = asArray(graph.edges).map(asRecord).map((edge) => defined({
    field: text(edge.from), fieldName: names.get(String(edge.from)), option: text(edge.optionName),
    shows: text(edge.to), showsName: names.get(String(edge.to)), required: edge.required === true ? true : undefined,
    tooltip: text(edge.tooltipMessage), messageWhenEmpty: text(edge.validationMessage), contextId: text(edge.contextId),
  }));
  return { contextId, fields, rules };
}

/** A rule whose option is gone, or no longer belongs to the field configuration the rule is kept under. */
export const shapeProblem = (value: unknown) => {
  const issue = asRecord(value);
  return defined({
    ruleId: text(issue.entityId), fieldConfigurationId: text(issue.cfConfigId), optionId: text(issue.cfOptionId),
    showsField: text(issue.relatedFieldId), optionFieldConfigurationId: text(issue.fieldConfigId),
    optionContextId: text(issue.fieldConfigSchemeId),
  });
};
