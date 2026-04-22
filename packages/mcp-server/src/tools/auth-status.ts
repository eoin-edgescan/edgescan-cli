import { z } from 'zod';
import { runCliJson } from '../cli.js';
import type { ToolDef } from './types.js';

const inputSchema = z.object({}).strict();

export const authStatusTool: ToolDef<typeof inputSchema> = {
  name: 'auth_status',
  description:
    'Report the current Edgescan CLI configuration: whether an API token is set, where it was sourced from (masked), the active base URL, and any HTTPS proxy in effect. Side-effect free — does not hit the API.',
  inputSchema,
  async handler() {
    try {
      const { data } = await runCliJson<unknown>(['auth', 'status']);
      return data;
    } catch (err) {
      // `auth status` exits with 2 when no token is configured but still emits
      // the status JSON on stdout. Re-read that on the CliError and return it
      // as a normal (unauthenticated) result rather than a tool error.
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('exited 2')) {
        const invocation = (err as { invocation?: { stdout?: string } }).invocation;
        if (invocation?.stdout) {
          try {
            return JSON.parse(invocation.stdout);
          } catch {
            // fall through to rethrow
          }
        }
      }
      throw err;
    }
  },
};
