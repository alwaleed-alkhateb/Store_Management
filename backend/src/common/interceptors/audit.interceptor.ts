import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { DatabaseService } from '../../database/database.service';
import { Paginated } from '../paginated';

const SKIP = new Set(['reports', 'dashboard', 'notifications', 'uploads']);
const SENSITIVE = /password|code|token/i;

function clean(body: unknown) {
  if (!body || typeof body !== 'object') return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body)) out[k] = SENSITIVE.test(k) ? '***' : v;
  return out;
}

function actionFor(method: string, path: string) {
  if (path.includes('/auth/login')) return 'login' as const;
  if (path.endsWith('/void')) return 'void' as const;
  if (path.includes('/stock-movements') || path.includes('/stock-count') || path.endsWith('/add-stock')) return 'adjust' as const;
  if (method === 'DELETE') return 'delete' as const;
  if (method === 'POST') return 'create' as const;
  return 'update' as const;
}

/** Records every successful write request (POST / PATCH / PUT / DELETE) in audit_logs. */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Audit');

  constructor(private readonly db: DatabaseService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    if (['GET', 'OPTIONS', 'HEAD'].includes(req.method)) return next.handle();

    return next.handle().pipe(
      tap((data) => {
        const path: string = String(req.originalUrl).split('?')[0];
        const entity = path.replace(/^\/api\/v1\//, '').split('/')[0];
        if (!entity || SKIP.has(entity) || path.includes('/auth/logout')) return;
        const payload = data instanceof Paginated ? undefined : data;
        const user = req.user || payload?.user;
        if (!user?.id) return;
        const rawId = req.params?.id ?? payload?.id;
        const idMatch = path.match(/\/(\d+)(?:\/|$)/);
        const entityId = rawId != null && Number.isInteger(Number(rawId)) ? Number(rawId) : idMatch ? Number(idMatch[1]) : null;
        const changes = clean(req.body);
        this.db
          .insert('audit_logs', {
            userId: user.id,
            action: actionFor(req.method, path),
            entity: entity.replace(/-/g, '_'),
            entityId,
            changes: changes ? JSON.stringify(changes) : undefined,
            ip: req.ip,
          })
          .catch((e) => this.logger.error(`audit log failed: ${e.message}`));
      }),
    );
  }
}
