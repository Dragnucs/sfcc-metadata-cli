# Agent Instructions

## Project Overview

This is a CLI tool for creating SFCC (Salesforce Commerce Cloud) B2C migrations. It generates XML metadata files for custom objects, site preferences, and system object extensions.

## Code Principles

### DRY (Don't Repeat Yourself)

- Extract shared logic into `lib/` utilities
- Reuse XML generation functions from `lib/templates.js`
- Shared constants (attribute types, system objects) should be defined once

### KISS (Keep It Simple, Stupid)

- Prefer simple, readable code over clever solutions
- Each function should do one thing well
- Avoid unnecessary abstractions
- Use clear, descriptive variable and function names

### YAGNI (You Aren't Gonna Need It)

- Don't add features "just in case"
- Implement only what's needed for the current requirement
- Remove unused code rather than commenting it out

### LoB (Locality of Behavior)

- Keep related code close together
- Command-specific logic stays in its command file
- Avoid spreading a single behavior across multiple files
- Prefer inline handlers over distant callbacks when reasonable

### Functional Style

- Prefer pure functions without side effects
- Use `map`, `filter`, `reduce` over imperative loops
- Avoid mutating function arguments
- Return new objects/arrays instead of modifying existing ones
- Keep I/O (file operations, console output) at the edges

## Project Structure

```
├── index.js           # CLI entry point
├── commands/          # Command handlers (one file per command)
│   ├── create-migration.js
│   ├── custom-object.js
│   ├── site-preference.js
│   └── system-object.js
└── lib/               # Shared utilities
    ├── merge.js       # XML merging logic
    ├── templates.js   # XML generation templates
    └── utils.js       # File system and naming utilities
```

## Coding Guidelines

- Use `const` by default, `let` only when reassignment is needed
- Use template literals for XML generation
- Handle errors with try/catch and provide helpful messages
- Use `chalk` for colored console output
- Use `inquirer` for interactive prompts
- Use `yargs` for CLI argument parsing

## XML Generation

- Always use the `METADATA_NAMESPACE` constant
- Escape XML special characters with `escapeXml()`
- Generate well-formatted, indented XML
- Keep XML templates readable with multi-line template literals

## Before Finishing

Always run the linter before committing or finishing work:

```bash
npm run check
```

Ensure there are no errors. Use `npm run check:write` to auto-fix issues when possible.
