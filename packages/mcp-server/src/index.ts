#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { TOOLS, type AnyToolDef } from './tools/index.js';
import { CliError } from './cli.js';

const SERVER_NAME = 'edgescan-mcp';
const SERVER_VERSION = '0.1.0';

/** Keep the stdio stream reserved for MCP; everything else goes to stderr. */
function logStderr(message: string): void {
  process.stderr.write(`[${SERVER_NAME}] ${message}\n`);
}

function findTool(name: string): AnyToolDef | undefined {
  return TOOLS.find((t) => t.name === name);
}

async function main(): Promise<void> {
  const server = new Server(
    { name: SERVER_NAME, version: SERVER_VERSION },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOLS.map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: zodToJsonSchema(tool.inputSchema, {
        $refStrategy: 'none',
        target: 'jsonSchema7',
      }),
    })),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const tool = findTool(request.params.name);
    if (!tool) {
      throw new McpError(ErrorCode.MethodNotFound, `Unknown tool "${request.params.name}".`);
    }

    const parsed = tool.inputSchema.safeParse(request.params.arguments ?? {});
    if (!parsed.success) {
      throw new McpError(
        ErrorCode.InvalidParams,
        `Invalid arguments for ${tool.name}: ${parsed.error.message}`,
      );
    }

    try {
      const result = await tool.handler(parsed.data);
      return {
        content: [{ type: 'text', text: JSON.stringify(result) }],
      };
    } catch (err) {
      if (err instanceof CliError) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                error: err.message,
                exitCode: err.invocation.exitCode,
                stderr: err.invocation.stderr.trim() || undefined,
                args: err.invocation.args,
              }),
            },
          ],
        };
      }
      if (err instanceof McpError) throw err;
      const message = err instanceof Error ? err.message : String(err);
      throw new McpError(ErrorCode.InternalError, message);
    }
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  logStderr(`ready — ${TOOLS.length} tools registered`);
}

main().catch((err) => {
  logStderr(`fatal: ${err instanceof Error ? err.stack ?? err.message : String(err)}`);
  process.exit(1);
});
