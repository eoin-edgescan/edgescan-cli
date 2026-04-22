# CLAUDE.md

## Project Goal
Build a TypeScript command-line application similar in functionality and UX spirit to the Google Workspace CLI (`gws`), but for Edgescan API, using the provided **Swagger / OpenAPI document** and **API token**.

The Google Workspace CLI README emphasizes a few product qualities we want to mirror:
- one CLI entrypoint for the whole API surface
- discoverable commands and help output
- structured JSON output
- good ergonomics for both humans and AI agents
- request preview / dry-run support
- schema introspection
- pagination support where applicable
- predictable exit codes

Do **not** copy the Google Workspace CLI implementation or architecture directly. Use it only as a product reference for CLI behavior and developer experience. The implementation for this project should be idiomatic **TypeScript**.

---

## Inputs Available
Claude should assume the following inputs will be available locally in the repo or provided by the user:

- OpenAPI / Swagger spec: `./openapi.json`
- API token via environment variable: `EDGESCAN_API_TOKEN`
- Optional base URL override via environment variable: `APP_BASE_URL`

If the OpenAPI file is not yet normalized, add tooling to support both JSON and YAML.

---

## Technical Preferences
- Language: **TypeScript**
- Runtime: **Node.js 20+**
- Package manager: **pnpm** preferred, npm acceptable if needed
- Module format: **ESM**
- CLI framework: prefer **commander** or **yargs**
- HTTP client: prefer **undici** or **axios**
- Validation / parsing: **zod** where useful
- Testing: **vitest**
- Linting / formatting: **eslint** + **prettier**

Prefer a maintainable, explicit codebase over clever metaprogramming.

---

## Primary Product Requirements
Build a CLI that:

1. Uses the OpenAPI spec as the source of truth for available operations.
2. Supports authenticated API calls using `EDGESCAN_API_TOKEN`.
3. Exposes commands grouped in a human-friendly way.
4. Returns **JSON by default**.
5. Has strong `--help` output.
6. Supports `--dry-run` to print the resolved HTTP request without sending it.
7. Supports schema / operation introspection.
8. Handles pagination when the API supports it.
9. Produces clean error messages and non-zero exit codes on failure.
10. Can be extended later without redesigning the whole project.

---

## Recommended Scope For V1
Claude should aim for a pragmatic V1, not a perfect generator platform.

### V1 command categories
Implement these top-level commands:

- `auth`
- `api`
- `schema`
- generated resource / operation commands from the OpenAPI spec

### V1 command behavior

#### `auth`
- `auth status`
  - verifies whether `APP_API_TOKEN` is set
  - optionally performs a lightweight authenticated API check if there is a safe endpoint available
- `auth print-token-source`
  - prints where auth is being sourced from (env var, config, etc.)
  - never prints the full token; only masked form

#### `schema`
- `schema list`
  - list all operations discovered from the spec
- `schema show <operationId>`
  - print method, path, summary, parameters, request body schema, and response schema
- `schema raw <operationId>`
  - print raw normalized operation schema as JSON

#### `api`
- `api call <operationId>`
  - generic escape hatch for any operation
  - supports:
    - `--param key=value` multiple times for path/query/header params
    - `--json '{...}'` for request body
    - `--file body.json` for request body from file
    - `--dry-run`
    - `--verbose`

#### generated commands
Generate human-friendly commands from tags / paths / operationIds, for example:
- `edge-cli users list`
- `edge-cli users get --id 123`
- `edge-cli users create --json '{"name":"Ada"}'`

Use the OpenAPI tags first for grouping. If tags are poor or missing, derive groupings from paths.

---

## UX Requirements

### Output
- Default output should be JSON.
- Add `--pretty` for pretty-printed JSON.
- Add `--json-path` later only if trivial; it is not required for V1.
- Human-readable text output is optional, not required for V1.

### Help
- Every command must have examples.
- Help text should explain:
  - what the command does
  - required parameters
  - body input options
  - auth requirements

### Dry run
`--dry-run` must print:
- HTTP method
- final URL
- headers with token redacted
- query params
- request body

### Errors
Error output should include, where available:
- HTTP status
- API error message
- operationId
- suggestion for how to inspect the schema

Example:
> Request failed (401 Unauthorized) for operation `users.list`. Run `mycli schema show users.list` to inspect required auth and parameters.

---

## Architecture Guidance
Use a layered architecture.

### Suggested directory structure

```txt
src/
  cli/
    index.ts
    commands/
    help/
  core/
    openapi/
      loader.ts
      normalize.ts
      operations.ts
      pagination.ts
    auth/
      token.ts
    http/
      client.ts
      request-builder.ts
      errors.ts
    output/
      print.ts
      redact.ts
    config/
      env.ts
  generated/
    commands.ts
  types/
  utils/
test/
```

