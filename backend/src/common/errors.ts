import { HttpException } from '@nestjs/common';
import { ZodError } from 'zod';

export interface FieldError {
  field: string;
  message: string;
}

/** An error that is shown to the client as { status: 'error', message, errors? }. */
export class ApiError extends HttpException {
  constructor(
    status: number,
    message: string,
    public readonly errors?: FieldError[],
  ) {
    super(message, status);
  }
}

export const badRequest = (message: string, errors?: FieldError[]) => new ApiError(400, message, errors);
export const unauthorized = (message = 'Please log in') => new ApiError(401, message);
export const forbidden = (message = 'You are not allowed to do this') => new ApiError(403, message);
export const notFound = (message = 'Not found') => new ApiError(404, message);
export const conflict = (message: string) => new ApiError(409, message);

export function zodToApiError(err: ZodError): ApiError {
  const errors = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  const first = errors[0];
  return new ApiError(400, first ? `${first.field ? first.field + ': ' : ''}${first.message}` : 'Validation error', errors);
}
