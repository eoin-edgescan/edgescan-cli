import { runCliJson } from '../cli.js';
import type { ToolDef } from './types.js';
import { apiCallInputSchema, buildApiCallArgs } from './api-args.js';

export const apiDryRunTool: ToolDef<typeof apiCallInputSchema> = {
  name: 'api_dry_run',
  description:
    'Preview the HTTP request for any Edgescan operation without sending it. Returns the resolved method, URL, query params, redacted headers, and body. Use this to verify inputs before calling api_call. Side-effect free.',
  inputSchema: apiCallInputSchema,
  async handler(input) {
    const args = ['api', 'call', ...buildApiCallArgs(input), '--dry-run'];
    const { data } = await runCliJson<unknown>(args);
    return data;
  },
};
