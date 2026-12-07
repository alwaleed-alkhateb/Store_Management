import { Injectable } from '@nestjs/common';
import { BaseCrudService } from '../common/base-crud.service';
import { Query } from '../common/query';
import { DatabaseService } from '../database/database.service';
import { SalesService } from '../sales/sales.service';

@Injectable()
export class CustomersService extends BaseCrudService {
  constructor(
    db: DatabaseService,
    private readonly sales: SalesService,
  ) {
    super(db, {
      table: 'customers',
      search: ['name', 'phone'],
      sortable: ['id', 'name', 'totalPurchases', 'loyaltyPoints', 'createdAt'],
    });
  }

  salesOf(customerId: number, query: Query) {
    return this.sales.listForCustomer(customerId, query);
  }
}
