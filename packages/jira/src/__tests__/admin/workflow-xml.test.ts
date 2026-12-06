import { findInlineScripts, parseXml, stepsOf, transitionsOf } from '../../admin/workflow-xml.js';

export const WORKFLOW_XML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE workflow PUBLIC "-//OpenSymphony Group//DTD OSWorkflow 2.8//EN" "http://www.opensymphony.com/osworkflow/workflow_2_8.dtd">
<workflow>
  <meta name="jira.description">Test workflow</meta>
  <initial-actions>
    <action id="1" name="Create">
      <results><unconditional-result old-status="null" status="open" step="1">
        <post-functions>
          <function type="class"><arg name="class.name">com.atlassian.jira.workflow.function.issue.IssueCreateFunction</arg></function>
        </post-functions>
      </unconditional-result></results>
    </action>
  </initial-actions>
  <global-actions>
    <action id="11" name="Done">
      <results><unconditional-result old-status="null" status="null" step="3"/></results>
    </action>
  </global-actions>
  <steps>
    <step id="1" name="New">
      <meta name="jira.status.id">1</meta>
      <actions>
        <action id="21" name="Start work">
          <restrict-to>
            <conditions type="AND">
              <condition type="class">
                <arg name="full.module.key">com.atlassian.jira.plugin.system.workflowonlyassignee-condition</arg>
                <arg name="class.name">com.atlassian.jira.workflow.condition.AllowOnlyAssignee</arg>
              </condition>
              <conditions type="OR">
                <condition type="class"><arg name="class.name">com.atlassian.jira.workflow.condition.AllowOnlyReporter</arg></condition>
                <condition type="class"><arg name="class.name">com.atlassian.jira.workflow.condition.PermissionCondition</arg><arg name="permission">10</arg></condition>
              </conditions>
            </conditions>
          </restrict-to>
          <validators>
            <validator name="" type="class"><arg name="class.name">com.atlassian.jira.workflow.validator.PermissionValidator</arg></validator>
          </validators>
          <results><unconditional-result old-status="null" status="null" step="2">
            <post-functions>
              <function type="class"><arg name="class.name">com.atlassian.jira.workflow.function.issue.UpdateIssueStatusFunction</arg></function>
              <function type="class"><arg name="class.name">com.atlassian.jira.workflow.function.misc.CreateCommentFunction</arg></function>
            </post-functions>
          </unconditional-result></results>
        </action>
      </actions>
    </step>
    <step id="2" name="In Progress">
      <meta name="jira.status.id">3</meta>
      <actions><common-action id="11" /></actions>
    </step>
    <step id="3" name="Done"><meta name="jira.status.id">10016</meta></step>
  </steps>
</workflow>`;

describe('workflow XML', () => {
  const workflow = parseXml(WORKFLOW_XML);

  it('reads steps with their status ids and transitions', () => {
    expect(stepsOf(workflow)).toEqual([
      { id: 1, name: 'New', statusId: '1', transitions: [21] },
      { id: 2, name: 'In Progress', statusId: '3', transitions: [11] },
      { id: 3, name: 'Done', statusId: '10016', transitions: [] },
    ]);
  });

  it('reads each transition with where it lives and its rules, numbered the way Jira numbers them', () => {
    const transitions = transitionsOf(workflow);
    expect(transitions.map(({ id, scope, stepId, targetStepId }) => ({ id, scope, stepId, targetStepId }))).toEqual([
      { id: 1, scope: 'initial', stepId: undefined, targetStepId: 1 },
      { id: 11, scope: 'global', stepId: undefined, targetStepId: 3 },
      { id: 21, scope: 'step', stepId: 1, targetStepId: 2 },
    ]);
    const start = transitions.find((item) => item.id === 21)!;
    expect(start.conditionOperator).toBe('AND');
    expect(start.conditions.map((rule) => [rule.index, rule.className])).toEqual([
      ['1', 'com.atlassian.jira.workflow.condition.AllowOnlyAssignee'],
      ['2.1', 'com.atlassian.jira.workflow.condition.AllowOnlyReporter'],
      ['2.2', 'com.atlassian.jira.workflow.condition.PermissionCondition'],
    ]);
    expect(start.conditions[0].type).toBe('com.atlassian.jira.plugin.system.workflowonlyassignee-condition');
    expect(start.conditions[2].args).toEqual({ permission: '10' });
    expect(start.validators).toHaveLength(1);
    expect(start.postFunctions.map((rule) => rule.index)).toEqual(['1', '2']);
  });

  it('refuses what isn\'t a workflow, and XML that doesn\'t close', () => {
    expect(() => parseXml('<foo/>')).toThrow('Not a workflow');
    expect(() => parseXml('<workflow><steps></workflow>')).toThrow('Unexpected </workflow>');
  });

  it('finds no inline code in ordinary rules', () => {
    expect(findInlineScripts(workflow)).toEqual([]);
  });

  it('finds rules that would run code from the XML', () => {
    const scripted = parseXml(`<workflow><steps><step id="1" name="A"><actions><action id="5" name="Go">
      <restrict-to><conditions><condition type="beanshell"><arg name="script">return true;</arg></condition></conditions></restrict-to>
      <validators><validator type="class"><arg name="class.name">x.Y</arg><arg name="FIELD_INLINE_SCRIPT"><![CDATA[issue.summary == "x"]]></arg></validator></validators>
      <results><unconditional-result step="1"><post-functions>
        <function type="class"><arg name="class.name">x.Z</arg><arg name="canned-script">com.example.CopyField</arg></function>
        <function type="class"><arg name="class.name">x.Z</arg><arg name="scriptPath">scripts/postfunction.groovy</arg></function>
      </post-functions></unconditional-result></results>
    </action></actions></step></steps></workflow>`);
    expect(findInlineScripts(scripted)).toEqual([
      { transition: 'Go (5)', rule: 'condition', reason: 'its type is "beanshell", which runs script text' },
      { transition: 'Go (5)', rule: 'validator', reason: 'its "FIELD_INLINE_SCRIPT" argument holds code' },
    ]);
  });
});
