import path from 'node:path';
import { describe, it, expect, beforeAll } from 'vitest';
import { loadNormalized } from '../src/core/openapi';
import type { NormalizedSpec } from '../src/core/openapi/types';
import {
  buildRequest,
  parseParamEntries,
  RequestBuildError,
} from '../src/core/http/request-builder';

const SPEC_PATH = path.resolve(__dirname, '..', 'openapi.json');
const BASE_URL = 'https://example.test/api';

let spec: NormalizedSpec;

beforeAll(async () => {
  spec = await loadNormalized({ path: SPEC_PATH });
});

describe('parseParamEntries', () => {
  it('splits on the first =', () => {
    expect(parseParamEntries(['filter=foo=bar'])).toEqual([{ name: 'filter', value: 'foo=bar' }]);
  });

  it('rejects entries without a key', () => {
    expect(() => parseParamEntries(['=value'])).toThrow(RequestBuildError);
    expect(() => parseParamEntries(['novalue'])).toThrow(RequestBuildError);
  });

  it('returns [] for undefined', () => {
    expect(parseParamEntries(undefined)).toEqual([]);
  });
});

describe('buildRequest', () => {
  it('routes query params and injects the X-API-TOKEN header', () => {
    const op = spec.byOperationId.get('listAssets')!;
    const req = buildRequest({
      operation: op,
      baseUrl: BASE_URL,
      params: parseParamEntries(['limit=5', 'offset=10']),
      token: 'secret',
    });

    expect(req.method).toBe('GET');
    expect(req.path).toBe('/v1/assets.json');
    expect(req.url).toBe('https://example.test/api/v1/assets.json');
    expect(req.query).toEqual({ limit: '5', offset: '10' });
    expect(req.headers['X-API-TOKEN']).toBe('secret');
    expect(req.body).toBeUndefined();
  });

  it('substitutes required path params and URL-encodes values', () => {
    const op = spec.byOperationId.get('getAsset')!;
    const req = buildRequest({
      operation: op,
      baseUrl: BASE_URL,
      params: parseParamEntries(['assetId=1 2/3']),
      token: 't',
    });
    expect(req.path).toBe('/v1/assets/1%202%2F3.json');
  });

  it('errors when a required path param is missing', () => {
    const op = spec.byOperationId.get('getAsset')!;
    expect(() =>
      buildRequest({
        operation: op,
        baseUrl: BASE_URL,
        params: [],
        token: 't',
      }),
    ).toThrow(/Missing required path parameter.*assetId/);
  });

  it('errors on unknown params with a hint to run schema show', () => {
    const op = spec.byOperationId.get('listAssets')!;
    expect(() =>
      buildRequest({
        operation: op,
        baseUrl: BASE_URL,
        params: parseParamEntries(['notAThing=1']),
        token: 't',
      }),
    ).toThrow(/Unknown parameter "notAThing".*schema show listAssets/);
  });

  it('repeats a query param into an array when passed twice', () => {
    const op = spec.byOperationId.get('listAssets')!;
    const req = buildRequest({
      operation: op,
      baseUrl: BASE_URL,
      params: parseParamEntries(['limit=1', 'limit=2']),
      token: 't',
    });
    expect(req.query.limit).toEqual(['1', '2']);
  });

  it('sets Content-Type from the request body spec and attaches the body', () => {
    const op = spec.byOperationId.get('createAsset')!;
    const req = buildRequest({
      operation: op,
      baseUrl: BASE_URL,
      params: [],
      body: { name: 'x' },
      token: 't',
    });
    expect(req.method).toBe('POST');
    expect(req.headers['Content-Type']).toBe('application/json');
    expect(req.body).toEqual({ name: 'x' });
  });

  it('errors when a body is supplied for an operation that does not accept one', () => {
    const op = spec.byOperationId.get('listAssets')!;
    expect(() =>
      buildRequest({
        operation: op,
        baseUrl: BASE_URL,
        params: [],
        body: { nope: true },
        token: 't',
      }),
    ).toThrow(/does not accept a request body/);
  });

  it('omits the auth header when no token is provided (dry-run without auth)', () => {
    const op = spec.byOperationId.get('listAssets')!;
    const req = buildRequest({ operation: op, baseUrl: BASE_URL, params: [] });
    expect(req.headers['X-API-TOKEN']).toBeUndefined();
  });
});
