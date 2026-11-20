# TRIVENA — Business Management Platform (Saree Retail OS)

> **Timeless. Elegant. Yours.**  
> Full-Stack Saree Retail & Inventory Management Platform built with React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, and Supabase PostgreSQL.

---

## 💎 Features & Platform Modules

### 1. Dashboard (`src/pages/Dashboard.tsx`)
- Real-time business metrics calculated directly from database records (no hardcoded data).
- KPI Cards: Total Saree Records, Available Stock, Sold Sarees, Total Purchase Value, Total Selling Revenue, Total Expenses, Net Profit.
- Interactive Recharts:
  - Inventory breakdown by Saree Type
  - Stock vs Sold distribution ratio
- Dynamic multi-filter bar: Filter by Vendor, Saree Type, or Stock Status.
- Recent Purchases and Sales activity tables with one-click navigation.

### 2. Purchase Details (`src/pages/PurchaseDetails.tsx`)
- Import Excel workbooks (`.xlsx`, `.xls`) with smart header auto-detection (SKU, Code, Type, Pattern, Color, Vendor, Purchase).
- Pre-import Expense Configuration Modal: configure per-piece expenses (Tag, Delivery Bag, Shipping, Branding) with automatic landing cost calculation.
- Download standard TRIVENA purchase Excel template.
- Saree inventory register with full CRUD, search across all columns, column-specific filters, sorting, dynamic serial numbers, and Excel/CSV export.
- **Strict Business Rule**: Unique Saree Code constraint enforced.

### 3. Selling Details (`src/pages/SellingDetails.tsx`)
- Dedicated saree sales management workflow:
  1. Enter saree Code from purchases.
  2. Auto-fetch product specifications, purchase price, and landing cost.
  3. Validate against duplicates: **One saree Code can only be sold once**.
  4. Display margin %, calculated tag price, custom tag price override, and actual selling price.
  5. Automatically compute discount amount, discount %, and net profit.
- Sales register with customer tracking, filters, pagination, and Excel export.

### 4. Expense Register (`src/pages/Expenses.tsx`)
- Professional Add Expense modal with real-time dynamic total preview:
  - Subtotal = Quantity × Per-Quantity Cost
  - Discount Amount = Subtotal × Discount %
  - GST Amount = (Subtotal - Discount) × GST %
  - Total Expense = Subtotal - Discount + GST
- Complete operational cost register with payment account tracking and Excel export.

### 5. Price Tag Generator (`src/pages/PriceTag.tsx`)
- High-resolution 60 × 90 mm TRIVENA tag artwork canvas.
- Batch printing: queue multiple distinct saree tags into one print run.
- Real-time live tag preview updating synchronously as you type.
- Print-only layout isolated via CSS `@media print` (admin interface is completely hidden; only authentic 60×90mm tags print).

### 6. Invoice Management (`src/pages/Invoice.tsx`)
- Purchase bill register with HSN codes, quantity, cost, GST %, and delivery charges.
- Payment status tracking (Paid, Unpaid, Partial).
- Invoice voucher document upload (PDF, PNG, JPG) with instant download link.
- **Strict Rule**: Invoices do not modify inventory unless explicitly imported.

### 7. Master Settings (`src/pages/Master.tsx`)
- 6 Configuration sections:
  1. **SKU & Defaults**: Brand code (`TR`), product prefix (`TRIS`), default margin %, default expenses, discount %, low stock alert.
  2. **Patterns**: Pattern catalog with live usage count.
  3. **Colors**: Color catalog with live usage count.
  4. **Product Types**: Saree types with live usage count.
  5. **Vendors**: Supplier directory with contact, city, and GST number.
  6. **Backup & Data**: Export full JSON database backups and restore from archives.
- **Deletion Protection**: Master items currently linked to active inventory or sales records cannot be deleted accidentally.

### 8. Price Catalog (`src/pages/PriceCatalog.tsx`)
- Client-facing and wholesale price list with suggested tag prices and live availability status.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Node.js 18+ (tested on Node v20/v22/v26)
- npm or pnpm

### 2. Installation
```bash
# Clone or navigate to the project directory
cd trivena

# Install dependencies
npm install
```

### 3. Supabase Database Setup
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard.
3. Copy and run the entire SQL migration script from `supabase/migrations/001_initial_schema.sql`.
4. Copy your project URL and anon public key into `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
5. *(Optional)* If you run without Supabase credentials, the app automatically runs in **Local DB Mode** with browser persistence, allowing full offline operation!

### 4. Run Development Server
```bash
npm run dev
```

### 5. Production Build
```bash
npm run build
npm run preview
```

---

## 📐 Business Calculation Formulas

```
Landing Cost     = Purchase Price + Expense Snapshot
Margin Amount    = Landing Cost × (1 + Margin% / 100)
Calculated Price = Margin Amount + Extra Expenses
Tag Price        = User Manual Override OR Calculated Price
Discount Amount  = Tag Price − Actual Selling Price
Discount %       = (Discount Amount / Tag Price) × 100
Profit           = Actual Selling Price − Purchase Price − Expense Snapshot
```

---

## 🎨 Brand Design Tokens

- **Chocolate Brown**: `#4a2d18` (Sidebar, headings, primary branding)
- **Trivena Gold**: `#c99b45` (Primary action buttons, active indicators)
- **Burgundy Accent**: `#560110` (Highlight metrics, destructive badges)
- **Warm Ivory Background**: `#f5f1ea`
- **Card Sub-background**: `#faf6ee`
- **Headings Font**: Playfair Display / Georgia (serif)
- **Body Font**: Inter (sans-serif)
