import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { resolveProxyUrl } from '../src/core/http/proxy';

const VARS = ['HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy', 'NO_PROXY', 'no_proxy'];

describe('resolveProxyUrl', () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const v of VARS) {
      saved[v] = process.env[v];
      delete process.env[v];
    }
  });

  afterEach(() => {
    for (const v of VARS) {
      if (saved[v] === undefined) delete process.env[v];
      else process.env[v] = saved[v];
    }
  });

  it('returns undefined when no proxy env is set', () => {
    expect(resolveProxyUrl('https://api.example.com')).toBeUndefined();
  });

  it('picks HTTPS_PROXY for https targets', () => {
    process.env.HTTPS_PROXY = 'http://192.168.4.216:3128';
    expect(resolveProxyUrl('https://api.example.com')).toBe('http://192.168.4.216:3128');
  });

  it('falls back to lowercase https_proxy', () => {
    process.env.https_proxy = 'http://proxy.local:8080';
    expect(resolveProxyUrl('https://api.example.com')).toBe('http://proxy.local:8080');
  });

  it('picks HTTP_PROXY for http targets', () => {
    process.env.HTTP_PROXY = 'http://proxy.local:8080';
    expect(resolveProxyUrl('http://api.example.com')).toBe('http://proxy.local:8080');
  });

  it('trims whitespace and treats empty-string as unset', () => {
    process.env.HTTPS_PROXY = '   ';
    process.env.https_proxy = '  http://proxy.local:8080  ';
    expect(resolveProxyUrl('https://api.example.com')).toBe('http://proxy.local:8080');
  });

  it('honours NO_PROXY for exact hostnames', () => {
    process.env.HTTPS_PROXY = 'http://proxy.local:8080';
    process.env.NO_PROXY = 'localhost,api.example.com';
    expect(resolveProxyUrl('https://api.example.com')).toBeUndefined();
    expect(resolveProxyUrl('https://other.example.com')).toBe('http://proxy.local:8080');
  });

  it('honours NO_PROXY with a leading-dot suffix match', () => {
    process.env.HTTPS_PROXY = 'http://proxy.local:8080';
    process.env.NO_PROXY = '.internal';
    expect(resolveProxyUrl('https://api.internal')).toBeUndefined();
    expect(resolveProxyUrl('https://foo.bar.internal')).toBeUndefined();
    expect(resolveProxyUrl('https://external.com')).toBe('http://proxy.local:8080');
  });

  it('returns undefined for unparseable URLs', () => {
    process.env.HTTPS_PROXY = 'http://proxy.local:8080';
    expect(resolveProxyUrl('not a url')).toBeUndefined();
  });
});
