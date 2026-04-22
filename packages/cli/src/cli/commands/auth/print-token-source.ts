import { BaseCommand } from '../../base-command';
import { maskToken } from '../../../core/auth/token';
import { printJson } from '../../../core/output/print';

export default class AuthPrintTokenSource extends BaseCommand {
  static description = 'Print where the API token is being sourced from (never prints the full token).';

  static examples = ['<%= config.bin %> auth print-token-source'];

  static flags = { ...BaseCommand.baseFlags };

  public async run(): Promise<void> {
    const { flags } = await this.parse(AuthPrintTokenSource);
    printJson(
      {
        source: this.auth.source,
        envVar: this.auth.envVar,
        token: maskToken(this.auth.token),
      },
      { pretty: flags.pretty },
    );
  }
}
