import { runCliJson } from '../cli.js';
import type { ToolDef } from './types.js';
import { apiCallInputSchema, buildApiCallArgs } from './api-args.js';

export const apiCallTool: ToolDef<typeof apiCallInputSchema> = {
  name: 'api_call',
  description:
    'Execute an Edgescan API operation for real. Writes/mutations happen. Prefer api_dry_run first to verify the resolved request. Returns the API response body on success, or a structured error (with HTTP status) on failure.',
  inputSchema: apiCallInputSchema,
  async handler(input) {
    const args = ['api', 'call', ...buildApiCallArgs(input)];
    const { data } = await runCliJson<unknown>(args);
    return data;
  },
};
