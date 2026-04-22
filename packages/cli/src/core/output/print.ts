export interface PrintOptions {
  pretty?: boolean;
}

export function printJson(value: unknown, opts: PrintOptions = {}): void {
  const text = opts.pretty ? JSON.stringify(value, null, 2) : JSON.stringify(value);
  process.stdout.write(text + '\n');
}
