#!/usr/bin/env node
// Checks that the docs still match the code: every number of tools, toolsets and apps they state, every tool and
// toolset name, every setting the code reads, and every supported app. Run `npm run build` first; CI runs this on every
// pull request. When it fails, it says which doc and line to change and the value the code has now.
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = ['README.md', 'SECURITY.md', 'CONTRIBUTING.md', 'docs/configuration.md', 'docs/supported-apps.md',
  'packages/jira/README.md', 'packages/confluence/README.md', 'packages/bitbucket/README.md'];
const GATEWAY_TOOLS = ['searchTools', 'runReadTool', 'runWriteTool', 'runCode'];
const INITIALIZE = { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {},
  clientInfo: { name: 'docs-check', version: '1.0.0' } } };
const problems = [];

const read = (file) => readFileSync(path.join(ROOT, file), 'utf8');
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
const problem = (where, message) => problems.push(`${where}: ${message}`);

async function load(file) {
  const full = path.join(ROOT, file);
  try {
    statSync(full);
  } catch {
    throw new Error(`${file} is missing. Run \`npm run build\` first.`);
  }
  return import(pathToFileURL(full).href);
}

/** Starts a built server in an empty home folder, with only the address and token: no settings file or keychain. */
function startServer(server, env, home) {
  const base = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOME: home, USERPROFILE: home,
    MCP_DC_KEYCHAIN: 'off', PERMISSION_FILTER: 'off', ...env };
  return spawn(process.execPath, [path.join(ROOT, server)], {
    cwd: home,
    env: Object.fromEntries(Object.entries(base).filter(([, value]) => value !== undefined)),
    stdio: ['pipe', 'pipe', 'ignore'],
  });
}

/** Calls onMessage with each JSON line the stream writes. */
function onMessages(stream, onMessage) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, end).trim();
      buffer = buffer.slice(end + 1);
      if (line) onMessage(JSON.parse(line));
    }
  });
}

/** Starts a built server over stdio, the way an MCP client does, and returns the tools it lists. */
function listTools(server, env) {
  const home = mkdtempSync(path.join(os.tmpdir(), 'docs-check-'));
  const child = startServer(server, env, home);
  const send = (message) => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
  return new Promise((resolve, reject) => {
    const tools = [];
    let done = false;
    const finish = (error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      const settle = () => {
        rmSync(home, { recursive: true, force: true });
        if (error) reject(error);
        else resolve(tools);
      };
      if (child.exitCode !== null || child.pid === undefined) settle();
      else child.once('exit', settle).kill();
    };
    const timer = setTimeout(() => finish(new Error(`${server} didn't list its tools within 60 seconds`)), 60_000);
    onMessages(child.stdout, (message) => {
      if (message.id === undefined) return;
      if (message.id === 1) {
        send({ method: 'notifications/initialized' });
        return send({ id: 2, method: 'tools/list', params: {} });
      }
      if (message.error) return finish(new Error(`${server}: ${message.error.message}`));
      tools.push(...(message.result?.tools ?? []));
      if (!message.result?.nextCursor) return finish();
      send({ id: message.id + 1, method: 'tools/list', params: { cursor: message.result.nextCursor } });
    });
    child.on('error', finish);
    send(INITIALIZE);
  });
}

const split = (catalog, apps) => {
  const appTools = new Set(Object.keys(apps.tools));
  const appToolsets = new Set(Object.keys(apps.toolsets));
  return {
    tools: Object.keys(catalog.tools).filter((name) => !appTools.has(name)),
    toolsets: Object.keys(catalog.toolsets).filter((name) => !appToolsets.has(name)),
    appTools: [...appTools],
    appToolsets: [...appToolsets],
  };
};

/** What the code has now: the catalogs, and what each server lists with no settings beyond its address and token. */
async function readFacts() {
  const { JIRA_TOOL_CATALOG } = await load('packages/jira/build/tool-catalog.js');
  const { JIRA_APPS, JIRA_APPS_CATALOG } = await load('packages/jira/build/apps/index.js');
  const { CONFLUENCE_TOOL_CATALOG } = await load('packages/confluence/build/tool-catalog.js');
  const { CONFLUENCE_APPS, CONFLUENCE_APPS_CATALOG } = await load('packages/confluence/build/apps/index.js');
  const offline = 'http://127.0.0.1:9';
  const [jiraListed, bitbucketListed] = await Promise.all([
    listTools('packages/jira/build/index.js', { JIRA_HOST: offline, JIRA_API_TOKEN: 'docs-check' }),
    listTools('packages/bitbucket/build/index.js', { BITBUCKET_HOST: offline, BITBUCKET_API_TOKEN: 'docs-check' }),
  ]);
  return {
    jira: { ...split(JIRA_TOOL_CATALOG, JIRA_APPS_CATALOG), apps: JIRA_APPS, listed: jiraListed.map((t) => t.name) },
    confluence: { ...split(CONFLUENCE_TOOL_CATALOG, CONFLUENCE_APPS_CATALOG), apps: CONFLUENCE_APPS },
    bitbucket: { listed: bitbucketListed },
  };
}

