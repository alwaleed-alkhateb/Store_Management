import { Injectable } from '@nestjs/common';
import { BaseCrudService } from '../common/base-crud.service';
import { Query, Where } from '../common/query';
import { DatabaseService } from '../database/database.service';
import { attachOne } from '../database/relations';
import type { User } from '../database/types';
import { EXPENSE_CATEGORIES } from './expenses.schemas';

@Injectable()
export class ExpensesService extends BaseCrudService {
  constructor(db: DatabaseService) {
    super(db, {
      table: 'expenses',
      search: ['description'],
      sortable: ['id', 'date', 'amount', 'createdAt'],
      defaultSort: 'date DESC, id DESC',
    });
  }

  protected load(rows: any[]) {
    return attachOne(this.db, rows, 'createdBy', 'createdById', 'users');
  }

  protected extraWhere(where: Where, query: Query) {
    if ((EXPENSE_CATEGORIES as readonly string[]).includes(query.category)) where.add('category = ?', query.category);
    where.days(query, 'date');
  }

  protected beforeCreate(data: any, user?: User) {
    return { ...data, createdById: user!.id };
  }
}
