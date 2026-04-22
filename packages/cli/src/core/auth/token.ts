import { ENV } from '../config/env';

export type TokenSource = 'env' | 'none';

export interface ResolvedToken {
  token: string | undefined;
  source: TokenSource;
  envVar: string;
}

export function resolveToken(): ResolvedToken {
  const fromEnv = process.env[ENV.TOKEN]?.trim();
  if (fromEnv) {
    return { token: fromEnv, source: 'env', envVar: ENV.TOKEN };
  }
  return { token: undefined, source: 'none', envVar: ENV.TOKEN };
}

export function maskToken(token: string | undefined): string {
  if (!token) return '<not set>';
  if (token.length <= 8) return '****';
  return `${token.slice(0, 4)}…${token.slice(-4)}`;
}
