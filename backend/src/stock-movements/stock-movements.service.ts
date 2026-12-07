import { Injectable } from '@nestjs/common';
import type { User } from '../database/types';
import { notFound } from '../common/errors';
import { paginate } from '../common/list';
import { Query, Where, intOrUndef, orderBy } from '../common/query';
import { DatabaseService } from '../database/database.service';
import { Db } from '../database/pool';
import { attachOne } from '../database/relations';
import { StockService } from '../shared/stock.service';
import { MovementDto } from './stock-movements.schemas';

/** Adds the product and the user who made each movement. */
async function loadMovements(db: Db, rows: any[]) {
  await attachOne(db, rows, 'product', 'productId', 'products', 'id, name, sku');
  await attachOne(db, rows, 'createdBy', 'createdById', 'users');
}

@Injectable()
export class StockMovementsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly stock: StockService,
  ) {}

  private async find(db: Db, id: number) {
    const row = await db.one('SELECT * FROM stock_movements WHERE id = $1', [id]);
    if (row) await loadMovements(db, [row]);
    return row;
  }

  async list(query: Query) {
    const where = new Where();
    const productId = intOrUndef(query.productId);
    if (productId) where.add('product_id = ?', productId);
    if (query.type) where.add('type = ?', String(query.type));
    where.dateRange(query);
    const order = orderBy(query, ['id', 'createdAt', 'quantity']);
    return paginate(this.db, 'stock_movements', where, order, query, (rows) => loadMovements(this.db, rows));
  }

  async get(id: number) {
    const row = await this.find(this.db, id);
    if (!row) throw notFound();
    return row;
  }

  async create(body: MovementDto, user: User) {
    // adjustment keeps its sign; damaged / expired always take stock out
    const delta = body.type === 'adjustment' ? body.quantity : -Math.abs(body.quantity);
    return this.db.transaction(async (tx) => {
      const r = await this.stock.moveStock(tx, { productId: body.productId, type: body.type, delta, reason: body.reason, userId: user.id });
      return this.find(tx, r.movement.id);
    });
  }
}
