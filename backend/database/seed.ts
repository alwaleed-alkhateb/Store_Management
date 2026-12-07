import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { Db, poolConfig } from '../src/database/pool';
import type { Role } from '../src/database/types';

const pool = new Pool(poolConfig(process.env.DATABASE_URL!));
const db = new Db(pool);

const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@store.com';
const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';

/** Creates the user unless the email exists, and returns its id. */
async function user(name: string, email: string, password: string, role: Role, phone: string): Promise<number> {
  await db.execute('INSERT INTO users (name, email, role, phone, password) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING',
    [name, email, role, phone, await bcrypt.hash(password, 12)]);
  return (await db.one('SELECT id FROM users WHERE email = $1', [email])).id;
}

/** Inserts a named row (category / brand) unless it exists, and returns its id. */
async function named(table: 'categories' | 'brands', name: string): Promise<number> {
  await db.execute(`INSERT INTO ${table} (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`, [name]);
  return (await db.one(`SELECT id FROM ${table} WHERE name = $1`, [name])).id;
}

async function main() {
  const adminId = await user('Store Admin', adminEmail, adminPassword, 'Admin', '0500000001');
  await db.execute(
    `INSERT INTO settings (id, store_name, address, phone, currency, default_tax_rate, receipt_footer, loyalty_points_rate)
     VALUES (1, 'My Store', 'King Fahd Road, Riyadh', '0112500000', 'SR', 15, 'Thank you for shopping with us!', 0.1)
     ON CONFLICT (id) DO NOTHING`,
  );

  // Demo data (skipped when the store already has products or SEED_DEMO=false)
  if (process.env.SEED_DEMO === 'false' || (await db.one('SELECT COUNT(*)::int AS n FROM products')).n > 0) {
    console.log(`Seed done. Admin: ${adminEmail}`);
    return;
  }
  await user('Mona Manager', 'manager@store.com', 'Manager@123', 'Manager', '0500000002');
  await user('Carl Cashier', 'cashier@store.com', 'Cashier@123', 'Cashier', '0500000003');

  const cats: Record<string, number> = {};
  for (const name of ['Beverages', 'Snacks', 'Dairy', 'Cleaning']) cats[name] = await named('categories', name);
  const subs: Record<string, number> = {};
  for (const [cat, name] of [['Beverages', 'Soft drinks'], ['Beverages', 'Water'], ['Snacks', 'Chips'], ['Dairy', 'Milk']]) {
    await db.execute('INSERT INTO sub_categories (name, category_id) VALUES ($1, $2) ON CONFLICT (category_id, name) DO NOTHING', [name, cats[cat]]);
    subs[name] = (await db.one('SELECT id FROM sub_categories WHERE category_id = $1 AND name = $2', [cats[cat], name])).id;
  }
  const brands: Record<string, number> = {};
  for (const name of ['FreshCo', 'CrispyBite', 'PureWave']) brands[name] = await named('brands', name);
  const supplier = await db.insert('suppliers', { name: 'Delta Wholesale', contactPerson: 'Omar Ali', phone: '0112551234', email: 'sales@delta.example' });

  const demo: [string, string, string, string, string | null, string | null, number, number, number][] = [
    ['Cola 330ml', 'BEV-001', '6221000000011', 'Beverages', 'Soft drinks', 'FreshCo', 8, 12, 60],
    ['Orange Juice 1L', 'BEV-002', '6221000000028', 'Beverages', 'Soft drinks', 'FreshCo', 18, 28, 30],
    ['Mineral Water 1.5L', 'BEV-003', '6221000000035', 'Beverages', 'Water', 'PureWave', 4, 7, 100],
    ['Potato Chips 50g', 'SNK-001', '6221000000042', 'Snacks', 'Chips', 'CrispyBite', 6, 10, 80],
    ['Salted Peanuts 100g', 'SNK-002', '6221000000059', 'Snacks', null, 'CrispyBite', 9, 15, 4],
    ['Full Cream Milk 1L', 'DAI-001', '6221000000066', 'Dairy', 'Milk', 'FreshCo', 24, 32, 40],
    ['Dish Soap 500ml', 'CLN-001', '6221000000073', 'Cleaning', null, null, 20, 35, 25],
  ];
  for (const [name, sku, barcode, cat, sub, brand, cost, price, qty] of demo) {
    const p = await db.insert('products', {
      name,
      sku,
      barcode,
      categoryId: cats[cat],
      subCategoryId: sub ? subs[sub] : null,
      brandId: brand ? brands[brand] : null,
      supplierId: supplier.id,
      costPrice: cost,
      sellingPrice: price,
      quantity: qty,
      reorderLevel: 10,
    });
    await db.insert('stock_movements', { productId: p.id, type: 'adjustment', quantity: qty, quantityBefore: 0, quantityAfter: qty, reason: 'Opening quantity (seed)', createdById: adminId });
  }
  await db.insert('customers', { name: 'Sara Hassan', phone: '0511111111' });

  console.log('Seed done.');
  console.log(`  Admin:   ${adminEmail} / ${adminPassword}`);
  console.log('  Manager: manager@store.com / Manager@123');
  console.log('  Cashier: cashier@store.com / Cashier@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
