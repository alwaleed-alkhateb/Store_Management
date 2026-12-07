// End-to-end tests of the whole HTTP API against a real PostgreSQL. They create real records, so use a throwaway database:
//   $env:TEST_DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/store_test?schema=public"
//   (apply the migrations and `npm run db:seed` on that database first), then `npm test`.
import assert from 'node:assert/strict';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';

const dbUrl = process.env.TEST_DATABASE_URL;
const run: (name: string, fn: () => Promise<void>) => void = dbUrl ? it : it.skip;
if (dbUrl) {
  process.env.DATABASE_URL = dbUrl;
  process.env.JWT_SECRET ||= 'test-secret';
}

let app: NestExpressApplication;
let base: string;
const tokens: Record<string, string> = {};

async function call(method: string, path: string, { token, body }: { token?: string; body?: unknown } = {}): Promise<{ status: number; body: any; data: any }> {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
  return { status: res.status, body: json, data: json?.data };
}

const login = async (email: string, password: string) => (await call('POST', '/auth/login', { body: { email, password } })).data.token;

beforeAll(async () => {
  if (!dbUrl) return;
  const { AppModule } = await import('../src/app.module');
  const { configureApp } = await import('../src/app.factory');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app);
  await app.listen(0);
  base = `http://localhost:${(app.getHttpServer().address() as any).port}/api/v1`;
  tokens.admin = await login('admin@store.com', 'Admin@123');
  // The expected totals below assume a 14% default tax rate (these tests are meant for a throwaway database)
  await call('PATCH', '/settings', { token: tokens.admin, body: { defaultTaxRate: 14, taxIncludedInPrice: false } });
  tokens.manager = await login('manager@store.com', 'Manager@123');
  tokens.cashier = await login('cashier@store.com', 'Cashier@123');
});

afterAll(async () => {
  if (app) await app.close();
});

