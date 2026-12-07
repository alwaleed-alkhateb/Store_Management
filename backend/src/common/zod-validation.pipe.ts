import { PipeTransform } from '@nestjs/common';
import { ZodTypeAny } from 'zod';
import { zodToApiError } from './errors';

/**
 * Validates and converts a request body (or any value) with a zod schema:
 *   create(@Body(new ZodValidationPipe(createSchema)) dto: CreateDto)
 * On failure the client gets 400 with { message, errors: [{ field, message }] }.
 */
export class ZodValidationPipe<T extends ZodTypeAny = ZodTypeAny> implements PipeTransform {
  constructor(private readonly schema: T) {}

  transform(value: unknown): T['_output'] {
    const result = this.schema.safeParse(value ?? {});
    if (result.success) return result.data;
    throw zodToApiError(result.error);
  }
}

/** Shorthand: @Body(zod(schema)) */
export const zod = <T extends ZodTypeAny>(schema: T) => new ZodValidationPipe(schema);

/** Parse a value outside of a pipe (inside services). */
export function parse<T extends ZodTypeAny>(schema: T, value: unknown): T['_output'] {
  const result = schema.safeParse(value ?? {});
  if (result.success) return result.data;
  throw zodToApiError(result.error);
}
