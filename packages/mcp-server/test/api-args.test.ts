import { describe, it, expect } from 'vitest';
import { buildApiCallArgs } from '../src/tools/api-args.js';

describe('buildApiCallArgs', () => {
  it('emits operationId alone when nothing else is set', () => {
    expect(buildApiCallArgs({ operationId: 'listAssets' })).toEqual(['listAssets']);
  });

  it('flattens param map into repeated --param key=value args', () => {
    const args = buildApiCallArgs({
      operationId: 'listAssets',
      params: { limit: 5, offset: '10', active: true },
    });
    expect(args).toEqual([
      'listAssets',
      '--param', 'limit=5',
      '--param', 'offset=10',
      '--param', 'active=true',
    ]);
  });

  it('repeats --param when a value is an array', () => {
    const args = buildApiCallArgs({
      operationId: 'listAssets',
      params: { tag: ['a', 'b', 'c'] },
    });
    expect(args).toEqual([
      'listAssets',
      '--param', 'tag=a',
      '--param', 'tag=b',
      '--param', 'tag=c',
    ]);
  });

  it('serializes the body as JSON via --json', () => {
    const args = buildApiCallArgs({
      operationId: 'createAsset',
      body: { name: 'ex', hosts: ['h1', 'h2'] },
    });
    expect(args).toEqual([
      'createAsset',
      '--json', '{"name":"ex","hosts":["h1","h2"]}',
    ]);
  });

  it('passes --timeout when timeoutSeconds is set', () => {
    const args = buildApiCallArgs({ operationId: 'listAssets', timeoutSeconds: 60 });
    expect(args).toEqual(['listAssets', '--timeout', '60']);
  });
});
