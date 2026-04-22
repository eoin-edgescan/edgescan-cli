import type { z } from 'zod';

export interface ToolDef<Schema extends z.ZodType> {
  name: string;
  description: string;
  inputSchema: Schema;
  handler: (input: z.infer<Schema>) => Promise<unknown>;
}

export type AnyToolDef = {
  name: string;
  description: string;
  inputSchema: z.ZodType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handler: (input: any) => Promise<unknown>;
};
