const SENSITIVE_HEADER_NAMES = new Set([
  'authorization',
  'x-api-token',
  'x-api-key',
  'cookie',
  'set-cookie',
]);

export function redactHeaders(headers: Record<string, string | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (value === undefined) continue;
    out[key] = SENSITIVE_HEADER_NAMES.has(key.toLowerCase()) ? '<redacted>' : value;
  }
  return out;
}
