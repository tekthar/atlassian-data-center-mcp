import fs from 'node:fs';
import path from 'node:path';
import { isGatewayTool, isToolAllowed, resolveToolPolicy } from '@mcp-dc/common';
import { COMALA_CATALOG } from '../apps/comala/catalog.js';
import { COMALA_PUBLISHING_CATALOG } from '../apps/comalapublishing/catalog.js';
import { CONFIFORMS_CATALOG } from '../apps/confiforms/catalog.js';
import { DRAWIO_CATALOG } from '../apps/drawio/catalog.js';
import { EASY_DROPDOWN_CATALOG } from '../apps/easydropdown/catalog.js';
import { ELEMENTS_SPREADSHEET_CATALOG } from '../apps/elementsspreadsheet/catalog.js';
import { EXCEL_LIKE_TABLES_CATALOG } from '../apps/excelliketables/catalog.js';
import { GLIFFY_CATALOG } from '../apps/gliffy/catalog.js';
import { HANDY_MACROS_CATALOG } from '../apps/handymacros/catalog.js';
import { OPEN_API_DOCS_CATALOG } from '../apps/openapidocs/catalog.js';
import { QUESTIONS_CATALOG } from '../apps/questions/catalog.js';
import { REQUIREMENT_YOGI_CATALOG } from '../apps/requirementyogi/catalog.js';
import { SCROLL_CONTENT_CATALOG } from '../apps/scrollcontent/catalog.js';
import { SCRIPTRUNNER_CATALOG } from '../apps/scriptrunner/catalog.js';
import { VIEWTRACKER_CATALOG } from '../apps/viewtracker/catalog.js';
import { CONFLUENCE_CORE_CATALOG, CONFLUENCE_TOOL_CATALOG } from '../tool-catalog.js';

const SOURCE_DIR = path.join(__dirname, '..');
const sourceFilesIn = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
    .map((entry) => path.join(entry.parentPath, entry.name));

const registeredInSource = (): string[] => {
  const files = [path.join(SOURCE_DIR, 'index.ts'), ...sourceFilesIn(path.join(SOURCE_DIR, 'tools')), ...sourceFilesIn(path.join(SOURCE_DIR, 'apps'))];
  // registerFileTools (from common) registers <prefix>_requestFile and <prefix>_listFiles.
  const fileTools = /registerFileTools\(/.test(fs.readFileSync(path.join(SOURCE_DIR, 'index.ts'), 'utf8')) ? ['confluence_requestFile', 'confluence_listFiles'] : [];
  return [...fileTools, ...files.flatMap((file) =>
    [...fs.readFileSync(file, 'utf8').matchAll(/registerTool\(\s*['"]([A-Za-z_]+)['"]/g)].map((match) => match[1]),
  )];
};

const allowedBy = (env: Record<string, string>) => {
  const policy = resolveToolPolicy(CONFLUENCE_TOOL_CATALOG, env, () => undefined);
  return Object.entries(CONFLUENCE_TOOL_CATALOG.tools)
    .filter(([name, entry]) => isToolAllowed(name, entry, policy))
    .map(([name]) => name);
};

const gatewayBy = (env: Record<string, string>) => {
  const policy = resolveToolPolicy(CONFLUENCE_TOOL_CATALOG, env, () => undefined);
  return Object.entries(CONFLUENCE_TOOL_CATALOG.tools)
    .filter(([name, entry]) => isGatewayTool(name, entry, policy))
    .map(([name]) => name);
};

describe('CONFLUENCE_TOOL_CATALOG', () => {
  it.each([
    ['draw.io', DRAWIO_CATALOG, 'drawio_diagrams'],
    ['Gliffy', GLIFFY_CATALOG, 'gliffy_diagrams'],
    ['Comala Document Management', COMALA_CATALOG, 'comala_workflows'],
    ['ScriptRunner for Confluence', SCRIPTRUNNER_CATALOG, 'scriptrunner_script_editor,scriptrunner_builtin_scripts,scriptrunner_features'],
    ['Questions for Confluence', QUESTIONS_CATALOG, 'questions_qa'],
    ['Scroll Content Manager', SCROLL_CONTENT_CATALOG, 'scrollcontent_documents'],
    ['Viewtracker', VIEWTRACKER_CATALOG, 'viewtracker_analytics'],
    ['Elements Spreadsheet', ELEMENTS_SPREADSHEET_CATALOG, 'elementsspreadsheet_sheets'],
    ['Handy Macros for Confluence', HANDY_MACROS_CATALOG, 'handymacros_statuses'],
    ['ConfiForms for Confluence', CONFIFORMS_CATALOG, 'confiforms_forms'],
    ['Open API Documentation for Confluence', OPEN_API_DOCS_CATALOG, 'openapidocs_specs,openapidocs_edit'],
    ['Easy Dropdown Menu', EASY_DROPDOWN_CATALOG, 'easydropdown_menus'],
    ['Requirement Yogi for Confluence', REQUIREMENT_YOGI_CATALOG, 'requirementyogi_requirements'],
    ['Excel-like Tables for Confluence', EXCEL_LIKE_TABLES_CATALOG, 'excelliketables_tables'],
    ['Comala Publishing', COMALA_PUBLISHING_CATALOG, 'comalapublishing_spaces'],
  ])('offers %s tools through the tool search by default, and lists them once TOOLSETS names their toolset', (_app, catalog, toolset) => {
    const appTools = Object.keys(catalog.tools);

    expect(allowedBy({}).filter((name) => appTools.includes(name))).toEqual([]);
    expect(gatewayBy({}).filter((name) => appTools.includes(name))).toEqual(appTools);
    expect(allowedBy({ TOOLSETS: `default,${toolset}` })).toEqual(expect.arrayContaining(appTools));
  });

  it('has an entry for every tool the server registers, and nothing else', () => {
    expect(registeredInSource().sort()).toEqual(Object.keys(CONFLUENCE_TOOL_CATALOG.tools).sort());
  });

  it('only references toolsets it defines', () => {
    const toolsets = Object.keys(CONFLUENCE_TOOL_CATALOG.toolsets);
    for (const entry of Object.values(CONFLUENCE_TOOL_CATALOG.tools)) {
      expect(toolsets).toContain(entry.toolset);
    }
  });

  it('exposes exactly the original tools when no policy variable is set', () => {
    expect(allowedBy({})).toEqual(Object.keys(CONFLUENCE_CORE_CATALOG.tools));
  });

  it('exposes only read tools in read-only mode', () => {
    for (const name of allowedBy({ TOOLSETS: 'all', READ_ONLY_MODE: 'true' })) {
      expect(CONFLUENCE_TOOL_CATALOG.tools[name].access).toBe('read');
    }
    expect(allowedBy({ TOOLSETS: 'all', READ_ONLY_MODE: 'true' })).not.toContain('openapidocs_updateSpec');
    expect(allowedBy({ TOOLSETS: 'all' })).toContain('openapidocs_updateSpec');
  });
});
