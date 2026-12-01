import { ZodSchema, ZodError } from 'zod';
import ValidationError from '../validations/validationError';

export const validate = <T>(data: unknown, schema: ZodSchema<T>): T => {
  try {
    const result = schema.safeParse(data);
    if (!result.success) {
      const errorMap = new Map<string, string>();
      for (const issue of result.error.issues) {
        const path = issue.path.join('.');
        if (!errorMap.has(path)) {
          errorMap.set(path, issue.message);
        }
      }
      const formatted = Array.from(errorMap.entries()).map(([path, message]) => ({
        path,
        message
      }));
      throw new ValidationError(formatted);
    }
    return result.data as T;
  } catch (error: any) {
    if (error instanceof ZodError) {
      const errorMap = new Map<string, string>();
      for (const issue of error.issues) {
        const path = issue.path.join('.');
        if (!errorMap.has(path)) {
          errorMap.set(path, issue.message);
        }
      }
      const formatted = Array.from(errorMap.entries()).map(([path, message]) => ({
        path,
        message
      }));
      throw new ValidationError(formatted);
    }

    throw error;
  }
};

export default validate;
