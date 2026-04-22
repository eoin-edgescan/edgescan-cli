import { authStatusTool } from './auth-status.js';
import { schemaListTool } from './schema-list.js';
import { schemaShowTool } from './schema-show.js';
import { apiDryRunTool } from './api-dry-run.js';
import { apiCallTool } from './api-call.js';
import type { AnyToolDef } from './types.js';

export const TOOLS: readonly AnyToolDef[] = [
  authStatusTool,
  schemaListTool,
  schemaShowTool,
  apiDryRunTool,
  apiCallTool,
];

export type { AnyToolDef } from './types.js';