describe('Store Management API', () => {
const find = async (sku: string, token = tokens.admin) => (await call('GET', `/products/lookup?code=${sku}`, { token })).data;

run('auth: wrong password is rejected, protected routes need a token', async () => {
  assert.equal((await call('POST', '/auth/login', { body: { email: 'admin@store.com', password: 'nope-nope' } })).status, 401);
  assert.equal((await call('GET', '/products')).status, 401);
  const me = await call('GET', '/auth/me', { token: tokens.cashier });
  assert.equal(me.data.role, 'Cashier');
  assert.equal(me.data.password, undefined);
});

run('validation errors use the documented shape', async () => {
  const r = await call('POST', '/categories', { token: tokens.admin, body: { name: 'ab' } });
  assert.equal(r.status, 400);
  assert.equal(r.body.status, 'error');
  assert.equal(r.body.errors[0].field, 'name');
});

run('phone numbers: Saudi mobiles (05xxxxxxxx) are accepted, other formats rejected', async () => {
  const t = tokens.cashier;
  for (const bad of ['01011111111', '0412345678', '055555555', '+966555555555', 'abcdefghij']) {
    const r = await call('POST', '/customers', { token: t, body: { name: 'Bad Phone', phone: bad } });
    assert.equal(r.status, 400, `${bad} should be rejected`);
    assert.equal(r.body.errors[0].field, 'phone');
  }
  const good = await call('POST', '/customers', { token: t, body: { name: 'Saudi Customer', phone: `05${String(Date.now() + 7).slice(-8)}` } });
  assert.equal(good.status, 201, JSON.stringify(good.body));
});

run('roles: cashier cannot manage users or see expenses; manager cannot edit settings', async () => {
  assert.equal((await call('GET', '/users', { token: tokens.cashier })).status, 403);
  assert.equal((await call('GET', '/expenses', { token: tokens.cashier })).status, 403);
  assert.equal((await call('PATCH', '/settings', { token: tokens.manager, body: { currency: 'USD' } })).status, 403);
  assert.equal((await call('POST', '/categories', { token: tokens.cashier, body: { name: 'Nope' } })).status, 403);
});

run('cashier can add a product but cannot change or delete it', async () => {
  const cat = (await call('GET', '/categories', { token: tokens.cashier })).data[0];
  const sku = `CSH-${Date.now()}`;
  const p = await call('POST', '/products', { token: tokens.cashier, body: { name: 'Cashier product', sku, categoryId: cat.id, costPrice: 1, sellingPrice: 2, openingQuantity: 3 } });
  assert.equal(p.status, 201, JSON.stringify(p.body));
  assert.equal(p.data.quantity, 3);
  assert.equal((await call('PATCH', `/products/${p.data.id}`, { token: tokens.cashier, body: { sellingPrice: 5 } })).status, 403);
  assert.equal((await call('DELETE', `/products/${p.data.id}`, { token: tokens.cashier })).status, 403);
  assert.equal((await call('GET', '/shifts', { token: tokens.admin })).status, 404);
});

run('a SKU or barcode belongs to one product only', async () => {
  const cola = await find('BEV-001');
  const body = (sku: string, barcode?: string) => ({ name: 'Code clash', sku, barcode, categoryId: cola.categoryId, costPrice: 1, sellingPrice: 2 });
  const t = tokens.admin;
  for (const clash of [body('BEV-001'), body('bev-001'), body(cola.barcode), body(`N-${Date.now()}`, 'BEV-001')]) {
    const r = await call('POST', '/products', { token: t, body: clash });
    assert.equal(r.status, 409, JSON.stringify(clash));
    assert.match(r.body.message, /Cola/);
  }
  const own = `SAME-${Date.now()}`;
  const p = await call('POST', '/products', { token: t, body: body(own, own) });
  assert.equal(p.status, 201, 'one product may use the same code as SKU and barcode');
  assert.equal((await call('PATCH', `/products/${p.data.id}`, { token: t, body: { sku: cola.barcode } })).status, 409);
  assert.equal((await call('PATCH', `/products/${p.data.id}`, { token: t, body: { sku: own, name: 'Renamed' } })).status, 200);
});

run('an out-of-stock product can get new stock, also by a cashier', async () => {
  const cat = (await call('GET', '/categories', { token: tokens.cashier })).data[0];
  const p = (await call('POST', '/products', { token: tokens.cashier, body: { name: 'Empty shelf', sku: `E-${Date.now()}`, categoryId: cat.id, costPrice: 1, sellingPrice: 2 } })).data;
  assert.equal(p.quantity, 0);
  const r = await call('POST', `/products/${p.id}/add-stock`, { token: tokens.cashier, body: { quantity: 12 } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.data.quantity, 12);
  for (const quantity of [0, -5]) {
    assert.equal((await call('POST', `/products/${p.id}/add-stock`, { token: tokens.cashier, body: { quantity } })).status, 400);
  }
  assert.equal((await call('POST', '/products/999999/add-stock', { token: tokens.cashier, body: { quantity: 1 } })).status, 404);
  assert.equal((await call('POST', '/stock-movements', { token: tokens.cashier, body: { productId: p.id, type: 'damaged', quantity: 1, reason: 'test' } })).status, 403);
  const moves = (await call('GET', `/stock-movements?productId=${p.id}`, { token: tokens.admin })).data;
  assert.equal(moves[0].reason, 'Stock added');
});

run('catalog CRUD + product rules', async () => {
  const name = `Test Cat ${Date.now()}`.slice(0, 30);
  const cat = await call('POST', '/categories', { token: tokens.manager, body: { name } });
  assert.equal(cat.status, 201);
  const sku = `T-${Date.now()}`;
  const bad = await call('POST', '/products', { token: tokens.manager, body: { name: 'Bad price', sku, categoryId: cat.data.id, costPrice: 10, sellingPrice: 5 } });
  assert.equal(bad.status, 400);
  const p = await call('POST', '/products', { token: tokens.manager, body: { name: 'Test product', sku, categoryId: cat.data.id, costPrice: 10, sellingPrice: 20, openingQuantity: 5 } });
  assert.equal(p.status, 201);
  assert.equal(p.data.quantity, 5);
  const dup = await call('POST', '/products', { token: tokens.manager, body: { name: 'Dup', sku, categoryId: cat.data.id, costPrice: 1, sellingPrice: 2 } });
  assert.equal(dup.status, 409);
  // a product with stock history is deactivated, not deleted
  const del = await call('DELETE', `/products/${p.data.id}`, { token: tokens.manager });
  assert.equal(del.data.deactivated, true);
  // category still used by the product -> 409
  assert.equal((await call('DELETE', `/categories/${cat.data.id}`, { token: tokens.manager })).status, 409);
});

run('POS: prices come from the server, stock goes down, overselling is blocked', async () => {
  const cola = await find('BEV-001');
  const t = tokens.cashier;
  const sale = await call('POST', '/sales', { token: t, body: { items: [{ productId: cola.id, quantity: 2 }], paymentMethod: 'cash', amountPaid: 50 } });
  assert.equal(sale.status, 201, JSON.stringify(sale.body));
  assert.match(sale.data.invoiceNumber, /^INV-\d{6}$/);
  assert.equal(sale.data.subtotal, 24);
  assert.equal(sale.data.taxTotal, 3.36);
  assert.equal(sale.data.grandTotal, 27.36);
  assert.equal(sale.data.change, 22.64);
  assert.equal((await find('BEV-001')).quantity, cola.quantity - 2);

  const tooMany = await call('POST', '/sales', { token: t, body: { items: [{ productId: cola.id, quantity: 100000 }], paymentMethod: 'cash', amountPaid: 9999999 } });
  assert.equal(tooMany.status, 409);
  assert.equal((await find('BEV-001')).quantity, cola.quantity - 2, 'failed sale must not change stock');

  const underpaid = await call('POST', '/sales', { token: t, body: { items: [{ productId: cola.id, quantity: 1 }], paymentMethod: 'cash', amountPaid: 1 } });
  assert.equal(underpaid.status, 400);

  const bigDiscount = await call('POST', '/sales', { token: t, body: { items: [{ productId: cola.id, quantity: 1 }], discountTotal: 8, paymentMethod: 'cash', amountPaid: 100 } });
  assert.equal(bigDiscount.status, 403, 'cashier above the discount limit');
  const mgrDiscount = await call('POST', '/sales', { token: tokens.manager, body: { items: [{ productId: cola.id, quantity: 1 }], discountTotal: 8, paymentMethod: 'cash', amountPaid: 100 } });
  assert.equal(mgrDiscount.status, 201, 'a manager may give a bigger discount');
});

run('returns: request -> approve restocks and updates the sale; cashier sees only own', async () => {
  const t = tokens.cashier;
  const cola = await find('BEV-001');
  const sale = (await call('POST', '/sales', { token: t, body: { items: [{ productId: cola.id, quantity: 3 }], paymentMethod: 'card', amountPaid: 41.04 } })).data;
  assert.equal(sale.grandTotal, 41.04);
  const stockAfterSale = (await find('BEV-001')).quantity;

  const over = await call('POST', '/sales-returns', { token: t, body: { saleId: sale.id, refundMethod: 'cash', items: [{ saleItemId: sale.items[0].id, quantity: 4 }] } });
  assert.equal(over.status, 409);

  const ret = await call('POST', '/sales-returns', { token: t, body: { saleId: sale.id, refundMethod: 'cash', items: [{ saleItemId: sale.items[0].id, quantity: 1, reason: 'Damaged box' }] } });
  assert.equal(ret.status, 201);
  assert.equal(ret.data.status, 'pending');
  assert.equal(ret.data.refundAmount, 13.68);
  assert.equal((await call('POST', `/sales-returns/${ret.data.id}/approve`, { token: t })).status, 403);

  const ok = await call('POST', `/sales-returns/${ret.data.id}/approve`, { token: tokens.manager });
  assert.equal(ok.data.status, 'approved');
  assert.equal((await find('BEV-001')).quantity, stockAfterSale + 1);
  const after = await call('GET', `/sales/${sale.id}`, { token: t });
  assert.equal(after.data.status, 'partially_returned');
  assert.equal(after.data.items[0].returnedQuantity, 1);
  assert.equal((await call('POST', `/sales-returns/${ret.data.id}/approve`, { token: tokens.manager })).status, 409);
});

run('void: restocks, and a sale with returns cannot be voided', async () => {
  const t = tokens.cashier;
  const water = await find('BEV-003');
  const sale = (await call('POST', '/sales', { token: t, body: { items: [{ productId: water.id, quantity: 4 }], paymentMethod: 'cash', amountPaid: 100 } })).data;
  assert.equal((await find('BEV-003')).quantity, water.quantity - 4);
  assert.equal((await call('POST', `/sales/${sale.id}/void`, { token: t, body: { reason: 'Mistake' } })).status, 403);
  const v = await call('POST', `/sales/${sale.id}/void`, { token: tokens.manager, body: { reason: 'Customer left' } });
  assert.equal(v.data.status, 'voided');
  assert.equal((await find('BEV-003')).quantity, water.quantity);
  assert.equal((await call('POST', `/sales/${sale.id}/void`, { token: tokens.manager, body: { reason: 'again' } })).status, 409);
});

run('credit sale needs a customer and keeps the balance on the account', async () => {
  const t = tokens.cashier;
  const chips = await find('SNK-001');
  const none = await call('POST', '/sales', { token: t, body: { items: [{ productId: chips.id, quantity: 1 }], paymentMethod: 'credit', amountPaid: 0 } });
  assert.equal(none.status, 400);
  const phone = `05${String(Date.now()).slice(-8)}`;
  const cust = (await call('POST', '/customers', { token: t, body: { name: 'Credit Customer', phone } })).data;
  const sale = await call('POST', '/sales', { token: t, body: { customerId: cust.id, items: [{ productId: chips.id, quantity: 2 }], paymentMethod: 'credit', amountPaid: 5 } });
  assert.equal(sale.status, 201, JSON.stringify(sale.body));
  const c = (await call('GET', `/customers/${cust.id}`, { token: t })).data;
  assert.equal(c.balance, sale.data.grandTotal - 5);
  assert.equal(c.totalPurchases, sale.data.grandTotal);
});

run('concurrency: 6 simultaneous sales of the last unit -> exactly one succeeds, stock never negative', async () => {
  const cat = (await call('GET', '/categories', { token: tokens.manager })).data[0];
  const sku = `LAST-${Date.now()}`;
  const p = (await call('POST', '/products', { token: tokens.manager, body: { name: 'Last unit', sku, categoryId: cat.id, costPrice: 1, sellingPrice: 2, openingQuantity: 1 } })).data;
  const results = await Promise.all(
    Array.from({ length: 6 }, () => call('POST', '/sales', { token: tokens.cashier, body: { items: [{ productId: p.id, quantity: 1 }], paymentMethod: 'cash', amountPaid: 10 } })),
  );
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  assert.equal(results.filter((r) => r.status === 409).length, 5);
  assert.equal((await find(sku)).quantity, 0);
});

run('purchase order: draft -> order -> receive (partial/full) -> pay; stock and supplier balance follow', async () => {
  const m = tokens.manager;
  const peanuts = await find('SNK-002');
  const supplier = (await call('GET', '/suppliers', { token: m })).data[0];
  const before = supplier.balance;
  const po = await call('POST', '/purchase-orders', { token: m, body: { supplierId: supplier.id, items: [{ productId: peanuts.id, quantity: 10, unitCost: 9 }], shippingCost: 10 } });
  assert.equal(po.status, 201);
  assert.match(po.data.poNumber, /^PO-\d{6}$/);
  assert.equal(po.data.totalAmount, 100);
  const itemId = po.data.items[0].id;
  assert.equal((await call('POST', `/purchase-orders/${po.data.id}/receive`, { token: m, body: { items: [{ itemId, quantity: 1 }] } })).status, 409, 'cannot receive a draft');
  await call('POST', `/purchase-orders/${po.data.id}/order`, { token: m });
  const part = await call('POST', `/purchase-orders/${po.data.id}/receive`, { token: m, body: { items: [{ itemId, quantity: 4 }] } });
  assert.equal(part.data.status, 'partially_received');
  assert.equal((await find('SNK-002')).quantity, peanuts.quantity + 4);
  assert.equal((await call('POST', `/purchase-orders/${po.data.id}/receive`, { token: m, body: { items: [{ itemId, quantity: 7 }] } })).status, 409, 'more than remaining');
  const full = await call('POST', `/purchase-orders/${po.data.id}/receive`, { token: m, body: { items: [{ itemId, quantity: 6 }] } });
  assert.equal(full.data.status, 'received');
  assert.equal((await call('POST', `/purchase-orders/${po.data.id}/payments`, { token: m, body: { amount: 60 } })).data.paymentStatus, 'partial');
  assert.equal((await call('POST', `/purchase-orders/${po.data.id}/payments`, { token: m, body: { amount: 60 } })).status, 409, 'more than due');
  const paid = await call('POST', `/purchase-orders/${po.data.id}/payments`, { token: m, body: { amount: 40 } });
  assert.equal(paid.data.paymentStatus, 'paid');
  const s = (await call('GET', `/suppliers/${supplier.id}`, { token: m })).data;
  assert.equal(s.balance, before + 90 - 100, 'owes 10*9 received value, paid 100');
  const ret = await call('POST', `/purchase-orders/${po.data.id}/return`, { token: m, body: { items: [{ itemId, quantity: 2 }] } });
  assert.equal(ret.status, 200);
  assert.equal((await find('SNK-002')).quantity, peanuts.quantity + 8);
});

run('stock: manual adjustment, damaged, count, never negative, movement history', async () => {
  const m = tokens.manager;
  const soap = await find('CLN-001');
  const adj = await call('POST', '/stock-movements', { token: m, body: { productId: soap.id, type: 'damaged', quantity: 2, reason: 'Leaking bottles' } });
  assert.equal(adj.status, 201);
  assert.equal(adj.data.quantity, -2);
  assert.equal((await call('POST', '/stock-movements', { token: m, body: { productId: soap.id, type: 'adjustment', quantity: -99999, reason: 'oops' } })).status, 409);
  assert.equal((await call('POST', '/stock-movements', { token: m, body: { productId: soap.id, type: 'adjustment', quantity: 1 } })).status, 400, 'reason required');
  const count = await call('POST', '/products/stock-count', { token: m, body: { items: [{ productId: soap.id, countedQuantity: soap.quantity }] } });
  assert.equal(count.data.adjusted, 1);
  assert.equal((await find('CLN-001')).quantity, soap.quantity);
  const hist = await call('GET', `/stock-movements?productId=${soap.id}`, { token: m });
  assert.ok(hist.body.meta.total >= 3);
  const low = await call('GET', '/products/low-stock', { token: m });
  assert.equal(low.status, 200);
});

run('products Excel: export then import the same file round-trips; bad rows are reported', async () => {
  const auth = { Authorization: `Bearer ${tokens.manager}` };
  const file = await (await fetch(`${base}/products/export`, { headers: auth })).arrayBuffer();
  const send = async (buf) => {
    const form = new FormData();
    form.append('file', new Blob([buf]), 'products.xlsx');
    return (await fetch(`${base}/products/import`, { method: 'POST', headers: auth, body: form })).json();
  };
  const same = await send(file);
  assert.equal(same.status, 'success', JSON.stringify(same));
  assert.equal(same.data.created, 0);
  assert.ok(same.data.updated >= 7);
  assert.equal(same.data.errors.length, 0);

  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('P');
  ws.addRow(['name', 'sku', 'category', 'costPrice', 'sellingPrice', 'quantity']);
  const sku = `IMP-${Date.now()}`;
  ws.addRow(['Imported item', sku, 'Imported Cat', 5, 9, 12]);
  ws.addRow(['Bad price item', `${sku}-B`, 'Imported Cat', 50, 9, 1]);
  const res = await send(await wb.xlsx.writeBuffer());
  assert.equal(res.data.created, 1);
  assert.equal(res.data.errors.length, 1);
  assert.equal(res.data.errors[0].row, 3);
  assert.equal((await find(sku, tokens.manager)).quantity, 12);
  assert.equal((await call('POST', '/products/import', { token: tokens.cashier })).status, 403);
});

run('dashboard, reports, excel export, notifications and audit log', async () => {
  const dash = await call('GET', '/dashboard', { token: tokens.admin });
  assert.ok(dash.data.today.invoices >= 1);
  assert.equal(dash.data.salesOverTime.length, 30);
  assert.ok(Array.isArray(dash.data.topProducts));
  const cdash = await call('GET', '/dashboard', { token: tokens.cashier });
  assert.equal(cdash.data.role, 'Cashier');

  for (const name of ['sales', 'profit', 'inventory', 'purchases', 'expenses']) {
    const r = await call('GET', `/reports/${name}`, { token: tokens.manager });
    assert.equal(r.status, 200, `${name}: ${JSON.stringify(r.body)}`);
    assert.ok(Array.isArray(r.data.columns) && Array.isArray(r.data.rows) && Array.isArray(r.data.summary), name);
  }
  assert.equal((await call('GET', '/reports/sales', { token: tokens.cashier })).status, 403);
  const xlsx = await fetch(`${base}/reports/sales?format=xlsx`, { headers: { Authorization: `Bearer ${tokens.admin}` } });
  assert.match(xlsx.headers.get('content-type') ?? '', /spreadsheetml/);
  assert.equal((await fetch(`${base}/products/export`, { headers: { Authorization: `Bearer ${tokens.admin}` } })).status, 200);

  const exp = await call('POST', '/expenses', { token: tokens.manager, body: { category: 'utilities', amount: 150, description: 'Electricity' } });
  assert.equal(exp.status, 201);

  const n = await call('GET', '/notifications/unread-count', { token: tokens.manager });
  assert.ok(n.data.count >= 1);
  assert.equal((await call('PATCH', '/notifications/read-all', { token: tokens.manager })).status, 200);
  assert.equal((await call('GET', '/notifications/unread-count', { token: tokens.manager })).data.count, 0);

  const logs = await call('GET', '/audit-logs?limit=50', { token: tokens.admin });
  assert.ok(logs.data.length > 0);
  assert.ok(logs.data.some((l) => l.entity === 'sales' && l.action === 'create'));
  assert.ok(!JSON.stringify(logs.data).includes('Admin@123'), 'passwords must never reach the audit log');
  assert.equal((await call('GET', '/audit-logs', { token: tokens.manager })).status, 403);
});

run('password change signs out older tokens; reset code flow rejects bad codes', async () => {
  const email = `tmp${Date.now()}@store.com`;
  const u = await call('POST', '/users', { token: tokens.admin, body: { name: 'Temp User', email, password: 'Temp@123', role: 'Cashier' } });
  assert.equal(u.status, 201);
  const old = await login(email, 'Temp@123');
  assert.equal((await call('GET', '/auth/me', { token: old })).status, 200);
  await new Promise((r) => setTimeout(r, 1100));
  const changed = await call('PATCH', '/auth/me/password', { token: old, body: { currentPassword: 'Temp@123', newPassword: 'Temp@456' } });
  assert.equal(changed.status, 200);
  assert.equal((await call('GET', '/auth/me', { token: old })).status, 401);
  assert.equal((await call('GET', '/auth/me', { token: changed.data.token })).status, 200);
  assert.equal((await call('POST', '/auth/reset-password', { body: { email, code: '000000', newPassword: 'Temp@789' } })).status, 400);
  assert.equal((await call('PATCH', `/users/${u.data.id}/active`, { token: tokens.admin, body: { active: false } })).data.active, false);
  assert.equal((await call('POST', '/auth/login', { body: { email, password: 'Temp@456' } })).status, 401);
});

});
