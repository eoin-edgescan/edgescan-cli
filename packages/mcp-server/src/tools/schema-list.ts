import { z } from 'zod';
import { runCliJson } from '../cli.js';
import type { ToolDef } from './types.js';

const inputSchema = z
  .object({
    tag: z.string().optional().describe('Filter by OpenAPI tag.'),
    method: z
      .enum(['get', 'post', 'put', 'delete', 'patch', 'head', 'options'])
      .optional()
      .describe('Filter by HTTP method (lowercase).'),
    grep: z
      .string()
      .optional()
      .describe('Substring filter applied to operationId, path, and summary.'),
  })
  .strict();

interface SchemaListResponse {
  total: number;
  operations: Array<{
    operationId: string;
    method: string;
    path: string;
    summary?: string;
    tags: string[];
    deprecated?: boolean;
  }>;
}

export const schemaListTool: ToolDef<typeof inputSchema> = {
  name: 'schema_list',
  description:
    'List Edgescan API operations discovered from the OpenAPI spec. Supports filtering by tag, HTTP method, or a substring match against operationId/path/summary. Side-effect free.',
  inputSchema,
  async handler(input) {
    const args = ['schema', 'list'];
    if (input.tag) args.push('--tag', input.tag);
    if (input.method) args.push('--method', input.method);
    if (input.grep) args.push('--grep', input.grep);
    const { data } = await runCliJson<SchemaListResponse>(args);
    return data;
  },
};
