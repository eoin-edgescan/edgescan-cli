export type HttpMethod = 'get' | 'post' | 'put' | 'delete' | 'patch' | 'head' | 'options';

export const HTTP_METHODS: HttpMethod[] = [
  'get',
  'post',
  'put',
  'delete',
  'patch',
  'head',
  'options',
];

export type ParameterLocation = 'query' | 'path' | 'header' | 'cookie';

export interface NormalizedParameter {
  name: string;
  in: ParameterLocation;
  required: boolean;
  description?: string;
  schema?: unknown;
  example?: unknown;
}

export interface NormalizedRequestBody {
  required: boolean;
  description?: string;
  contentTypes: string[];
  schemaByContentType: Record<string, unknown>;
}

export interface NormalizedResponse {
  statusCode: string;
  description?: string;
  contentTypes: string[];
  schemaByContentType: Record<string, unknown>;
}

export interface NormalizedOperation {
  operationId: string;
  method: HttpMethod;
  path: string;
  tags: string[];
  summary?: string;
  description?: string;
  deprecated: boolean;
  parameters: NormalizedParameter[];
  requestBody?: NormalizedRequestBody;
  responses: NormalizedResponse[];
}

export interface NormalizedSpec {
  info: {
    title: string;
    version: string;
    description?: string;
  };
  servers: string[];
  operations: NormalizedOperation[];
  byOperationId: Map<string, NormalizedOperation>;
}
