import { z } from 'zod';

/** Shared schema fragment for api_call and api_dry_run. */
export const apiCallInputSchema = z
  .object({
    operationId: z
      .string()
      .min(1)
      .describe('OpenAPI operationId to invoke (e.g. "listAssets", "getAsset").'),
    params: z
      .record(z.union([z.string(), z.number(), z.boolean(), z.array(z.union([z.string(), z.number(), z.boolean()]))]))
      .optional()
      .describe(
        'Path/query/header parameters for the operation, as a key→value map. Values may be strings, numbers, booleans, or arrays for repeated query params. The CLI routes each entry to the correct location based on the spec.',
      ),
    body: z
      .unknown()
      .optional()
      .describe('Optional JSON request body. Passed verbatim for operations that accept one.'),
    timeoutSeconds: z
      .number()
      .int()
      .min(1)
      .max(600)
      .optional()
      .describe('Request timeout in seconds. Defaults to the CLI default (30s).'),
  })
  .strict();

export type ApiCallInput = z.infer<typeof apiCallInputSchema>;

/** Convert the normalized input into the CLI argv suffix after ["api", "call"]. */
export function buildApiCallArgs(input: ApiCallInput): string[] {
  const args: string[] = [input.operationId];

  if (input.params) {
    for (const [key, value] of Object.entries(input.params)) {
      if (Array.isArray(value)) {
        for (const v of value) args.push('--param', `${key}=${stringify(v)}`);
      } else {
        args.push('--param', `${key}=${stringify(value)}`);
      }
    }
  }

  if (input.body !== undefined) {
    args.push('--json', JSON.stringify(input.body));
  }

  if (input.timeoutSeconds !== undefined) {
    args.push('--timeout', String(input.timeoutSeconds));
  }

  return args;
}

function stringify(v: string | number | boolean): string {
  return typeof v === 'string' ? v : String(v);
}
