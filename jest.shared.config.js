export default {
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^@mcp-dc/common$': '<rootDir>/../common/src/index.ts',
  },
  transform: {
    '^.+\\.ts$': ['@swc/jest', {
      jsc: {
        parser: { syntax: 'typescript' },
        target: 'es2022',
      },
      module: { type: 'commonjs' },
    }],
  },
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/../../jest.home.setup.cjs'],
  globalTeardown: '<rootDir>/../../jest.home.teardown.cjs',
  watchman: false,
  testMatch: ['**/__tests__/**/*.test.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/index.ts',
  ],
};