const supportedAppsTable = () => {
  const text = read('docs/supported-apps.md');
  return [...text.matchAll(/^\| \[([^\]]+)\]\(#([^)]+)\)[^|]*\|[^|]*\|[^|]*\| ([^|]+) \|$/gm)]
    .map((match) => ({ name: match[1], anchor: match[2], status: match[3].trim() }));
};

/** Each number a doc states about the code, found by the words around it, and the value the code has now. */
function claims(facts) {
  const { jira, confluence, bitbucket } = facts;
  const behindSearch = jira.tools.length - jira.listed.filter((name) => jira.tools.includes(name)).length;
  const apps = [...jira.apps, ...confluence.apps];
  const optIn = bitbucket.listed.filter((tool) => /^bitbucket_(merge|decline)/.test(tool.name)).length;
  const stable = supportedAppsTable().filter((row) => row.status.startsWith('Stable') && row.name !== 'Jira Service Management');
  return [
    ['README.md', 'Claude now sees (\\d+) Jira tools', [jira.listed.length]],
    ['README.md', 'a search that reaches (\\d+) more', [behindSearch]],
    ['README.md', 'The agent sees (\\d+) Jira tools instead of (\\d+)', [jira.listed.length, jira.tools.length]],
    ['README.md', '(\\d+) of them for (\\d+) apps', [jira.appTools.length + confluence.appTools.length, new Set(apps.map((a) => a.name)).size]],
    ['README.md', '(\\d+) tools in (\\d+) toolsets, plus (\\d+) tools for (\\d+) apps', [jira.tools.length, jira.toolsets.length, jira.appTools.length, jira.apps.length]],
    ['README.md', '(\\d+) tools in (\\d+) toolsets, plus draw.io and Gliffy', [confluence.tools.length, confluence.toolsets.length]],
    ['README.md', 'Settings, the (\\d+) toolsets, the permission filter', [jira.toolsets.length]],
    ['README.md', 'Settings, the (\\d+) toolsets, attachments', [confluence.toolsets.length]],
    ['README.md', 'tools for (\\d+) apps in the Jira server', [jira.apps.length]],
    ['README.md', "(\\d+) apps, and Jira Service Management's service desk tools, are \\*\\*Stable\\*\\*", [stable.length]],
    ['packages/bitbucket/README.md', '(\\d+) tools, plus (\\d+) for merging and declining', [bitbucket.listed.length - optIn, optIn]],
  ];
}

function checkClaims(facts) {
  for (const [file, words, expected] of claims(facts)) {
    const text = read(file);
    const match = new RegExp(words.replace(/ /g, '\\s+')).exec(text);
    if (!match) {
      problem(file, `no longer says "${words.replace(/\\/g, '')}". Update the claim in scripts/check-docs.mjs to the new wording.`);
      continue;
    }
    const found = match.slice(1).map(Number);
    if (found.join() !== expected.join()) {
      problem(`${file}:${lineOf(text, match.index)}`, `"${match[0].replace(/\s+/g, ' ')}" should say ${expected.join(' and ')} (the code has that now).`);
    }
  }
}

/** Each app section that says all its tools ran live names as many tools as the app has. */
function checkAppSections(facts) {
  const text = read('docs/supported-apps.md');
  for (const app of [...facts.jira.apps, ...facts.confluence.apps]) {
    const start = text.search(new RegExp(`^## ${app.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'));
    if (start < 0) continue;
    const next = text.indexOf('\n## ', start + 1);
    const section = text.slice(start, next < 0 ? undefined : next);
    const match = /all (\d+) tools run against a live instance/.exec(section);
    const count = Object.keys(app.catalog.tools).length;
    if (match && Number(match[1]) !== count) {
      problem(`docs/supported-apps.md:${lineOf(text, start + match.index)}`, `${app.name} has ${count} tools, not ${match[1]}. Say how many of the ${count} ran live.`);
    }
  }
}

const slug = (heading) => heading.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-');

/** Every app has a row in the table and its own section, and every row links to a section. */
function checkApps(facts) {
  const text = read('docs/supported-apps.md');
  const anchors = new Set([...text.matchAll(/^#{2,3} (.+)$/gm)].map((match) => slug(match[1])));
  const rows = supportedAppsTable();
  for (const app of [...facts.jira.apps, ...facts.confluence.apps]) {
    if (!rows.some((row) => row.name === app.name)) problem('docs/supported-apps.md', `the table has no row for ${app.name}.`);
    if (!text.includes(`\n## ${app.name}`)) problem('docs/supported-apps.md', `there's no "## ${app.name}" section.`);
  }
  for (const row of rows) {
    if (!anchors.has(row.anchor)) problem('docs/supported-apps.md', `the row for ${row.name} links to #${row.anchor}, which no heading has.`);
  }
}

/** Every tool and toolset is in its server's README (app tools may be in supported-apps.md instead). */
function checkListed(facts) {
  const apps = read('docs/supported-apps.md');
  const want = [
    ['packages/jira/README.md', [...facts.jira.tools, ...facts.jira.toolsets], [...facts.jira.appTools, ...facts.jira.appToolsets]],
    ['packages/confluence/README.md', [...facts.confluence.tools, ...facts.confluence.toolsets], [...facts.confluence.appTools, ...facts.confluence.appToolsets]],
    ['packages/bitbucket/README.md', facts.bitbucket.listed.map((tool) => tool.name), []],
  ];
  for (const [file, core, app] of want) {
    const text = read(file);
    const has = (name) => new RegExp(`\\b${name}\\b`).test(text);
    for (const name of core) if (!has(name)) problem(file, `doesn't mention \`${name}\`. Add it to the toolset table.`);
    for (const name of app) if (!has(name) && !new RegExp(`\\b${name}\\b`).test(apps)) {
      problem('docs/supported-apps.md', `doesn't mention \`${name}\`. Add it to its app's section.`);
    }
  }
}

/** Every tool-like name the docs use is a tool or toolset the code has, so renames and removals reach the docs. */
function checkNamesExist(facts) {
  const known = new Set([
    ...Object.values(facts.jira).flat().filter((v) => typeof v === 'string'),
    ...Object.values(facts.confluence).flat().filter((v) => typeof v === 'string'),
    ...facts.bitbucket.listed.map((tool) => tool.name),
    ...['jira', 'confluence', 'bitbucket'].flatMap((prefix) => GATEWAY_TOOLS.map((tool) => `${prefix}_${tool}`)),
  ]);
  const prefixes = [...new Set([...known].map((name) => name.split('_')[0]))];
  const pattern = new RegExp(`\`((?:${prefixes.join('|')})_[A-Za-z0-9_]*[A-Za-z0-9])\``, 'g');
  for (const file of DOCS) {
    const text = read(file);
    for (const match of text.matchAll(pattern)) {
      if (!known.has(match[1])) problem(`${file}:${lineOf(text, match.index)}`, `\`${match[1]}\` isn't a tool or toolset. Was it renamed or removed?`);
    }
  }
}

const sourceFiles = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(full);
  return entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts') ? [full] : [];
});

/** The settings the code reads, as names or as patterns for names built from parts (`${p}_FILES_TYPES`). */
function settingsInCode() {
  const names = new Set();
  const patterns = new Map();
  const prefix = '(?:JIRA|CONFLUENCE|BITBUCKET|MCP_DC)';
  for (const pkg of readdirSync(path.join(ROOT, 'packages'))) {
    for (const file of sourceFiles(path.join(ROOT, 'packages', pkg, 'src'))) {
      const code = readFileSync(file, 'utf8');
      for (const match of code.matchAll(new RegExp(`(['"\`])(${prefix}_[A-Z0-9_]*[A-Z0-9])\\1`, 'g'))) names.add(match[2]);
      for (const match of code.matchAll(/sharedSetting\('([A-Z0-9_]+)'/g)) names.add(`MCP_DC_${match[1]}`);
      for (const match of code.matchAll(/`(\$\{[^}`]+\}_[A-Z0-9_${}a-zA-Z.]*)`/g)) {
        const literal = match[1].replace(/\$\{[^}]+\}/g, '');
        if (!/^_[A-Z0-9_]*[A-Z]+[A-Z0-9_]*$/.test(literal)) continue;
        const body = match[1].split(/\$\{[^}]+\}/).map((part) => part.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('[A-Z<>_]+');
        patterns.set(match[1], new RegExp(`(?<![A-Z0-9_])${prefix.replace(')', '|<PRODUCT>)')}${body.slice('[A-Z<>_]+'.length)}(?![A-Z0-9_])`));
      }
    }
  }
  return { names, patterns };
}

function checkSettings() {
  const docs = DOCS.map(read).join('\n');
  const { names, patterns } = settingsInCode();
  for (const name of names) {
    if (!new RegExp(`(?<![A-Z0-9_])${name}(?![A-Z0-9_])`).test(docs)) problem('settings', `\`${name}\` is read by the code but no doc mentions it. Add it to the server's README settings table or docs/configuration.md.`);
  }
  for (const [template, pattern] of patterns) {
    if (!pattern.test(docs)) problem('settings', `the code reads \`${template}\` but no doc mentions a setting like it. Add it to the server's README settings table.`);
  }
}

const facts = await readFacts();
checkClaims(facts);
checkAppSections(facts);
checkApps(facts);
checkListed(facts);
checkNamesExist(facts);
checkSettings();
if (problems.length) {
  console.error(`The docs don't match the code (${problems.length}):\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`Docs match the code: ${facts.jira.listed.length} listed Jira tools, ${facts.jira.tools.length} Jira tools in ${facts.jira.toolsets.length} toolsets, ${facts.jira.apps.length + facts.confluence.apps.length} apps.`);
