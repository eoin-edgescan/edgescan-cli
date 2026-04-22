# edgescan-cli

A TypeScript CLI for the Edgescan API, driven by its OpenAPI spec.

Inspired by the UX of the Google Workspace CLI: one entrypoint, discoverable
commands, JSON-by-default output, schema introspection, dry-run support, and
predictable exit codes.

> **Status:** Phases 1–3 complete. Auth, schema introspection, and generic
> request execution (`api call`) work end-to-end against any operation in the
> bundled Edgescan OpenAPI spec. Resource-oriented generated commands land in
> Phase 4.

## Requirements

- Node.js 20+
- npm (pnpm also works)

## Install

```sh
npm install
npm run build
```

This produces a working binary at `./bin/run`, registered in `package.json` as
`edge-cli` / `edgescan-cli`.

## Environment variables

| Variable              | Purpose                                                                      |
| --------------------- | ---------------------------------------------------------------------------- |
| `EDGESCAN_API_TOKEN`    | API token sent as the `X-API-TOKEN` header.                                |
| `APP_BASE_URL`          | Override the API base URL. Defaults to `https://live.edgescan.com/api`.    |
| `EDGESCAN_OPENAPI_SPEC` | Path to the OpenAPI spec. Defaults to `./openapi.json`. JSON or YAML.      |
| `HTTPS_PROXY`           | Route HTTPS requests through an HTTP proxy (e.g. `http://192.168.4.216:3128`). |
| `HTTP_PROXY`            | Same as above, for HTTP base URLs.                                         |
| `NO_PROXY`              | Comma-separated host list to bypass the proxy (e.g. `localhost,.internal`). |

A `.env` file in the directory where you run the CLI is loaded automatically
via [dotenv](https://github.com/motdotla/dotenv). Copy `.env.example` to `.env`
to get started:

```sh
cp .env.example .env
# then edit .env and set EDGESCAN_API_TOKEN
```

Variables already set in your shell take precedence over `.env`, so one-off
overrides still work:

```sh
EDGESCAN_API_TOKEN=other-token ./bin/run auth status
```

The OpenAPI spec at `./openapi.json` is the source of truth for operations,
parameters, and auth. Both JSON and YAML will be supported in Phase 2.

## Example commands

```sh
# Check whether a token is configured and where it was sourced from
./bin/run auth status
./bin/run auth status --pretty

# Show the masked token and its source (never prints the full token)
./bin/run auth print-token-source

# Top-level help
./bin/run --help
./bin/run auth --help
```

Schema introspection (Phase 2):

```sh
# List every operation discovered from openapi.json (JSON output)
./bin/run schema list --pretty

# Filter: method + substring search across operationId / path / summary
./bin/run schema list --method get --grep asset

# Show method, path, parameters, request body, and responses for an operation
./bin/run schema show listAssets --pretty

# Dump the full normalized operation as JSON
./bin/run schema raw listAssets
```

Generic request execution (Phase 3):

```sh
# Call any operation by operationId. Defaults to JSON output.
./bin/run api call listAssets --param limit=5 --pretty

# Path params are routed automatically based on the spec
./bin/run api call getAsset --param assetId=123

# Dry-run prints the resolved request (with auth header redacted) and exits
./bin/run api call createAsset --json '{"name":"example"}' --dry-run --pretty

# Request body from a file
./bin/run api call updateAsset --param assetId=123 --file ./body.json
```

Error output includes the HTTP status, operationId, and a hint to run
`schema show <operationId>` when something goes wrong.

## Testing

```sh
npm test
```

Vitest covers the core modules (starting with token resolution).

## Project layout

See `CLAUDE.md` in `.claude/` for the full architecture guidance. At a glance:

```txt
src/
  cli/
    base-command.ts
    commands/
      auth/      # auth status, auth print-token-source
      schema/    # schema list|show|raw (Phase 2)
      api/       # api call <operationId>   (Phase 3)
  core/
    openapi/     # loader.ts, normalize.ts  (Phase 2)
    auth/        # token.ts
    http/        # client.ts, request-builder.ts, errors.ts
    output/      # print.ts, redact.ts
    config/      # env.ts
  types/
  utils/
test/
```
