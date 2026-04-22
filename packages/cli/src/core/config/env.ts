import path from 'node:path';

export const ENV = {
  TOKEN: 'EDGESCAN_API_TOKEN',
  BASE_URL: 'APP_BASE_URL',
  SPEC_PATH: 'EDGESCAN_OPENAPI_SPEC',
} as const;

const BUNDLED_SPEC_PATH = path.resolve(__dirname, '..', '..', '..', 'openapi.json');

export const DEFAULTS = {
  BASE_URL: 'https://live.edgescan.com/api',
  SPEC_PATH: BUNDLED_SPEC_PATH,
} as const;

export function getBaseUrl(): string {
  return process.env[ENV.BASE_URL]?.trim() || DEFAULTS.BASE_URL;
}

export function getSpecPath(): string {
  return process.env[ENV.SPEC_PATH]?.trim() || DEFAULTS.SPEC_PATH;
}
