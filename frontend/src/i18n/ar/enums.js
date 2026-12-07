// Enum / status / label values shown through humanize() or Badge (keys are the humanized English form).
export default {
  // Roles
  Admin: 'مدير النظام',
  Manager: 'المدير',
  Cashier: 'أمين الصندوق',

  // Units
  Piece: 'قطعة',
  Kg: 'كجم',
  Liter: 'لتر',
  Box: 'علبة',
  Pack: 'عبوة',

  // Stock movement types
  Purchase: 'شراء',
  Sale: 'بيع',
  'Sale return': 'مرتجع بيع',
  'Purchase return': 'مرتجع شراء',
  Adjustment: 'تسوية',
  Damaged: 'تالف',
  Expired: 'منتهي الصلاحية',

  // Reference types
  'Purchase order': 'أمر شراء',
  'Sales return': 'مرتجع مبيعات',

  // Purchase order status
  Draft: 'مسودة',
  Ordered: 'تم الطلب',
  'Partially received': 'مستلم جزئيًا',
  Received: 'مستلم',
  Cancelled: 'ملغي',

  // Payment status
  Unpaid: 'غير مدفوع',
  Partial: 'جزئي',
  Paid: 'مدفوع',

  // Payment / refund methods
  Cash: 'نقدًا',
  Card: 'بطاقة',
  Wallet: 'محفظة إلكترونية',
  Mixed: 'مختلط',
  Credit: 'آجل',
  'Store credit': 'رصيد المتجر',

  // Sale status
  Completed: 'مكتمل',
  'Partially returned': 'مرتجع جزئيًا',
  Returned: 'مرتجع',
  Voided: 'ملغاة',

  // Return status
  Pending: 'قيد الانتظار',
  Approved: 'موافق عليه',
  Rejected: 'مرفوض',

  // Expense categories
  Rent: 'الإيجار',
  Salaries: 'الرواتب',
  Utilities: 'المرافق',
  Maintenance: 'الصيانة',
  Supplies: 'المستلزمات',
  Other: 'أخرى',

  // Shift status
  Open: 'مفتوحة',
  Closed: 'مغلقة',

  // Notification types
  'Low stock': 'مخزون منخفض',
  'Return request': 'طلب إرجاع',
  System: 'النظام',

  // Audit actions
  Create: 'إنشاء',
  Update: 'تحديث',
  Login: 'تسجيل دخول',
  Void: 'إلغاء',
  Adjust: 'تسوية',

  // Booleans
  True: 'نعم',
  False: 'لا',
  Yes: 'نعم',
  No: 'لا',
  Active: 'نشط',
  Inactive: 'غير نشط',

  // Audit-log entity names
  Category: 'تصنيف',
  'Sub category': 'تصنيف فرعي',
  Subcategory: 'تصنيف فرعي',
  Brand: 'علامة تجارية',
  Product: 'منتج',
  Supplier: 'مورد',
  Customer: 'عميل',
  Expense: 'مصروف',
  User: 'مستخدم',
  Shift: 'وردية',
  Settings: 'الإعدادات',
  Setting: 'الإعدادات',
  'Stock movement': 'حركة مخزون',
  Notification: 'إشعار',
  Upload: 'رفع',
};
