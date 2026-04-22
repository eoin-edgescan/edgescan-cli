import { z } from 'zod';
import { runCliJson } from '../cli.js';
import type { ToolDef } from './types.js';

const inputSchema = z
  .object({
    operationId: z
      .string()
      .min(1)
      .describe('OpenAPI operationId (e.g. "listAssets"). Use schema_list to discover.'),
  })
  .strict();

export const schemaShowTool: ToolDef<typeof inputSchema> = {
  name: 'schema_show',
  description:
    'Show the method, path, tags, parameters, request body schema, and response schemas for a single Edgescan operation. Side-effect free.',
  inputSchema,
  async handler(input) {
    const { data } = await runCliJson<unknown>(['schema', 'show', input.operationId]);
    return data;
  },
};
