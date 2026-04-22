# edgescan-cli monorepo

Two packages, one repo:

| Package | Purpose |
| --- | --- |
| [`packages/cli`](packages/cli) | TypeScript CLI for the Edgescan API, driven by its OpenAPI spec. Source of truth for all business logic. |
| [`packages/mcp-server`](packages/mcp-server) | Thin MCP (Model Context Protocol) server that wraps CLI commands as tools, so MCP-capable clients (Claude Code, etc.) can drive the API. |

## Install

```sh
npm install          # installs both workspaces
npm run build        # builds both
npm test             # runs tests in both
```

Runtime config (API token, base URL, proxy) lives in a single `.env` at the repo
root — both the CLI and the MCP server pick it up when invoked from here.
See `.env.example` for the full list.

## Quick start

```sh
# CLI direct
./packages/cli/bin/run auth status --pretty
./packages/cli/bin/run schema list --method get --grep asset --pretty

# MCP server over stdio (prints nothing on stdout unless an MCP client is connected)
node packages/mcp-server/dist/index.js
```

See each package's README for detailed usage.
