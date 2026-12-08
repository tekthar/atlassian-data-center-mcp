#!/usr/bin/env node
// A pull request that changes a server's code also changes CHANGELOG.md, under ## Unreleased. CI runs this with the
// pull request's base commit; label the pull request `no-changelog` when nothing changes for anyone using the servers.
// Usage: node scripts/check-changelog.mjs <base commit> [head commit]
import { execFileSync } from 'node:child_process';

const base = process.argv[2];
if (!base) {
  console.error('Usage: node scripts/check-changelog.mjs <base commit> [head commit]');
  process.exit(2);
}
const changed = execFileSync('git', ['diff', '--name-only', base, process.argv[3] ?? 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const isServerCode = (file) => /^packages\/[^/]+\/src\//.test(file) && !/(^|\/)__tests__\//.test(file) && !/\.test\.ts$/.test(file);
const code = changed.filter(isServerCode);

if (code.length === 0) {
  console.log('No server code changed, so no changelog entry is needed.');
} else if (changed.includes('CHANGELOG.md')) {
  console.log(`Server code changed (${code.length} files) and CHANGELOG.md has an entry.`);
} else {
  console.error(
    `This pull request changes server code (${code.slice(0, 5).join(', ')}${code.length > 5 ? ', ...' : ''}) but not CHANGELOG.md.\n` +
      'Add a line under "## Unreleased" for what someone using the servers would notice, or, if nothing changes for them,\n' +
      'label the pull request no-changelog.',
  );
  process.exit(1);
}
