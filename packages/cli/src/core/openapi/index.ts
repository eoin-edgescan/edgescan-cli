import { loadSpec, LoadSpecOptions } from './loader';
import { normalizeSpec } from './normalize';
import type { NormalizedSpec } from './types';

export * from './types';
export { loadSpec, resolveSpecPath, clearSpecCache } from './loader';
export { normalizeSpec } from './normalize';

export async function loadNormalized(opts: LoadSpecOptions = {}): Promise<NormalizedSpec> {
  const doc = await loadSpec(opts);
  return normalizeSpec(doc);
}
