class DomainError extends Error {
  protected error_name = 'domain_error';

  protected success: boolean;

  protected internal: Error | null;

  protected httpCode = 400;

  protected data: { [key: string]: any };

  public constructor(message: string, error: Error | null, data: { [key: string]: any }, success = false) {
    super(message);
    this.internal = error;
    this.data = data;
    this.success = success;
  }

  public getStatus(): boolean {
    return this.success;
  }

  public getInternalError(): Error | null {
    return this.internal;
  }

  public getHttpCode(): number {
    return this.httpCode;
  }

  public getData(): { [key: string]: any } {
    return this.data;
  }

  public getName(): string {
    return this.error_name;
  }
}

export default DomainError;
