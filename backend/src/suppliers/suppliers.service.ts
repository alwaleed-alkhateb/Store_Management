import { Injectable } from '@nestjs/common';
import { BaseCrudService } from '../common/base-crud.service';
import { paginate } from '../common/list';
import { Query, Where, orderBy } from '../common/query';
import { DatabaseService } from '../database/database.service';
import { loadPurchaseOrders } from '../purchase-orders/purchase-orders.queries';

@Injectable()
export class SuppliersService extends BaseCrudService {
  constructor(db: DatabaseService) {
    super(db, {
      table: 'suppliers',
      search: ['name', 'phone', 'contactPerson'],
      filters: { active: 'bool' },
      sortable: ['id', 'name', 'balance', 'createdAt'],
    });
  }

  /** Purchase history of one supplier. */
  async purchases(supplierId: number, query: Query) {
    const where = new Where().add('supplier_id = ?', supplierId);
    const order = orderBy(query, ['id', 'createdAt', 'totalAmount']);
    return paginate(this.db, 'purchase_orders', where, order, query, (rows) => loadPurchaseOrders(this.db, rows));
  }
}
