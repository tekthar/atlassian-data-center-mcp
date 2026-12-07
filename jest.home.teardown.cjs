// Removes the home folders jest.home.setup.cjs made for this run.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

module.exports = async () => {
  fs.rmSync(path.join(os.tmpdir(), 'mcp-dc-jest-homes'), { recursive: true, force: true });
};
