// TRIVENA Business Management Platform — Core TypeScript Type Definitions

export type NavigationPage =
  | 'Dashboard'
  | 'Purchase Details'
  | 'Expenses'
  | 'Selling Details'
  | 'Invoice'
  | 'Master'
  | 'Price Tag'
  | 'Price Catalog'
  | 'Inventory'
  | 'Exhibition'
  | 'Settings';

export interface ExhibitionRecord {
  id: string;
  name: string;
  area?: string;
  city?: string;
  fromDate: string;
  toDate: string;
  charges: number;
  contactPerson?: string;
  contactNumber?: string;
  notes?: string;
  created_at?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'staff';
  created_at: string;
}

export interface ExpenseItem {
  id: string;
  name: string;
  value: number;
}

export interface MasterDefaults {
  id?: string;
  user_id?: string;
  brandCode: string;
  codePrefix: string;
  defaultMargin: number;
  defaultExpenses: number;
  defaultDiscount: number;
  lowStockAlert: number;
}

export interface MasterItem {
  id: string;
  name: string;
  code?: string;
  color_hex?: string;
  created_at?: string;
  usage_count?: number;
}

export interface MasterVendor {
  id: string;
  name: string;
  contact_number?: string;
  address?: string;
  city?: string;
  gst_number?: string;
  created_at?: string;
  usage_count?: number;
}

export interface Product {
  id: string;
  sku: string;
  code: string;
  product: string;
  product_type: string;
  pattern: string;
  color: string;
  vendor: string;
  city: string;
  purchase_price: number;
  expense_snapshot: number;
  expense_breakdown?: ExpenseItem[];
  created_at: string;
  updated_at?: string;
  // Computed client-side fields
  is_sold?: boolean;
}

export interface SellingRecord {
  id: string;
  product_id?: string;
  code: string;
  product_type: string;
  pattern: string;
  color: string;
  vendor: string;
  purchase_price: number;
  purchase_expenses: number;
  landing_cost: number;
  margin_percent: number;
  extra_expenses: number;
  calculated_price: number;
  tag_price: number;
  selling_price: number;
  discount_amount: number;
  discount_percent: number;
  profit: number;
  sale_date: string;
  customer_name?: string;
  customer_phone?: string;
  payment_method?: string;
  created_at: string;
}

export interface ExpenseRecord {
  id: string;
  expense_date: string;
  vendor: string;
  description: string;
  quantity: number;
  per_qty_cost: number;
  discount_percent: number;
  gst_percent: number;
  subtotal: number;
  discount_amount: number;
  gst_amount: number;
  total_expense: number;
  paid_by?: string;
  created_at: string;
}

export interface Invoice {
  id: string;
  invoice_number?: string;
  invoice_date: string;
  vendor: string;
  description?: string;
  hsn_number?: string;
  product_type?: string;
  buying_quantity: number;
  per_qty_cost: number;
  discount_percent: number;
  gst_percent: number;
  delivery_charges: number;
  total_amount: number;
  payment_status: 'Paid' | 'Unpaid' | 'Partial';
  paid_by?: string;
  attachment_url?: string;
  attachment_type?: string;
  source_file?: string;
  source_sheet?: string;
  created_at: string;
}

export interface PriceTagBatchItem {
  id: string;
  code: string;
  price: number | '';
  custom_tag?: boolean;
}

export interface DashboardMetrics {
  totalSarees: number;
  availableStock: number;
  soldSarees: number;
  totalPurchaseValue: number;
  totalSellingRevenue: number;
  totalExpenses: number;
  totalProfit: number;
  inventoryValue: number;
}
