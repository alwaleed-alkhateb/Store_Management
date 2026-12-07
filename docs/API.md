# Store Management API contract (v1)

Base URL: `/api/v1` (backend on port 5000; the frontend dev server proxies `/api` and `/uploads` to it).
Auth: `Authorization: Bearer <jwt>` on every route except the public ones marked **(public)**.
Roles: `Admin`, `Manager`, `Cashier`. JSON field names are camelCase. Money/quantity values are JSON **numbers**. Dates are ISO strings.

## Envelope

- Success: `{ "status": "success", "data": <object|array> }`
- Lists add `"meta": { "page", "limit", "total", "pages" }`
- Error: `{ "status": "error", "message": "text", "errors": [{ "field": "name", "message": "..." }] }` (`errors` only for validation, HTTP 400). Other codes: 401 not logged in / bad token, 403 role not allowed, 404, 409 conflict (duplicate or in use).

## List query params (every list endpoint)

`page` (default 1), `limit` (default 20, max 200), `sort` (e.g. `-createdAt` or `name`), `search` (keyword; searched fields noted per resource). Extra filters are listed per resource. Date filters `from` / `to` are `YYYY-MM-DD`.

## Auth
| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/auth/login` (public) | `{email,password}` | `{token,user}` |
| POST | `/auth/forgot-password` (public) | `{email}` | `{message}` (6-digit code emailed; printed in server console when SMTP is not configured) |
| POST | `/auth/reset-password` (public) | `{email,code,newPassword}` | `{token,user}` |
| GET | `/auth/me` | | user |
| PATCH | `/auth/me` | `{name?,phone?,avatar?}` | user |
| PATCH | `/auth/me/password` | `{currentPassword,newPassword}` | `{token,user}` |
| POST | `/auth/logout` | | `{message}` |

**user**: `{id,name,email,role,phone,avatar,active,lastLogin,createdAt,updatedAt}` (never the password).

## Users (Admin full; Manager read only)
`GET /users` (filters `role`, `active`; search name/email), `GET /users/:id`, `POST /users` `{name,email,password,role,phone?,avatar?,active?}`, `PATCH /users/:id` (same fields, all optional, no password), `DELETE /users/:id`, `PATCH /users/:id/password` `{newPassword}`, `PATCH /users/:id/active` `{active}`.

## Catalog (read: any role; write: Admin, Manager)
- `/categories` — `{id,name,description,image}`; search name.
- `/sub-categories` — `{id,name,categoryId,category:{id,name}}`; filter `categoryId`; search name.
- `/brands` — `{id,name,image}`; search name.
- `/suppliers` (Admin, Manager only) — `{id,name,contactPerson,phone,email,address,taxNumber,balance,notes,active}`; filter `active`; search name/phone. Extra: `GET /suppliers/:id/purchases` → list of purchase orders.

Standard CRUD: `GET /x`, `GET /x/:id`, `POST /x`, `PATCH /x/:id`, `DELETE /x/:id`. Deleting something still referenced returns 409.

## Products (read and create: any role; every other change: Admin, Manager)
**product**: `{id,name,sku,barcode,description,categoryId,subCategoryId,brandId,supplierId,unit,costPrice,sellingPrice,taxRate,quantity,reorderLevel,location,imageCover,images:[url],hasExpiry,active, category:{id,name}, subCategory:{id,name}|null, brand:{id,name}|null, supplier:{id,name}|null}`.
`unit` ∈ `piece|kg|liter|box|pack`. `quantity` is read-only through `POST/PATCH` (it is changed only by stock movements). `taxRate` null = use the Settings default.
- `GET /products` filters: `categoryId,subCategoryId,brandId,supplierId,active,lowStock=true,outOfStock=true`; search name/sku/barcode.
- `GET /products/low-stock` → products with `quantity <= reorderLevel` (list envelope).
- `POST /products/:id/add-stock` (any role) `{quantity > 0, reason?}` adds stock and returns the product.
- A SKU or barcode may not equal the SKU or barcode of another product (ignoring case): 409.
- `GET /products/lookup?code=` → exact barcode or SKU match (404 if none).
- `POST /products` `{name,sku,barcode?,description?,categoryId,subCategoryId?,brandId?,supplierId?,unit?,costPrice,sellingPrice,taxRate?,reorderLevel?,location?,imageCover?,images?,hasExpiry?,active?, openingQuantity?}`.
- `DELETE /products/:id` hard-deletes when unused, otherwise deactivates the product and returns `{deactivated:true}`.
- `POST /products/stock-count` `{reason?, items:[{productId,countedQuantity}]}` → creates `adjustment` movements for differences.
- `GET /products/export` → `.xlsx` download. `POST /products/import` multipart `file` (.xlsx, columns: name, sku, barcode, category, brand, unit, costPrice, sellingPrice, quantity, reorderLevel) → `{created,updated,errors:[{row,message}]}`.
- `POST /uploads` multipart `file` (image) → `{url}` (Admin, Manager, Cashier).

## Stock movements (Admin, Manager)
**movement**: `{id,productId,product:{id,name,sku},type,quantity,quantityBefore,quantityAfter,referenceType,referenceId,reason,createdById,createdBy:{id,name},createdAt}`. `type` ∈ `purchase|sale|sale_return|purchase_return|adjustment|damaged|expired`.
- `GET /stock-movements` filters `productId,type,from,to`; `GET /stock-movements/:id`.
- `POST /stock-movements` `{productId,type:'adjustment'|'damaged'|'expired',quantity (signed number; damaged/expired are always taken out),reason (required)}`.

## Purchase orders (Admin, Manager)
**purchaseOrder**: `{id,poNumber,supplierId,supplier:{id,name},items:[{id,productId,product:{id,name,sku},quantity,unitCost,receivedQuantity,expiryDate}],subtotal,taxAmount,shippingCost,totalAmount,paidAmount,paymentStatus,status,expectedDate,receivedAt,createdById,createdBy:{id,name},notes,createdAt}`.
`status` ∈ `draft|ordered|partially_received|received|cancelled`; `paymentStatus` ∈ `unpaid|partial|paid`.
- `GET /purchase-orders` filters `supplierId,status,paymentStatus,from,to`; search poNumber. `GET /purchase-orders/:id`.
- `POST /purchase-orders` `{supplierId,items:[{productId,quantity,unitCost,expiryDate?}],taxAmount?,shippingCost?,expectedDate?,notes?,status?:'draft'|'ordered'}`; `PATCH /purchase-orders/:id` same body (draft only).
- `POST /:id/order` (draft → ordered), `POST /:id/cancel`, `POST /:id/receive` `{items:[{itemId,quantity}]}`, `POST /:id/payments` `{amount}`, `POST /:id/return` `{reason?,items:[{itemId,quantity}]}` (return received goods to the supplier).

## Customers (Admin, Manager full; Cashier: list, get, create, update)
`{id,name,phone,email,address,loyaltyPoints,totalPurchases,balance,notes}`; search name/phone. `GET /customers/:id/sales` → that customer's sales (list envelope).

## Sales / POS
**sale**: `{id,invoiceNumber,cashierId,cashier:{id,name},customerId,customer:{id,name,phone}|null,items:[{id,productId,productName,quantity,unitPrice,costPrice,discount,taxAmount,total, returnedQuantity}],payments:[{id,method,amount}],subtotal,discountTotal,taxTotal,grandTotal,paymentMethod,amountPaid,change,status,voidedById,voidReason,notes,createdAt}`.
`paymentMethod` ∈ `cash|card|wallet|mixed|credit`; `status` ∈ `completed|partially_returned|returned|voided`.
- `POST /sales` (Admin, Manager, Cashier) body `{customerId?,items:[{productId,quantity,discount?}],discountTotal?,paymentMethod,payments?:[{method,amount}],amountPaid,notes?}`. The **server** takes prices and tax from the product records. `item.discount` is a money amount for the whole line; `discountTotal` is an extra money discount on the whole invoice (a Cashier may not exceed `Settings.maxDiscountWithoutApproval` % of the subtotal; Manager/Admin may). `credit` requires a customer and leaves the unpaid part on the customer balance. `mixed` requires `payments` summing to `amountPaid`.
- `GET /sales` filters `from,to,cashierId,customerId,paymentMethod,status`; search invoiceNumber. A Cashier only sees their own sales. `GET /sales/:id`.
- `POST /sales/:id/void` `{reason}` (Admin any day; Manager same day only) — restocks and reverses customer totals.

## Sales returns
**salesReturn**: `{id,returnNumber,saleId,sale:{id,invoiceNumber},customerId,items:[{id,saleItemId,productId,productName,quantity,unitPrice,reason,restock}],refundAmount,refundMethod,status,createdById,createdBy:{id,name},approvedById,createdAt}`; `refundMethod` ∈ `cash|card|store_credit`; `status` ∈ `pending|approved|rejected`.
- `POST /sales-returns` (any role) `{saleId,refundMethod,items:[{saleItemId,quantity,reason?,restock?}]}` (server computes `refundAmount`).
- `GET /sales-returns` filters `status,from,to,saleId` (Cashier: own only); `GET /sales-returns/:id`; `POST /sales-returns/:id/approve`, `POST /sales-returns/:id/reject` (Admin, Manager).

## Expenses (Admin, Manager)
`{id,category,amount,date,description,receiptImage,createdById,createdBy:{id,name}}`; `category` ∈ `rent|salaries|utilities|maintenance|supplies|other`; filters `category,from,to`; search description.


## Settings (read: any role; write: Admin)
`GET /settings`, `PATCH /settings` → `{id,storeName,logo,address,phone,email,taxNumber,currency,defaultTaxRate,taxIncludedInPrice,receiptFooter,loyaltyPointsRate,maxDiscountWithoutApproval,lowStockAlert}`.

## Notifications (current user)
`GET /notifications` (filter `unread=true`), `GET /notifications/unread-count` → `{count}`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `DELETE /notifications/:id`. **notification**: `{id,type,message,link,isRead,createdAt}`; `type` ∈ `low_stock|purchase_order|return_request|system`.

## Audit log (Admin)
`GET /audit-logs` filters `userId,action,entity,from,to`; `GET /audit-logs/:id`. **log**: `{id,userId,user:{id,name},action,entity,entityId,changes,ip,createdAt}`.

## Dashboard & reports
- `GET /dashboard` (any role). Admin/Manager: `{role,today:{sales,invoices,profit,returns},lowStockCount,pendingReturns,salesOverTime:[{date,total}] (last 30 days),salesByCategory:[{name,total}],topProducts:[{name,quantity,total}]}`. Cashier: `{role, todaySales, todayInvoices}`.
- Reports (Admin, Manager) — `GET /reports/{sales|profit|inventory|purchases|expenses}` with `from`,`to` (and `groupBy=day|week|month` for sales, `cashierId`, `paymentMethod`, `customerId`). Always returns `{status,data:{title,summary:[{label,value,type:'money'|'number'}],columns:[{key,label,type?:'money'|'number'|'date'}],rows:[{...}]}}`. Add `format=xlsx` to download an Excel file instead.
