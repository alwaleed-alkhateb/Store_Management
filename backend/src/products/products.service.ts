import { Injectable } from '@nestjs/common';
import type { User } from '../database/types';
import ExcelJS from 'exceljs';
import { BaseCrudService } from '../common/base-crud.service';
import { ApiError, badRequest, notFound } from '../common/errors';
import { paginate } from '../common/list';
import { Query, Where, orderBy } from '../common/query';
import { parse } from '../common/zod-validation.pipe';
import { DatabaseService } from '../database/database.service';
import { Db } from '../database/pool';
import { StockService } from '../shared/stock.service';
import { loadProducts } from './products.queries';
import { AddStockDto, CreateProductDto, StockCountDto, UpdateProductDto, importRowSchema } from './products.schemas';

@Injectable()
export class ProductsService extends BaseCrudService {
  constructor(
    db: DatabaseService,
    private readonly stock: StockService,
  ) {
    super(db, {
      table: 'products',
      search: ['name', 'sku', 'barcode'],
      filters: { categoryId: 'int', subCategoryId: 'int', brandId: 'int', supplierId: 'int', active: 'bool' },
      sortable: ['id', 'name', 'sku', 'sellingPrice', 'costPrice', 'quantity', 'createdAt'],
    });
  }

  protected load(rows: any[]) {
    return loadProducts(this.db, rows);
  }

  protected extraWhere(where: Where, query: Query) {
    if (query.lowStock === 'true') where.add('quantity <= reorder_level');
    else if (query.outOfStock === 'true') where.add('quantity <= 0');
  }

  protected async beforeUpdate(data: UpdateProductDto, existing: any) {
    const cost = data.costPrice ?? Number(existing.costPrice);
    const sell = data.sellingPrice ?? Number(existing.sellingPrice);
    if (sell < cost) throw badRequest('Selling price must be at least the cost price', [{ field: 'sellingPrice', message: 'Below cost price' }]);
    await this.checkSubCategory(data.categoryId ?? existing.categoryId, data.subCategoryId === undefined ? existing.subCategoryId : data.subCategoryId);
    return data;
  }

  async update(id: number, data: UpdateProductDto) {
    const existing = await this.db.one('SELECT * FROM products WHERE id = $1', [id]);
    if (!existing) throw notFound();
    await this.beforeUpdate(data, existing);
    return this.db.transaction(async (tx) => {
      await this.checkCodes(tx, data, existing);
      const row = await tx.update('products', id, data);
      if (!row) throw notFound();
      await loadProducts(tx, [row]);
      return row;
    });
  }

  /**
   * A code (SKU or barcode) points to one product only: it may not equal the SKU or the barcode of another
   * product, ignoring letter case, because the POS finds products by either. Only new or changed codes are checked.
   */
  private async checkCodes(tx: Db, data: { sku?: string; barcode?: string | null }, existing?: { id: number; sku: string; barcode: string | null }) {
    // Held until the transaction ends, so two people cannot save the same code at the same moment
    await tx.query("SELECT pg_advisory_xact_lock(hashtext('product-codes'))");
    for (const field of ['sku', 'barcode'] as const) {
      const code = data[field];
      if (!code || code.toLowerCase() === existing?.[field]?.toLowerCase()) continue;
      const other = await tx.one<{ name: string }>(
        'SELECT name FROM products WHERE (lower(sku) = lower($1) OR lower(barcode) = lower($1)) AND id <> $2 ORDER BY id LIMIT 1',
        [code, existing?.id ?? 0],
      );
      if (other) {
        const message = `Already used by "${other.name}"`;
        throw new ApiError(409, message, [{ field, message }]);
      }
    }
  }

  /** Receiving goods by hand: adds to the stock and records who did it. */
  async addStock(id: number, body: AddStockDto, user: User) {
    return this.db.transaction(async (tx) => {
      await this.stock.moveStock(tx, { productId: id, type: 'adjustment', delta: body.quantity, reason: body.reason || 'Stock added', userId: user.id });
      const row = await tx.one('SELECT * FROM products WHERE id = $1', [id]);
      await loadProducts(tx, [row]);
      return row;
    });
  }

