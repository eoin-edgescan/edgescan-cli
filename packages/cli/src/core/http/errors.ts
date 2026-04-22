export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly operationId?: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
