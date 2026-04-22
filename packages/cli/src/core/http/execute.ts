import axios from 'axios';
import { createHttpClient } from './client';
import { ApiError } from './errors';
import { redactHeaders } from '../output/redact';
import type { ResolvedRequest } from './request-builder';

export interface ExecuteOptions {
  timeoutMs?: number;
  onDebug?: (line: string) => void;
}

export interface DryRunEnvelope {
  dryRun: true;
  operationId: string;
  method: string;
  url: string;
  query: Record<string, string | string[]>;
  headers: Record<string, string>;
  body?: unknown;
  bodyContentType?: string;
}

export interface ExecuteResult {
  status: number;
  statusText: string;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
}

export function describeDryRun(req: ResolvedRequest): DryRunEnvelope {
  return {
    dryRun: true,
    operationId: req.operationId,
    method: req.method,
    url: req.url,
    query: req.query,
    headers: redactHeaders(req.headers),
    body: req.body,
    bodyContentType: req.bodyContentType,
  };
}

export async function executeRequest(
  req: ResolvedRequest,
  opts: ExecuteOptions = {},
): Promise<ExecuteResult> {
  const client = createHttpClient({ baseUrl: req.baseUrl, timeoutMs: opts.timeoutMs });
  const debug = opts.onDebug;

  debug?.(`→ ${req.method} ${req.url}`);
  if (client.meta.proxyUrl) debug?.(`  proxy: ${client.meta.proxyUrl}`);
  if (Object.keys(req.query).length > 0) debug?.(`  query: ${JSON.stringify(req.query)}`);
  debug?.(`  headers: ${JSON.stringify(redactHeaders(req.headers))}`);
  if (req.body !== undefined) debug?.(`  body: ${JSON.stringify(req.body)}`);
  const startedAt = Date.now();

  let response;
  try {
    response = await client.request({
      method: req.method,
      url: req.path,
      params: req.query,
      headers: req.headers,
      data: req.body,
    });
  } catch (err) {
    if (axios.isAxiosError(err) && err.code === 'ECONNABORTED') {
      throw new ApiError(
        `Request timed out after ${client.defaults.timeout}ms for operation "${req.operationId}". ` +
          `Retry with --timeout <seconds> or check network connectivity to ${req.baseUrl}.`,
        undefined,
        req.operationId,
      );
    }
    if (axios.isAxiosError(err)) {
      throw new ApiError(
        `Network error (${err.code ?? 'unknown'}) for operation "${req.operationId}": ${err.message}`,
        undefined,
        req.operationId,
      );
    }
    throw err;
  }

  debug?.(`← ${response.status} ${response.statusText} (${Date.now() - startedAt}ms)`);

  const result: ExecuteResult = {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers as Record<string, string | string[] | undefined>,
    body: response.data,
  };

  if (response.status >= 400) {
    throw new ApiError(
      buildApiErrorMessage(req.operationId, response.status, response.statusText),
      response.status,
      req.operationId,
      response.data,
    );
  }

  return result;
}

function buildApiErrorMessage(operationId: string, status: number, statusText: string): string {
  const tail = statusText ? `${status} ${statusText}` : `${status}`;
  return (
    `Request failed (${tail}) for operation "${operationId}". ` +
    `Run "schema show ${operationId}" to inspect required auth and parameters.`
  );
}
