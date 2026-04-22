import path from 'node:path';
import { existsSync } from 'node:fs';
import SwaggerParser from '@apidevtools/swagger-parser';
import type { OpenAPIV3 } from 'openapi-types';
import { getSpecPath } from '../config/env';

export interface LoadSpecOptions {
  path?: string;
  cwd?: string;
}

let cached: { resolvedPath: string; doc: OpenAPIV3.Document } | undefined;

export async function loadSpec(opts: LoadSpecOptions = {}): Promise<OpenAPIV3.Document> {
  const resolvedPath = resolveSpecPath(opts);

  if (cached && cached.resolvedPath === resolvedPath) {
    return cached.doc;
  }

  if (!existsSync(resolvedPath)) {
    throw new Error(
      `OpenAPI spec not found at "${resolvedPath}". ` +
        `Set ${'EDGESCAN_OPENAPI_SPEC'} or pass --spec <path>.`,
    );
  }

  const parsed = (await SwaggerParser.dereference(resolvedPath)) as OpenAPIV3.Document;

  if (!parsed.openapi || !parsed.openapi.startsWith('3.')) {
    throw new Error(
      `Unsupported OpenAPI version (${parsed.openapi ?? 'unknown'}). Only OpenAPI 3.x is supported.`,
    );
  }

  cached = { resolvedPath, doc: parsed };
  return parsed;
}

export function resolveSpecPath(opts: LoadSpecOptions = {}): string {
  const raw = opts.path ?? getSpecPath();
  const cwd = opts.cwd ?? process.cwd();
  return path.isAbsolute(raw) ? raw : path.resolve(cwd, raw);
}

export function clearSpecCache(): void {
  cached = undefined;
}
