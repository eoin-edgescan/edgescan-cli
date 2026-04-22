import { execa, type Options as ExecaOptions } from 'execa';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

/**
 * Resolve the edgescan-cli bin path. Order of precedence:
 *   1. EDGESCAN_CLI_BIN env var (absolute or relative to cwd)
 *   2. edgescan-cli package in the workspace, resolved via `require.resolve`
 *   3. Falls back to the monorepo-relative path (packages/mcp-server/dist → ../../cli/bin/run)
 */
export function resolveCliBin(): string {
  const fromEnv = process.env.EDGESCAN_CLI_BIN?.trim();
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.resolve(process.cwd(), fromEnv);
  }

  try {
    const pkgJson = require.resolve('edgescan-cli/package.json');
    const pkgDir = path.dirname(pkgJson);
    return path.join(pkgDir, 'bin', 'run');
  } catch {
    // Fall through to the monorepo-relative default.
  }

  return path.resolve(__dirname, '..', '..', 'cli', 'bin', 'run');
}

export interface RunCliOptions {
  /** Extra env overlaid on process.env (e.g. per-call EDGESCAN_API_TOKEN). */
  env?: Record<string, string | undefined>;
  /** Working directory for the CLI. Defaults to process.cwd() so .env loads normally. */
  cwd?: string;
  /** Timeout in ms. */
  timeout?: number;
}

export interface CliInvocation {
  args: string[];
  bin: string;
  exitCode: number;
  stdout: string;
  stderr: string;
}

export class CliError extends Error {
  constructor(
    message: string,
    public readonly invocation: CliInvocation,
  ) {
    super(message);
    this.name = 'CliError';
  }
}

/**
 * Run the CLI with args, require a 0 exit code, and parse stdout as JSON.
 *
 * stderr is returned on success (e.g. --verbose diagnostics) so the caller can
 * log it, but it is never mixed into the parsed result.
 */
export async function runCliJson<T = unknown>(
  args: string[],
  opts: RunCliOptions = {},
): Promise<{ data: T; stderr: string; invocation: CliInvocation }> {
  const bin = resolveCliBin();
  const execaOpts: ExecaOptions = {
    reject: false,
    cwd: opts.cwd,
    env: { ...process.env, ...opts.env } as Record<string, string>,
    timeout: opts.timeout,
    encoding: 'utf8',
  };

  const result = await execa(bin, args, execaOpts);
  const invocation: CliInvocation = {
    args,
    bin,
    exitCode: result.exitCode ?? -1,
    stdout: (result.stdout as string) ?? '',
    stderr: (result.stderr as string) ?? '',
  };

  if (invocation.exitCode !== 0) {
    const detail = invocation.stderr.trim() || invocation.stdout.trim() || '(no output)';
    throw new CliError(
      `edge-cli ${args.join(' ')} exited ${invocation.exitCode}: ${detail}`,
      invocation,
    );
  }

  try {
    return {
      data: JSON.parse(invocation.stdout) as T,
      stderr: invocation.stderr,
      invocation,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new CliError(
      `edge-cli ${args.join(' ')} did not emit valid JSON on stdout: ${reason}`,
      invocation,
    );
  }
}