### Core design principles
1. **Separate spec parsing from command execution.**
2. **Normalize the OpenAPI spec into an internal operation model** before generating commands.
3. **Keep an escape hatch** with `api call <operationId>` so the CLI remains usable even if command generation is imperfect.
4. **Do not depend on code generation for everything** if a simpler runtime approach is enough.
5. **Redact secrets everywhere** in logs and dry-run output.

---

## OpenAPI Handling Guidance
Claude should implement a normalization layer that extracts, for each operation:
- `operationId`
- HTTP method
- path
- tags
- summary / description
- parameters
- request body content types
- success response schema
- pagination hints if inferable

### Pagination
If the API has obvious pagination patterns, support them in a generic way:
- query params like `page`, `pageSize`, `limit`, `offset`, `cursor`, `nextCursor`
- response fields like `next`, `nextPageToken`, `cursor`, `items`, `results`, `data`

Expose a `--page-all` option where safe and possible.

If pagination cannot be inferred reliably, implement pagination only for `api call` first and leave generated commands to single-page requests.

---

## Authentication Guidance
V1 auth should be simple.

### Required
- bearer token from `APP_API_TOKEN`

### Optional follow-up
- config file support later (not required for first pass)
- multiple auth schemes only if clearly present in the OpenAPI spec

If the spec defines auth schemes, use them to help shape behavior, but do not block progress on full spec-perfect auth modeling.

---

## Implementation Plan Claude Should Follow

### Phase 1 — bootstrap
1. Initialize TypeScript CLI project.
2. Add lint/test/build scripts.
3. Add executable bin entry.
4. Add env loading and token resolution.

### Phase 2 — OpenAPI core
1. Load JSON or YAML OpenAPI spec.
2. Normalize operations into an internal representation.
3. Implement `schema list`, `schema show`, and `schema raw`.

### Phase 3 — request execution
1. Build request resolver from operation + CLI flags.
2. Inject auth token.
3. Implement `api call <operationId>`.
4. Implement `--dry-run`.

### Phase 4 — generated commands
1. Generate resource-oriented commands from tags/path groups.
2. Map CLI flags to path/query/header params.
3. Support request body input.
4. Ensure help examples are generated.

### Phase 5 — polish
1. Pagination support.
2. Better error messages.
3. Tests for core flows.
4. README and usage examples.

---

## Acceptance Criteria
Claude should consider the task successful when the repo contains:

1. A working TypeScript CLI executable.
2. A command that lists operations from the OpenAPI spec.
3. A command that shows schema details for one operation.
4. A generic command to call any operation by `operationId`.
5. At least a first pass of generated resource commands.
6. Bearer-token auth via `APP_API_TOKEN`.
7. JSON output and `--dry-run` support.
8. Tests covering:
   - spec loading
   - operation normalization
   - request building
   - auth header injection

---

## Non-Goals For Initial Version
Do not spend initial effort on:
- interactive TUI features
- shell completions
- plugin systems
- caching layers
- OAuth login flows
- complex config management
- publishing automation
- perfect support for every OpenAPI edge case

Ship a strong V1 first.

---

## Repository Files Claude Should Create
Claude should create at least:

- `package.json`
- `tsconfig.json`
- `vitest.config.ts`
- `.eslintrc.*`
- `.prettierrc`
- `.gitignore`
- `src/cli/index.ts`
- `src/core/openapi/loader.ts`
- `src/core/openapi/normalize.ts`
- `src/core/http/client.ts`
- `src/core/http/request-builder.ts`
- `src/core/auth/token.ts`
- `src/core/output/print.ts`
- `src/core/output/redact.ts`
- `src/cli/commands/schema.ts`
- `src/cli/commands/api.ts`
- `README.md`
- `test/` files for the core modules

If command generation is split into additional files, Claude should do so.

---

## Coding Expectations
- Keep functions small and testable.
- Prefer explicit types.
- Avoid hidden global state.
- Avoid runtime magic that makes debugging difficult.
- Favor composition over inheritance.
- Add comments only where they help explain non-obvious decisions.

---

## README Expectations
The generated project README should include:
- what the CLI does
- installation / local development steps
- required environment variables
- how to supply the OpenAPI spec
- example commands
- dry-run example
- schema inspection example
- testing instructions

---

## What Claude Should Do First
1. Inspect the provided OpenAPI / Swagger file.
2. Determine whether it is OpenAPI 2.0 or 3.x.
3. Identify auth scheme(s), tags, operationIds, request body styles, and pagination patterns.
4. Then scaffold the project around the real spec rather than making generic assumptions where avoidable.

If something in the spec is ambiguous, choose the simplest implementation that preserves forward progress.

