import { Command, Flags } from '@oclif/core';
import { resolveToken, ResolvedToken } from '../core/auth/token';

export abstract class BaseCommand extends Command {
  static baseFlags = {
    pretty: Flags.boolean({ description: 'Pretty-print JSON output' }),
    'dry-run': Flags.boolean({ description: 'Print the resolved request without sending it' }),
    verbose: Flags.boolean({ description: 'Enable verbose logging' }),
  };

  protected auth!: ResolvedToken;

  public async init(): Promise<void> {
    await super.init();
    this.auth = resolveToken();
  }

  protected requireToken(): string {
    if (!this.auth.token) {
      this.error(
        `No API token found. Set the ${this.auth.envVar} environment variable. ` +
          `Run "edge-cli auth status" for more details.`,
        { exit: 2 },
      );
    }
    return this.auth.token;
  }
}
