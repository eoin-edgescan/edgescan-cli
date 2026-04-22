import { Flags } from '@oclif/core';
import { BaseCommand } from '../../base-command';
import { maskToken } from '../../../core/auth/token';
import { getBaseUrl } from '../../../core/config/env';
import { printJson } from '../../../core/output/print';
import { resolveProxyUrl } from '../../../core/http/proxy';

export default class AuthStatus extends BaseCommand {
  static description = 'Show whether an Edgescan API token is configured, and from where.';

  static examples = [
    '<%= config.bin %> auth status',
    'EDGESCAN_API_TOKEN=xxx <%= config.bin %> auth status --pretty',
  ];

  static flags = {
    ...BaseCommand.baseFlags,
    json: Flags.boolean({ description: 'Alias for JSON output (default format).' }),
  };

  public async run(): Promise<void> {
    const { flags } = await this.parse(AuthStatus);

    const baseUrl = getBaseUrl();
    const payload = {
      authenticated: this.auth.source !== 'none',
      source: this.auth.source,
      envVar: this.auth.envVar,
      token: maskToken(this.auth.token),
      baseUrl,
      proxy: resolveProxyUrl(baseUrl) ?? null,
    };

    printJson(payload, { pretty: flags.pretty });

    if (!this.auth.token) {
      this.exit(2);
    }
  }
}
