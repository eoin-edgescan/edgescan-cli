import { Args, Flags } from '@oclif/core';
import { BaseCommand } from '../../base-command';
import { loadNormalized } from '../../../core/openapi';
import { printJson } from '../../../core/output/print';

export default class SchemaRaw extends BaseCommand {
  static description =
    'Print the raw normalized operation schema (all fields as stored internally) as JSON.';

  static examples = [
    '<%= config.bin %> schema raw listAssets',
    '<%= config.bin %> schema raw listAssets --pretty',
  ];

  static args = {
    operationId: Args.string({ required: true, description: 'OpenAPI operationId' }),
  };

  static flags = {
    ...BaseCommand.baseFlags,
    spec: Flags.string({ description: 'Path to the OpenAPI spec.' }),
  };

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(SchemaRaw);

    const spec = await loadNormalized({ path: flags.spec });
    const op = spec.byOperationId.get(args.operationId);

    if (!op) {
      this.error(
        `Unknown operationId "${args.operationId}". ` +
          `Run "${this.config.bin} schema list" to see available operations.`,
        { exit: 1 },
      );
    }

    printJson(op, { pretty: flags.pretty });
  }
}
