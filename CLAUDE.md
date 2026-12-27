# Atlassian DC MCP Project Guidelines

## Build/Test/Lint Commands
```bash
# Build all packages (builds common first, then others)
npm run build

# Build specific package
npm run build --workspace=packages/jira

# Run all tests
npm run test

# Run tests for specific package
npm run test --workspace=packages/jira

# Run specific test (using Jest)
npx jest -t 'test name' --workspace=packages/jira

# Development mode
npm run dev:jira
npm run dev:confluence
npm run dev:bitbucket

# Debugging
npm run debug
npm run debug:verbose
```

## Code Style Guidelines
- **TypeScript**: Use strong typing, avoid `any`
- **Imports**: External dependencies first, then internal packages, then local imports
- **Classes**: Max 300 lines of code
- **Functions**: Max 35 lines of code
- **Error Handling**: Use `handleApiOperation` utility from common package
- **Naming**: PascalCase for classes/interfaces, camelCase for variables/functions
- **Composition**: Prefer small, composable functions and classes
- **Comments**: Avoid generic comments, only explain non-obvious solutions
- **APIs**: Use service classes with consistent error handling patterns
- **DRY**: Avoid duplication, extract common code into functions or classes

## Docs
- Docs change in the same commit as the code they describe; CONTRIBUTING.md ("Keeping the docs current") says which doc covers what
- New or renamed tool or toolset: the server README's toolset table (app tools: their section in docs/supported-apps.md)
- New setting: the server README's settings table, or docs/configuration.md for a shared one
- Anything a user would notice: a line under `## Unreleased` in CHANGELOG.md
- Before pushing, run `npm run build` then `npm run docs:check`, and fix every line it reports
