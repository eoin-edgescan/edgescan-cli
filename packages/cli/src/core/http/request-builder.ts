import type { NormalizedOperation, NormalizedParameter } from '../openapi/types';
import { AUTH_HEADER } from './client';

export interface ResolvedRequest {
  operationId: string;
  method: string;
  baseUrl: string;
  path: string;
  url: string;
  query: Record<string, string | string[]>;
  headers: Record<string, string>;
  body?: unknown;
  bodyContentType?: string;
}

export interface BuildRequestInput {
  operation: NormalizedOperation;
  baseUrl: string;
  params: ParamValue[];
  body?: unknown;
  bodyContentType?: string;
  token?: string;
}

export interface ParamValue {
  name: string;
  value: string;
}

export class RequestBuildError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RequestBuildError';
  }
}

export function parseParamEntries(entries: string[] | undefined): ParamValue[] {
  if (!entries) return [];
  return entries.map((raw) => {
    const eq = raw.indexOf('=');
    if (eq <= 0) {
      throw new RequestBuildError(
        `Invalid --param "${raw}". Expected key=value (the key must be non-empty).`,
      );
    }
    return { name: raw.slice(0, eq), value: raw.slice(eq + 1) };
  });
}

export function buildRequest(input: BuildRequestInput): ResolvedRequest {
  const { operation, baseUrl, params, body, bodyContentType, token } = input;

  const byName = indexParameters(operation.parameters);
  const pathValues: Record<string, string> = {};
  const query: Record<string, string | string[]> = {};
  const headers: Record<string, string> = {};

  for (const { name, value } of params) {
    const def = byName.get(name);
    if (!def) {
      throw new RequestBuildError(
        `Unknown parameter "${name}" for operation "${operation.operationId}". ` +
          `Run "schema show ${operation.operationId}" to see available parameters.`,
      );
    }
    switch (def.in) {
      case 'path':
        pathValues[name] = value;
        break;
      case 'query':
        mergeQuery(query, name, value);
        break;
      case 'header':
        headers[name] = value;
        break;
      case 'cookie':
        throw new RequestBuildError(`Cookie parameters are not supported yet ("${name}").`);
    }
  }

  assertRequiredPathParams(operation, pathValues);

  const resolvedPath = substitutePathParams(operation.path, pathValues);

  if (body !== undefined && !operation.requestBody) {
    throw new RequestBuildError(
      `Operation "${operation.operationId}" does not accept a request body.`,
    );
  }

  const resolvedContentType = resolveContentType(operation, body, bodyContentType);

  if (resolvedContentType) {
    headers['Content-Type'] = resolvedContentType;
  }
  if (token) {
    headers[AUTH_HEADER] = token;
  }

  return {
    operationId: operation.operationId,
    method: operation.method.toUpperCase(),
    baseUrl,
    path: resolvedPath,
    url: joinUrl(baseUrl, resolvedPath),
    query,
    headers,
    body,
    bodyContentType: resolvedContentType,
  };
}

function indexParameters(parameters: NormalizedParameter[]): Map<string, NormalizedParameter> {
  const out = new Map<string, NormalizedParameter>();
  for (const p of parameters) out.set(p.name, p);
  return out;
}

function mergeQuery(
  query: Record<string, string | string[]>,
  name: string,
  value: string,
): void {
  const existing = query[name];
  if (existing === undefined) {
    query[name] = value;
  } else if (Array.isArray(existing)) {
    existing.push(value);
  } else {
    query[name] = [existing, value];
  }
}

function assertRequiredPathParams(
  operation: NormalizedOperation,
  pathValues: Record<string, string>,
): void {
  const missing = operation.parameters
    .filter((p) => p.in === 'path' && p.required && pathValues[p.name] === undefined)
    .map((p) => p.name);
  if (missing.length > 0) {
    throw new RequestBuildError(
      `Missing required path parameter(s) for "${operation.operationId}": ` +
        missing.map((n) => `--param ${n}=<value>`).join(', '),
    );
  }
}

function substitutePathParams(path: string, values: Record<string, string>): string {
  return path.replace(/\{([^}]+)\}/g, (_, name) => {
    const v = values[name];
    if (v === undefined) return `{${name}}`;
    return encodeURIComponent(v);
  });
}

function resolveContentType(
  operation: NormalizedOperation,
  body: unknown,
  explicit: string | undefined,
): string | undefined {
  if (body === undefined) return undefined;
  if (explicit) return explicit;
  const spec = operation.requestBody?.contentTypes ?? [];
  if (spec.includes('application/json')) return 'application/json';
  return spec[0] ?? 'application/json';
}

function joinUrl(base: string, path: string): string {
  const b = base.endsWith('/') ? base.slice(0, -1) : base;
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${b}${p}`;
}
