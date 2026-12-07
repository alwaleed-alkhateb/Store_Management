import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger, NotFoundException } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import multer from 'multer';
import { DatabaseError } from 'pg';
import { ZodError } from 'zod';
import { env } from '../../config/env';
import { ApiError, zodToApiError } from '../errors';

/** Turns every error into { status: 'error', message, errors? } with the right HTTP status. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();
    let e: any = exception;

    if (e instanceof ZodError) e = zodToApiError(e);
    else if (e instanceof DatabaseError) {
      // PostgreSQL error codes: https://www.postgresql.org/docs/current/errcodes-appendix.html
      if (e.code === '23505') {
        const target = e.detail?.match(/\((.+?)\)=/)?.[1]?.replace(/"/g, '');
        e = new ApiError(409, `Already exists${target ? ` (${target})` : ''}`, target ? [{ field: target, message: 'Must be unique' }] : undefined);
      } else if (e.code === '23503' || e.code === '23001') e = new ApiError(409, 'This record is still used by other records');
      else if (e.code === '22P02') e = new ApiError(400, 'Invalid value');
    } else if (e instanceof multer.MulterError) {
      e = new ApiError(400, e.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 5 MB)' : e.message);
    } else if (e instanceof ThrottlerException) {
      e = new ApiError(429, 'Too many requests, try again later');
    } else if (e?.type === 'entity.parse.failed') {
      e = new ApiError(400, 'Invalid JSON body');
    } else if (e instanceof NotFoundException) {
      e = new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`);
    }

    if (e instanceof ApiError) {
      return res.status(e.getStatus()).json({ status: 'error', message: e.message, ...(e.errors && { errors: e.errors }) });
    }
    if (e instanceof HttpException) {
      const body = e.getResponse() as any;
      const message = typeof body === 'string' ? body : Array.isArray(body?.message) ? body.message.join('; ') : body?.message || e.message;
      return res.status(e.getStatus()).json({ status: 'error', message });
    }

    this.logger.error(exception?.stack || String(exception));
    return res.status(500).json({ status: 'error', message: env.isProd ? 'Something went wrong' : String(exception?.message ?? exception) });
  }
}
