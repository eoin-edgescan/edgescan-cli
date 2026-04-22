import { Args, Flags } from '@oclif/core';
import { BaseCommand } from '../../base-command';
import { loadNormalized } from '../../../core/openapi';
import { printJson } from '../../../core/output/print';

export default class SchemaShow extends BaseCommand {
  static description =
    'Show method, path, summary, parameters, request body schema, and response schema for an operation.';

  static examples = [
    '<%= config.bin %> schema show listAssets',
    '<%= config.bin %> schema show listAssets --pretty',
  ];

  static args = {
    operationId: Args.string({ required: true, description: 'OpenAPI operationId' }),
  };

  static flags = {
    ...BaseCommand.baseFlags,
    spec: Flags.string({ description: 'Path to the OpenAPI spec.' }),
  };

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(SchemaShow);

    const spec = await loadNormalized({ path: flags.spec });
    const op = spec.byOperationId.get(args.operationId);

    if (!op) {
      this.error(
        `Unknown operationId "${args.operationId}". ` +
          `Run "${this.config.bin} schema list" to see available operations.`,
        { exit: 1 },
      );
    }

    const view = {
      operationId: op.operationId,
      method: op.method,
      path: op.path,
      tags: op.tags,
      summary: op.summary,
      description: op.description,
      deprecated: op.deprecated,
      parameters: op.parameters,
      requestBody: op.requestBody,
      responses: op.responses,
    };

    printJson(view, { pretty: flags.pretty });
  }
}
