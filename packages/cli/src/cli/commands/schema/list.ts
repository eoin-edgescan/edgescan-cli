import { Flags } from '@oclif/core';
import { BaseCommand } from '../../base-command';
import { loadNormalized } from '../../../core/openapi';
import { printJson } from '../../../core/output/print';

export default class SchemaList extends BaseCommand {
  static description = 'List all operations discovered from the OpenAPI spec.';

  static examples = [
    '<%= config.bin %> schema list',
    '<%= config.bin %> schema list --pretty',
    '<%= config.bin %> schema list --tag "Scope Directives"',
    '<%= config.bin %> schema list --method get --grep asset',
  ];

  static flags = {
    ...BaseCommand.baseFlags,
    spec: Flags.string({
      description: 'Path to the OpenAPI spec (overrides EDGESCAN_OPENAPI_SPEC).',
    }),
    tag: Flags.string({ description: 'Filter by tag.' }),
    method: Flags.string({ description: 'Filter by HTTP method (case-insensitive).' }),
    grep: Flags.string({
      description: 'Substring filter against operationId, path, and summary.',
    }),
  };

  public async run(): Promise<void> {
    const { flags } = await this.parse(SchemaList);

    const spec = await loadNormalized({ path: flags.spec });
    const needle = flags.grep?.toLowerCase();
    const method = flags.method?.toLowerCase();

    const items = spec.operations
      .filter((op) => !flags.tag || op.tags.includes(flags.tag))
      .filter((op) => !method || op.method === method)
      .filter((op) => {
        if (!needle) return true;
        return (
          op.operationId.toLowerCase().includes(needle) ||
          op.path.toLowerCase().includes(needle) ||
          (op.summary?.toLowerCase().includes(needle) ?? false)
        );
      })
      .map((op) => ({
        operationId: op.operationId,
        method: op.method,
        path: op.path,
        summary: op.summary,
        tags: op.tags,
        deprecated: op.deprecated || undefined,
      }));

    printJson({ total: items.length, operations: items }, { pretty: flags.pretty });
  }
}
