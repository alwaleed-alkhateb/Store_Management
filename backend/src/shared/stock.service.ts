import { Injectable } from '@nestjs/common';
import { conflict, notFound } from '../common/errors';
import { Db } from '../database/pool';
import type { MovementType, ReferenceType } from '../database/types';
import { NotifyService } from './notify.service';

export const r2 = (n: number | string) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const r3 = (n: number | string) => Math.round((Number(n) + Number.EPSILON) * 1000) / 1000;

export interface MoveStockArgs {
  productId: number;
  type: MovementType;
  /** Signed change (+ in, - out). */
  delta?: number;
  /** Alternative to delta: set the exact new quantity (stock count). */
  setTo?: number;
  referenceType?: ReferenceType | null;
  referenceId?: number | null;
  reason?: string | null;
  userId: number;
}

@Injectable()
export class StockService {
  constructor(private readonly notify: NotifyService) {}

  /**
   * Locks the given products (always in id order) at the start of a transaction.
   * Taking every product lock up front, in the same order, is what prevents deadlocks between concurrent
   * sales / receipts: inserting rows that reference a product takes a shared lock on it, and two
   * transactions that later both ask for an exclusive lock would wait on each other.
   */
  async lockProducts(tx: Db, ids: number[]) {
    const sorted = [...new Set(ids)].sort((a, b) => a - b);
    if (!sorted.length) return;
    await tx.query('SELECT id FROM products WHERE id = ANY($1::int[]) ORDER BY id FOR UPDATE', [sorted]);
  }

  /**
   * Changes a product's stock inside a transaction and records the movement.
   * The product row is locked (SELECT ... FOR UPDATE) so concurrent sales cannot oversell.
   * Stock can never become negative.
   */
  async moveStock(tx: Db, a: MoveStockArgs) {
    const p = await tx.one<{ name: string; quantity: number; reorderLevel: number }>(
      'SELECT name, quantity, reorder_level FROM products WHERE id = $1 FOR UPDATE',
      [a.productId],
    );
    if (!p) throw notFound(`Product ${a.productId} not found`);
    const before = r3(p.quantity);
    const change = a.setTo !== undefined ? r3(Number(a.setTo) - before) : Number(a.delta);
    const after = r3(before + change);
    if (after < 0) throw conflict(`Not enough stock for "${p.name}" (available: ${before})`);

    await tx.execute('UPDATE products SET quantity = $1 WHERE id = $2', [after, a.productId]);
    const movement = await tx.one<{ id: number }>(
      `INSERT INTO stock_movements (product_id, type, quantity, quantity_before, quantity_after, reference_type, reference_id, reason, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [a.productId, a.type, r3(change), before, after, a.referenceType ?? null, a.referenceId ?? null, a.reason ?? null, a.userId],
    );

    // Low-stock alert when the product crosses its reorder level.
    if (after <= p.reorderLevel && before > p.reorderLevel) {
      const s = await tx.one<{ lowStockAlert: boolean }>('SELECT low_stock_alert FROM settings WHERE id = 1');
      if (s?.lowStockAlert !== false) {
        await this.notify.notifyRoles(tx, ['Admin', 'Manager'], {
          type: 'low_stock',
          message: `Low stock: "${p.name}" has ${after} left (reorder level ${p.reorderLevel})`,
          link: '/stock?filter=low',
        });
      }
    }
    return { before, after, change, movement: movement! };
  }
}
