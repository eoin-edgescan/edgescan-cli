import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import { loadSpec, clearSpecCache } from '../src/core/openapi/loader';
import { normalizeSpec } from '../src/core/openapi/normalize';
import { loadNormalized } from '../src/core/openapi';

const SPEC_PATH = path.resolve(__dirname, '..', 'openapi.json');

describe('openapi loader + normalize', () => {
  beforeEach(() => clearSpecCache());

  it('loads and dereferences the OpenAPI 3 spec', async () => {
    const doc = await loadSpec({ path: SPEC_PATH });
    expect(doc.openapi).toMatch(/^3\./);
    expect(doc.info.title).toBe('Edgescan User API');
    expect(Object.keys(doc.paths ?? {}).length).toBeGreaterThan(50);
  });

  it('throws a helpful error when the spec is missing', async () => {
    await expect(loadSpec({ path: '/nonexistent/openapi.json' })).rejects.toThrow(
      /OpenAPI spec not found/,
    );
  });

  it('normalizes every path+method into an operation (including ones without an operationId)', async () => {
    const doc = await loadSpec({ path: SPEC_PATH });
    const spec = normalizeSpec(doc);
    // 162 total in the Edgescan spec: 85 with explicit operationIds, 77 synthesized.
    expect(spec.operations.length).toBe(162);
    expect(spec.byOperationId.size).toBe(162);
    expect(spec.info.title).toBe('Edgescan User API');
  });

  it('synthesizes an operationId when the spec omits one', async () => {
    const spec = await loadNormalized({ path: SPEC_PATH });
    const synthesized = spec.operations.filter((o) => /^[a-z]+_/.test(o.operationId));
    expect(synthesized.length).toBeGreaterThan(0);
    // Every synthesized id should still round-trip via byOperationId.
    for (const op of synthesized) {
      expect(spec.byOperationId.get(op.operationId)).toBe(op);
    }
  });

  it('dereferences parameter $refs before normalization', async () => {
    const spec = await loadNormalized({ path: SPEC_PATH });
    const listAssets = spec.byOperationId.get('listAssets');
    expect(listAssets).toBeDefined();
    expect(listAssets!.method).toBe('get');
    expect(listAssets!.path).toBe('/v1/assets.json');

    const paramNames = listAssets!.parameters.map((p) => p.name);
    expect(paramNames).toContain('offset');
    expect(paramNames).toContain('limit');
    const offset = listAssets!.parameters.find((p) => p.name === 'offset')!;
    expect(offset.in).toBe('query');
    expect(offset.schema).toBeDefined();
  });

  it('normalizes request bodies by content type', async () => {
    const spec = await loadNormalized({ path: SPEC_PATH });
    const createAsset = spec.byOperationId.get('createAsset');
    expect(createAsset).toBeDefined();
    expect(createAsset!.method).toBe('post');
    expect(createAsset!.requestBody?.contentTypes).toContain('application/json');
    expect(createAsset!.requestBody?.schemaByContentType['application/json']).toBeDefined();
  });

  it('normalizes responses and sorts operations by operationId', async () => {
    const spec = await loadNormalized({ path: SPEC_PATH });
    const ids = spec.operations.map((o) => o.operationId);
    const sorted = [...ids].sort((a, b) => a.localeCompare(b));
    expect(ids).toEqual(sorted);

    const listAssets = spec.byOperationId.get('listAssets')!;
    const ok = listAssets.responses.find((r) => r.statusCode === '200');
    expect(ok).toBeDefined();
    expect(ok!.contentTypes).toContain('application/json');
  });
});
