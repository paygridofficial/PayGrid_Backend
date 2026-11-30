import DomainError from "./domain";

class ValidationError extends DomainError {
  errors: { path: string; message: string }[];

  constructor(errors: { path: string; message: string }[]) {
    super(errors[0].message, null, { errors }, false);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export default ValidationError;
