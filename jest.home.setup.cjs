// Each test file runs with an empty home folder of its own and without the OS keychain, so no test reads or writes
// the settings, saved token or audit log of whoever runs the tests. Tests that need either set up their own.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(os.tmpdir(), 'mcp-dc-jest-homes');
fs.mkdirSync(root, { recursive: true });
const home = fs.mkdtempSync(path.join(root, 'home-'));
process.env.HOME = home;
process.env.USERPROFILE = home;
process.env.MCP_DC_KEYCHAIN = 'off';
