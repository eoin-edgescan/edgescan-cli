import { HttpsProxyAgent } from 'https-proxy-agent';

/**
 * Standard proxy env conventions (HTTPS_PROXY / HTTP_PROXY / NO_PROXY),
 * matching curl and most Node tooling. Supports both upper- and lowercase.
 */
export function resolveProxyUrl(targetUrl: string): string | undefined {
  const parsed = safeParseUrl(targetUrl);
  if (!parsed) return undefined;

  if (matchesNoProxy(parsed.hostname)) return undefined;

  const pick = (...candidates: Array<string | undefined>): string | undefined =>
    candidates.map((c) => c?.trim()).find((c): c is string => Boolean(c));

  return parsed.protocol === 'https:'
    ? pick(process.env.HTTPS_PROXY, process.env.https_proxy)
    : pick(process.env.HTTP_PROXY, process.env.http_proxy);
}

export function createProxyAgent(proxyUrl: string): HttpsProxyAgent {
  return new HttpsProxyAgent(proxyUrl);
}

function matchesNoProxy(hostname: string): boolean {
  const raw = process.env.NO_PROXY ?? process.env.no_proxy;
  if (!raw) return false;
  const patterns = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const h = hostname.toLowerCase();
  return patterns.some((p) => {
    if (p === '*') return true;
    if (p.startsWith('.')) return h.endsWith(p);
    return h === p || h.endsWith(`.${p}`);
  });
}

function safeParseUrl(url: string): URL | undefined {
  try {
    return new URL(url);
  } catch {
    return undefined;
  }
}
