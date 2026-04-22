import axios, { AxiosInstance } from 'axios';
import { getBaseUrl } from '../config/env';
import { createProxyAgent, resolveProxyUrl } from './proxy';

export const AUTH_HEADER = 'X-API-TOKEN';

export const DEFAULT_TIMEOUT_MS = 30_000;

export interface ClientOptions {
  token?: string;
  baseUrl?: string;
  timeoutMs?: number;
}

export interface ClientMeta {
  baseUrl: string;
  proxyUrl: string | undefined;
}

export function createHttpClient(opts: ClientOptions = {}): AxiosInstance & { meta: ClientMeta } {
  const baseURL = opts.baseUrl ?? getBaseUrl();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (opts.token) {
    headers[AUTH_HEADER] = opts.token;
  }
  const proxyUrl = resolveProxyUrl(baseURL);
  const httpsAgent = proxyUrl ? createProxyAgent(proxyUrl) : undefined;

  const instance = axios.create({
    baseURL,
    headers,
    timeout: opts.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    validateStatus: () => true,
    httpsAgent,
    httpAgent: httpsAgent,
    // Disable axios's built-in proxy handling since we wire an agent directly.
    proxy: false,
  }) as AxiosInstance & { meta: ClientMeta };

  instance.meta = { baseUrl: baseURL, proxyUrl };
  return instance;
}
