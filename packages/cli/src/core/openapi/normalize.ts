import type { OpenAPIV3 } from 'openapi-types';
import {
  HTTP_METHODS,
  HttpMethod,
  NormalizedOperation,
  NormalizedParameter,
  NormalizedRequestBody,
  NormalizedResponse,
  NormalizedSpec,
  ParameterLocation,
} from './types';

export function normalizeSpec(doc: OpenAPIV3.Document): NormalizedSpec {
  const operations: NormalizedOperation[] = [];
  const paths = doc.paths ?? {};

  for (const [pathKey, pathItem] of Object.entries(paths)) {
    if (!pathItem) continue;

    const pathLevelParams = (pathItem.parameters ?? []) as OpenAPIV3.ParameterObject[];

    for (const method of HTTP_METHODS) {
      const op = pathItem[method];
      if (!op) continue;
      operations.push(
        normalizeOperation(pathKey, method, op as OpenAPIV3.OperationObject, pathLevelParams),
      );
    }
  }

  const byOperationId = new Map<string, NormalizedOperation>();
  for (const op of operations) {
    byOperationId.set(op.operationId, op);
  }

  operations.sort((a, b) => a.operationId.localeCompare(b.operationId));

  return {
    info: {
      title: doc.info.title,
      version: doc.info.version,
      description: doc.info.description,
    },
    servers: (doc.servers ?? []).map((s) => s.url),
    operations,
    byOperationId,
  };
}

function normalizeOperation(
  path: string,
  method: HttpMethod,
  op: OpenAPIV3.OperationObject,
  pathLevelParams: OpenAPIV3.ParameterObject[],
): NormalizedOperation {
  const operationId = op.operationId ?? synthesizeOperationId(method, path);

  const opParams = (op.parameters ?? []) as OpenAPIV3.ParameterObject[];
  const mergedParams = mergeParameters(pathLevelParams, opParams);

  return {
    operationId,
    method,
    path,
    tags: op.tags ?? [],
    summary: op.summary,
    description: op.description,
    deprecated: Boolean(op.deprecated),
    parameters: mergedParams.map(normalizeParameter),
    requestBody: normalizeRequestBody(op.requestBody as OpenAPIV3.RequestBodyObject | undefined),
    responses: normalizeResponses(op.responses),
  };
}

function mergeParameters(
  pathLevel: OpenAPIV3.ParameterObject[],
  opLevel: OpenAPIV3.ParameterObject[],
): OpenAPIV3.ParameterObject[] {
  // Operation-level parameters override path-level with the same (name, in) pair.
  const seen = new Set<string>();
  const out: OpenAPIV3.ParameterObject[] = [];
  for (const p of opLevel) {
    seen.add(`${p.in}:${p.name}`);
    out.push(p);
  }
  for (const p of pathLevel) {
    if (!seen.has(`${p.in}:${p.name}`)) out.push(p);
  }
  return out;
}

function normalizeParameter(p: OpenAPIV3.ParameterObject): NormalizedParameter {
  return {
    name: p.name,
    in: p.in as ParameterLocation,
    required: Boolean(p.required),
    description: p.description,
    schema: p.schema,
    example: p.example,
  };
}

function normalizeRequestBody(
  body: OpenAPIV3.RequestBodyObject | undefined,
): NormalizedRequestBody | undefined {
  if (!body) return undefined;
  const content = body.content ?? {};
  const contentTypes = Object.keys(content);
  const schemaByContentType: Record<string, unknown> = {};
  for (const [ct, mediaType] of Object.entries(content)) {
    schemaByContentType[ct] = mediaType.schema;
  }
  return {
    required: Boolean(body.required),
    description: body.description,
    contentTypes,
    schemaByContentType,
  };
}

function normalizeResponses(
  responses: OpenAPIV3.ResponsesObject | undefined,
): NormalizedResponse[] {
  if (!responses) return [];
  const out: NormalizedResponse[] = [];
  for (const [statusCode, response] of Object.entries(responses)) {
    const r = response as OpenAPIV3.ResponseObject;
    const content = r.content ?? {};
    const contentTypes = Object.keys(content);
    const schemaByContentType: Record<string, unknown> = {};
    for (const [ct, mediaType] of Object.entries(content)) {
      schemaByContentType[ct] = mediaType.schema;
    }
    out.push({
      statusCode,
      description: r.description,
      contentTypes,
      schemaByContentType,
    });
  }
  return out.sort((a, b) => a.statusCode.localeCompare(b.statusCode));
}

function synthesizeOperationId(method: HttpMethod, path: string): string {
  const cleaned = path
    .replace(/\.json$/, '')
    .replace(/[{}]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${method}_${cleaned}`;
}
