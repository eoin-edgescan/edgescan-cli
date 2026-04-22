import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { resolveToken, maskToken } from '../src/core/auth/token';
import { ENV } from '../src/core/config/env';

describe('auth/token', () => {
  const original = process.env[ENV.TOKEN];

  beforeEach(() => {
    delete process.env[ENV.TOKEN];
  });

  afterEach(() => {
    if (original === undefined) delete process.env[ENV.TOKEN];
    else process.env[ENV.TOKEN] = original;
  });

  it('returns source=none when env var is unset', () => {
    const result = resolveToken();
    expect(result.source).toBe('none');
    expect(result.token).toBeUndefined();
    expect(result.envVar).toBe(ENV.TOKEN);
  });

  it('reads the token from the env var and trims whitespace', () => {
    process.env[ENV.TOKEN] = '  secret-token-value  ';
    const result = resolveToken();
    expect(result.source).toBe('env');
    expect(result.token).toBe('secret-token-value');
  });

  it('masks the token, preserving only the first and last 4 characters', () => {
    expect(maskToken('abcdefghijklmno')).toBe('abcd…lmno');
    expect(maskToken('short')).toBe('****');
    expect(maskToken(undefined)).toBe('<not set>');
  });
});
