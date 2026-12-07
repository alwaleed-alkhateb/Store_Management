import { DatabaseService } from '../database/database.service';
import { notFound } from './errors';
import { paginate } from './list';
import { Paginated } from './paginated';
import { Query, Where, boolOrUndef, intOrUndef, orderBy } from './query';
import { column } from '../database/pool';

const FILTER_PARSERS = {
  int: intOrUndef,
  bool: boolOrUndef,
  str: (v: unknown) => (v === undefined || v === '' ? undefined : String(v)),
};

export interface CrudOptions {
  table: string;
  /** Fields searched by ?search= */
  search?: string[];
  /** { queryKey: 'int' | 'bool' | 'str' } exact-match filters */
  filters?: Record<string, 'int' | 'bool' | 'str'>;
  sortable?: string[];
  /** SQL ORDER BY used without ?sort= */
  defaultSort?: string;
}

/**
 * Generic list / get / create / update / delete for one table.
 * Feature services extend it and override the hooks they need (load, extraWhere, beforeCreate, beforeUpdate, beforeDelete).
 */
export abstract class BaseCrudService {
  constructor(
    protected readonly db: DatabaseService,
    protected readonly opts: CrudOptions,
  ) {}

  /** Adds related data to the rows that are about to be returned. */
  protected load(_rows: any[]): unknown {
    return undefined;
  }
  /** Extra conditions built from the request. */
  protected extraWhere(_where: Where, _query: Query, _user?: any): unknown {
    return undefined;
  }
  protected beforeCreate(data: any, _user?: any): any | Promise<any> {
    return data;
  }
  protected beforeUpdate(data: any, _existing: any, _user?: any): any | Promise<any> {
    return data;
  }
  protected beforeDelete(_existing: any, _user?: any): void | Promise<void> {}

  async list(query: Query, user?: any): Promise<Paginated> {
    const where = new Where().search(query.search, this.opts.search ?? []);
    for (const [key, type] of Object.entries(this.opts.filters ?? {})) {
      const v = FILTER_PARSERS[type](query[key]);
      if (v !== undefined) where.add(`${column(key)} = ?`, v);
    }
    await this.extraWhere(where, query, user);
    const order = orderBy(query, this.opts.sortable ?? ['id', 'name', 'createdAt'], this.opts.defaultSort);
    return paginate(this.db, this.opts.table, where, order, query, (rows) => this.load(rows));
  }

  private async find(id: number) {
    const row = await this.db.one(`SELECT * FROM ${this.opts.table} WHERE id = $1`, [id]);
    if (!row) throw notFound();
    return row;
  }

  async get(id: number) {
    const row = await this.find(id);
    await this.load([row]);
    return row;
  }

  async create(data: any, user?: any) {
    const payload = (await this.beforeCreate(data, user)) ?? data;
    const row = await this.db.insert(this.opts.table, payload);
    await this.load([row]);
    return row;
  }

  async update(id: number, data: any, user?: any) {
    const existing = await this.find(id);
    const payload = (await this.beforeUpdate(data, existing, user)) ?? data;
    const row = await this.db.update(this.opts.table, id, payload);
    if (!row) throw notFound();
    await this.load([row]);
    return row;
  }

  async remove(id: number, user?: any) {
    const existing = await this.find(id);
    await this.beforeDelete(existing, user);
    await this.db.execute(`DELETE FROM ${this.opts.table} WHERE id = $1`, [id]);
    return { deleted: true };
  }
}
