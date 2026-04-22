import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { runCliJson, resolveCliBin, CliError } from '../src/cli.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const CLI_BIN = path.resolve(REPO_ROOT, 'packages', 'cli', 'bin', 'run');

describe('resolveCliBin', () => {
  const saved = process.env.EDGESCAN_CLI_BIN;

  beforeEach(() => delete process.env.EDGESCAN_CLI_BIN);
  afterEach(() => {
    if (saved === undefined) delete process.env.EDGESCAN_CLI_BIN;
    else process.env.EDGESCAN_CLI_BIN = saved;
  });

  it('prefers EDGESCAN_CLI_BIN when set', () => {
    process.env.EDGESCAN_CLI_BIN = '/custom/path/to/bin';
    expect(resolveCliBin()).toBe('/custom/path/to/bin');
  });

  it('falls back to the workspace or monorepo default', () => {
    const resolved = resolveCliBin();
    expect(resolved).toMatch(/packages\/cli\/bin\/run$/);
  });
});

describe('runCliJson (integration — spawns the real CLI)', () => {
  it('parses stdout JSON on a successful command', async () => {
    const { data, invocation } = await runCliJson<{ total: number }>(
      ['schema', 'list', '--method', 'get', '--grep', 'listAssets'],
      { env: { EDGESCAN_CLI_BIN: CLI_BIN }, cwd: REPO_ROOT },
    );
    expect(invocation.exitCode).toBe(0);
    expect(typeof data.total).toBe('number');
    expect(data.total).toBeGreaterThanOrEqual(1);
  });

  it('wraps a non-zero exit as CliError with stderr and args', async () => {
    await expect(
      runCliJson(['schema', 'show', 'definitelyNotARealOperation'], {
        env: { EDGESCAN_CLI_BIN: CLI_BIN },
        cwd: REPO_ROOT,
      }),
    ).rejects.toThrowError(CliError);
  });
});
