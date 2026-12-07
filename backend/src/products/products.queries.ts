import { Db } from '../database/pool';
import { attachOne } from '../database/relations';

/** Relations returned with every product. */
export async function loadProducts(db: Db, products: any[]) {
  await attachOne(db, products, 'category', 'categoryId', 'categories');
  await attachOne(db, products, 'subCategory', 'subCategoryId', 'sub_categories');
  await attachOne(db, products, 'brand', 'brandId', 'brands');
  await attachOne(db, products, 'supplier', 'supplierId', 'suppliers');
}