  private async checkSubCategory(categoryId?: number | null, subCategoryId?: number | null) {
    if (!subCategoryId) return;
    const sc = await this.db.one('SELECT category_id FROM sub_categories WHERE id = $1', [subCategoryId]);
    if (!sc || (categoryId && sc.categoryId !== categoryId)) {
      throw badRequest('Sub category does not belong to the chosen category', [{ field: 'subCategoryId', message: 'Wrong category' }]);
    }
  }

  async lowStock(query: Query) {
    const where = new Where().add('quantity <= reorder_level').add('active');
    const order = orderBy(query, ['name', 'quantity'], 'quantity ASC');
    return paginate(this.db, 'products', where, order, query, (rows) => loadProducts(this.db, rows));
  }

  async lookup(codeParam: unknown) {
    const code = String(codeParam || '').trim();
    if (!code) throw badRequest('code is required');
    const p = await this.db.one('SELECT * FROM products WHERE active AND (barcode = $1 OR sku = $1) ORDER BY id LIMIT 1', [code]);
    if (!p) throw notFound('No product with this barcode / SKU');
    await loadProducts(this.db, [p]);
    return p;
  }

  async buildExport() {
    const products = await this.db.query('SELECT * FROM products ORDER BY name');
    await loadProducts(this.db, products);
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Products');
    ws.columns = [
      { header: 'name', key: 'name', width: 32 },
      { header: 'sku', key: 'sku', width: 16 },
      { header: 'barcode', key: 'barcode', width: 18 },
      { header: 'category', key: 'category', width: 20 },
      { header: 'brand', key: 'brand', width: 20 },
      { header: 'unit', key: 'unit', width: 10 },
      { header: 'costPrice', key: 'costPrice', width: 12 },
      { header: 'sellingPrice', key: 'sellingPrice', width: 14 },
      { header: 'quantity', key: 'quantity', width: 10 },
      { header: 'reorderLevel', key: 'reorderLevel', width: 14 },
    ];
    ws.getRow(1).font = { bold: true };
    for (const p of products) {
      ws.addRow({
        name: p.name,
        sku: p.sku,
        barcode: p.barcode,
        category: p.category?.name,
        brand: p.brand?.name,
        unit: p.unit,
        costPrice: Number(p.costPrice),
        sellingPrice: Number(p.sellingPrice),
        quantity: Number(p.quantity),
        reorderLevel: p.reorderLevel,
      });
    }
    return wb;
  }

  /** Creates or updates products (matched by SKU) from an .xlsx file; each row has its own transaction. */
  async importExcel(file: Express.Multer.File | undefined, user: User) {
    if (!file) throw badRequest('Upload an .xlsx file in the "file" field');
    const wb = new ExcelJS.Workbook();
    try {
      await wb.xlsx.load(file.buffer as any);
    } catch {
      throw badRequest('Could not read the Excel file');
    }
    const ws = wb.worksheets[0];
    if (!ws) throw badRequest('The workbook is empty');
    const headers: Record<string, number> = {};
    ws.getRow(1).eachCell((c, i) => (headers[String(c.value).trim()] = i));
    for (const h of ['name', 'sku', 'category', 'costPrice', 'sellingPrice']) {
      if (!headers[h]) throw badRequest(`Missing column "${h}" in the first row`);
    }
    const cell = (row: ExcelJS.Row, h: string): any => {
      const v: any = headers[h] ? row.getCell(headers[h]).value : null;
      const val = v && typeof v === 'object' && 'text' in v ? v.text : v;
      return val === null || val === undefined || val === '' ? null : val;
    };

    const result = { created: 0, updated: 0, errors: [] as { row: number; message: string }[] };
    for (let n = 2; n <= ws.rowCount; n++) {
      const row = ws.getRow(n);
      if (!row.hasValues) continue;
      try {
        const raw = {
          name: String(cell(row, 'name') ?? ''),
          sku: String(cell(row, 'sku') ?? ''),
          barcode: cell(row, 'barcode') === null ? null : String(cell(row, 'barcode')),
          unit: cell(row, 'unit') ?? 'piece',
          costPrice: cell(row, 'costPrice'),
          sellingPrice: cell(row, 'sellingPrice'),
          reorderLevel: cell(row, 'reorderLevel') ?? 5,
        };
        const quantity = cell(row, 'quantity');
        const catName = cell(row, 'category');
        const brandName = cell(row, 'brand');
        const parsed = parse(importRowSchema, raw);
        if (!catName) throw badRequest('category is required');
        await this.db.transaction(async (tx) => {
          const categoryId = await this.idByName(tx, 'categories', String(catName).slice(0, 30));
          const brandId = brandName ? await this.idByName(tx, 'brands', String(brandName).slice(0, 100)) : null;
          const data = { ...parsed, categoryId, brandId };
          const existing = await tx.one('SELECT id, sku, barcode FROM products WHERE sku = $1 FOR UPDATE', [parsed.sku]);
          await this.checkCodes(tx, parsed, existing ?? undefined);
          let product;
          if (existing) {
            product = (await tx.update('products', existing.id, data))!;
            result.updated++;
          } else {
            product = await tx.insert('products', data);
            result.created++;
          }
          if (quantity !== null && Number.isFinite(Number(quantity)) && Number(quantity) !== Number(product.quantity)) {
            await this.stock.moveStock(tx, { productId: product.id, type: 'adjustment', setTo: Number(quantity), reason: 'Excel import', userId: user.id });
          }
        });
      } catch (e) {
        result.errors.push({ row: n, message: e.message });
      }
    }
    return result;
  }

