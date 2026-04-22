import { readFile } from 'node:fs/promises';
import { Args, Flags } from '@oclif/core';
import { BaseCommand } from '../../base-command';
import { loadNormalized } from '../../../core/openapi';
import { getBaseUrl } from '../../../core/config/env';
import { printJson } from '../../../core/output/print';
import {
  buildRequest,
  parseParamEntries,
  RequestBuildError,
} from '../../../core/http/request-builder';
import { describeDryRun, executeRequest } from '../../../core/http/execute';
import { ApiError } from '../../../core/http/errors';

export default class ApiCall extends BaseCommand {
  static description =
    'Call any operation by its OpenAPI operationId. Generic escape hatch for the full API surface.';

  static examples = [
    '<%= config.bin %> api call listAssets --param limit=5',
    '<%= config.bin %> api call getAsset --param assetId=123',
    '<%= config.bin %> api call createAsset --json \'{"name":"example"}\' --dry-run',
    '<%= config.bin %> api call updateAsset --param assetId=123 --file ./body.json',
  ];

  static args = {
    operationId: Args.string({ required: true, description: 'OpenAPI operationId to invoke' }),
  };

  static flags = {
    ...BaseCommand.baseFlags,
    spec: Flags.string({ description: 'Path to the OpenAPI spec.' }),
    param: Flags.string({
      multiple: true,
      description: 'Path/query/header parameter as key=value (repeatable).',
    }),
    json: Flags.string({ description: 'Request body as an inline JSON string.' }),
    file: Flags.string({ description: 'Request body read from a JSON file.' }),
    'content-type': Flags.string({
      description: 'Override the request body content type (default: application/json).',
    }),
    timeout: Flags.integer({
      description: 'Request timeout in seconds (default: 30).',
      min: 1,
    }),
  };

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(ApiCall);

    const spec = await loadNormalized({ path: flags.spec });
    const operation = spec.byOperationId.get(args.operationId);
    if (!operation) {
      this.error(
        `Unknown operationId "${args.operationId}". ` +
          `Run "${this.config.bin} schema list" to see available operations.`,
        { exit: 1 },
      );
    }

    if (flags.json && flags.file) {
      this.error('Pass either --json or --file, not both.', { exit: 2 });
    }

    const token = flags['dry-run'] ? this.auth.token : this.requireToken();
    const body = await this.readBody(flags.json, flags.file);

    let request;
    try {
      request = buildRequest({
        operation,
        baseUrl: getBaseUrl(),
        params: parseParamEntries(flags.param),
        body,
        bodyContentType: flags['content-type'],
        token,
      });
    } catch (err) {
      if (err instanceof RequestBuildError) {
        this.error(err.message, { exit: 2 });
      }
      throw err;
    }

    if (flags['dry-run']) {
      printJson(describeDryRun(request), { pretty: flags.pretty });
      return;
    }

    try {
      const result = await executeRequest(request, {
        timeoutMs: flags.timeout ? flags.timeout * 1000 : undefined,
        onDebug: flags.verbose ? (line) => this.logToStderr(line) : undefined,
      });
      printJson(result.body, { pretty: flags.pretty });
    } catch (err) {
      if (err instanceof ApiError) {
        printJson(
          {
            error: err.message,
            status: err.status,
            operationId: err.operationId,
            body: err.body,
          },
          { pretty: flags.pretty },
        );
        this.exit(1);
      }
      throw err;
    }
  }

  private async readBody(
    jsonFlag: string | undefined,
    fileFlag: string | undefined,
  ): Promise<unknown> {
    if (jsonFlag !== undefined) {
      try {
        return JSON.parse(jsonFlag);
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        this.error(`--json value is not valid JSON: ${reason}`, { exit: 2 });
      }
    }
    if (fileFlag !== undefined) {
      let raw: string;
      try {
        raw = await readFile(fileFlag, 'utf8');
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        this.error(`Could not read --file "${fileFlag}": ${reason}`, { exit: 2 });
      }
      try {
        return JSON.parse(raw);
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        this.error(`--file "${fileFlag}" is not valid JSON: ${reason}`, { exit: 2 });
      }
    }
    return undefined;
  }
}
