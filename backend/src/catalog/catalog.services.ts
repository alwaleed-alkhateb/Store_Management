import { Injectable } from '@nestjs/common';
import { BaseCrudService } from '../common/base-crud.service';
import { DatabaseService } from '../database/database.service';
import { attachOne } from '../database/relations';

@Injectable()
export class CategoriesService extends BaseCrudService {
  constructor(db: DatabaseService) {
    super(db, { table: 'categories', search: ['name'] });
  }
}

@Injectable()
export class SubCategoriesService extends BaseCrudService {
  constructor(db: DatabaseService) {
    super(db, { table: 'sub_categories', search: ['name'], filters: { categoryId: 'int' } });
  }

  protected load(rows: any[]) {
    return attachOne(this.db, rows, 'category', 'categoryId', 'categories');
  }
}

@Injectable()
export class BrandsService extends BaseCrudService {
  constructor(db: DatabaseService) {
    super(db, { table: 'brands', search: ['name'] });
  }
}
