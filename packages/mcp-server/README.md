# @edgescan/mcp-server

An MCP (Model Context Protocol) server that exposes the `edgescan-cli` as a set
of tools over stdio. The CLI stays the source of truth for all business logic;
this server is a thin wrapper that spawns CLI commands and relays their JSON
output to an MCP client (Claude Code, Claude Desktop, Cursor, etc.).

## Tools

| Tool | Wraps | Side effects | Description |
| --- | --- | --- | --- |
| `auth_status` | `auth status` | none | Current token source (masked), base URL, and active proxy. |
| `schema_list` | `schema list` | none | Operations discovered from the OpenAPI spec. Filter by `tag`, `method`, or `grep`. |
| `schema_show` | `schema show <id>` | none | Method, path, parameters, body schema, response schemas. |
| `api_dry_run` | `api call <id> --dry-run` | none | Resolved request preview (method, URL, query, redacted headers, body). |
| `api_call` | `api call <id>` | **yes** | Executes the operation for real. Prefer `api_dry_run` first. |

All tools return plain JSON inside an MCP text content block.

## Build and run

From the monorepo root:

```sh
npm install
npm run build --workspace @edgescan/mcp-server

# Start the server (speaks MCP over stdio; no output on stdout until a client connects)
node packages/mcp-server/dist/index.js
```

The server logs diagnostics to **stderr only** — stdout is reserved for the MCP
transport.

## Config knobs

| Env var | Purpose |
| --- | --- |
| `EDGESCAN_CLI_BIN` | Absolute path to `edge-cli` binary. Normally auto-resolved. |
| `EDGESCAN_API_TOKEN`, `APP_BASE_URL`, `HTTPS_PROXY`, … | Consumed by the CLI child process — set them in the repo-root `.env` or in your shell. |

## Using with Claude Code

Register the server in your MCP config. From this repo:

```jsonc
{
  "mcpServers": {
    "edgescan": {
      "command": "node",
      "args": ["packages/mcp-server/dist/index.js"],
      "cwd": "/Users/you/Development/edgescan-cli"
    }
  }
}
```

```
claude mcp add edge-cli \
      -e 'EDGESCAN_API_TOKEN=<TOKEN>' \
      -e APP_BASE_URL=<BASE_URL> \
      -e HTTPS_PROXY=<PROXY> \
      -- node <DEV_PATH>/edgescan-cli/packages/mcp-server/dist/index.js
```

Setting `cwd` to the repo root means the CLI child process reads the same
`.env` you already use interactively.

## Quick manual check (no Claude required)

The server speaks newline-delimited JSON-RPC on stdin/stdout. A tiny smoke test
that lists tools:

```sh
(
  printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"smoke","version":"0"}}}'
  printf '%s\n' '{"jsonrpc":"2.0","method":"notifications/initialized"}'
  printf '%s\n' '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
  sleep 1
) | node packages/mcp-server/dist/index.js | head -n 5
```

You should see an initialize response followed by a `tools/list` response with
five tools.

## Tests

```sh
npm test --workspace @edgescan/mcp-server
```

The test suite includes unit tests for the argv builder and integration tests
that spawn the real CLI.
