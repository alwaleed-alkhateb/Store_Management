import { CallHandler, ExecutionContext, Injectable, NestInterceptor, StreamableFile } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Paginated } from '../paginated';

/** Wraps every successful response as { status: 'success', data, meta? }. */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((value) => {
        const res = context.switchToHttp().getResponse();
        if (res.headersSent || value instanceof StreamableFile) return value; // file downloads write the response themselves
        if (value instanceof Paginated) return { status: 'success', data: value.rows, meta: value.meta };
        return { status: 'success', data: value };
      }),
    );
  }
}