  /** Stock count: sets each product to the counted quantity and records the difference. */
  async stockCount(body: StockCountDto, user: User) {
    const changed = await this.db.transaction(
      async (tx) => {
        const out: { productId: number; before: number; after: number; difference: number }[] = [];
        await this.stock.lockProducts(tx, body.items.map((i) => i.productId));
        for (const it of body.items) {
          const r = await this.stock.moveStock(tx, {
            productId: it.productId,
            type: 'adjustment',
            setTo: it.countedQuantity,
            reason: body.reason || 'Stock count',
            userId: user.id,
          });
          if (r.change !== 0) out.push({ productId: it.productId, before: r.before, after: r.after, difference: r.change });
        }
        return out;
      },
    );
    return { checked: body.items.length, adjusted: changed.length, changes: changed };
  }

  /** Creates a product; openingQuantity becomes a first stock movement. */
  async create(dto: CreateProductDto, user: User) {
    const { openingQuantity, ...data } = dto;
    await this.checkSubCategory(data.categoryId, data.subCategoryId);
    return this.db.transaction(async (tx) => {
      await this.checkCodes(tx, data);
      const p = await tx.insert('products', data);
      if ((openingQuantity ?? 0) > 0) {
        await this.stock.moveStock(tx, { productId: p.id, type: 'adjustment', delta: openingQuantity, reason: 'Opening quantity', userId: user.id });
      }
      const created = await tx.one('SELECT * FROM products WHERE id = $1', [p.id]);
      await loadProducts(tx, [created]);
      return created;
    });
  }

  /** Products that were ever sold / bought / moved are only deactivated, never deleted. */
  async remove(id: number): Promise<any> {
    const p = await this.db.one(
      `SELECT EXISTS (SELECT 1 FROM stock_movements WHERE product_id = $1)
           OR EXISTS (SELECT 1 FROM sale_items WHERE product_id = $1)
           OR EXISTS (SELECT 1 FROM purchase_order_items WHERE product_id = $1) AS used
       FROM products WHERE id = $1`,
      [id],
    );
    if (!p) throw notFound();
    if (p.used) {
      await this.db.execute('UPDATE products SET active = false WHERE id = $1', [id]);
      return { deactivated: true };
    }
    await this.db.execute('DELETE FROM products WHERE id = $1', [id]);
    return { deleted: true };
  }

  /** Id of the category / brand with this name, creating it when missing (Excel import). */
  private async idByName(tx: Db, table: 'categories' | 'brands', name: string): Promise<number> {
    await tx.execute(`INSERT INTO ${table} (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`, [name]);
    return (await tx.one(`SELECT id FROM ${table} WHERE name = $1`, [name])).id;
  }
}
