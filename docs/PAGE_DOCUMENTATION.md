# TRIVENA Admin Console — Page & Module Documentation

## Table of Contents
- [1. Module Overview](#1-module-overview)
- [2. Executive Dashboard (`src/pages/Dashboard.tsx`)](#2-executive-dashboard)
- [3. Purchase Details / Inward Inventory (`src/pages/PurchaseDetails.tsx`)](#3-purchase-details--inward-inventory)
- [4. Selling Details / Outward Checkout (`src/pages/SellingDetails.tsx`)](#4-selling-details--outward-checkout)
- [5. Expenses Management (`src/pages/Expenses.tsx`)](#5-expenses-management)
- [6. Invoice & Optical Character Recognition (`src/pages/Invoice.tsx`)](#6-invoice--optical-character-recognition)
- [7. Master Configuration (`src/pages/Master.tsx`)](#7-master-configuration)
- [8. Luxury Price Tag Studio (`src/pages/PriceTag.tsx`)](#8-luxury-price-tag-studio)
- [9. Wholesale Price Catalog (`src/pages/PriceCatalog.tsx`)](#9-wholesale-price-catalog)
- [10. Business & System Settings (`src/pages/Settings.tsx`)](#10-business--system-settings)
- [11. Authentication Portal (`src/pages/LoginPage.tsx` & Runtime Auth)](#11-authentication-portal)
- [12. Realtime Retail Engine Extensions (`index.html`)](#12-realtime-retail-engine-extensions)
  - [12.1 Inventory Tab & Single-Line Filter Toolbar](#121-inventory-tab--single-line-filter-toolbar)
  - [12.2 Exhibition Management Module](#122-exhibition-management-module)
- [13. Page Verification & Feature Matrix](#13-page-verification--feature-matrix)

---

## 1. Module Overview

The TRIVENA Admin Console consists of 10 primary React application pages mounted via `src/App.tsx`, supplemented by 2 specialized runtime views (`Inventory` and `Exhibition`) implemented inside the standalone retail engine.

| Page / Module | Source File | Route / Navigation Key | Primary Purpose |
|---|---|---|---|
| **Dashboard** | `src/pages/Dashboard.tsx` | `'Dashboard'` | Executive KPIs, revenue metrics, inventory health, donut distribution charts |
| **Purchase Details** | `src/pages/PurchaseDetails.tsx` | `'Purchase Details'` | Inward saree register, Excel batch importing, expense snapshots, landing cost calculation |
| **Selling Details** | `src/pages/SellingDetails.tsx` | `'Selling Details'` | Retail outward checkout, single-sale enforcement, customer logging, profit margins |
| **Expenses** | `src/pages/Expenses.tsx` | `'Expenses'` | Operational ledger, vendor payouts, GST/discount breakdown, payment methods |
| **Invoice** | `src/pages/Invoice.tsx` | `'Invoice'` | B2B purchase bills, Tesseract OCR scan extraction, delivery surcharge tracking |
| **Master** | `src/pages/Master.tsx` | `'Master'` | Saree types, fabric patterns, color hex codes, vendors, store defaults, luxury view modal |
| **Price Tag** | `src/pages/PriceTag.tsx` | `'Price Tag'` | 60x90mm luxury tag canvas artwork, batch print queue, coordinate calibration |
| **Price Catalog** | `src/pages/PriceCatalog.tsx` | `'Price Catalog'` | Wholesale catalog, stock availability status, suggested retail tag pricing |
| **Settings** | `src/pages/Settings.tsx` | `'Settings'` | Business identity, user roles, security PIN/password, JSON backup/restore |
| **Login Page** | `src/pages/LoginPage.tsx` | Auth Portal | Supabase Magic Link / OTP authentication and administrative session gateway |
| **Inventory Tab** | `index.html` (Engine) | `inventory` | 1-line filter toolbar, 151-product worksheet, batch actions, photo previews |
| **Exhibition Tab** | `index.html` (Engine) | `exhibition` | Multi-day pop-up exhibition counter, booth cash settlement, live booth stock |

---

## 2. Executive Dashboard

- **Source File**: [src/pages/Dashboard.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/Dashboard.tsx)
- **Navigation Key**: `'Dashboard'`
- **Target Role**: Executive Owners, Store Managers

### Layout & Visual Sections
1. **Header Banner**: Gold eyebrow (`EXECUTIVE OVERVIEW`), welcome greetings, quick-action jump buttons to `Record Sale`, `Register Saree`, and `Add Expense`.
2. **Top Filter Strip**: Time range toggles (`week`, `month`, `all`), Vendor dropdown filter, Saree Type dropdown filter, and Inventory Status pill selector (`All`, `Available`, `Sold`).
3. **KPI Metric Cards**:
   - **Total Saree Stock**: Total inward count with active vs sold breakdown.
   - **Gross Revenue**: Outward realized sales sum with profit margin indicator.
   - **Total Inward Investment**: Total purchase cost of inventory + allocated expenses.
   - **Net Realized Profit**: Calculated as `Selling Price - Landing Cost`.
   - **Operational Expenses**: Total overhead recorded in operational ledger.
4. **Interactive Recharts Visualizations**:
   - **Sales & Revenue Trend Area Chart**: Daily/weekly revenue progression.
   - **Inventory Distribution Donut Chart**: Top product types breakdown.
   - **Vendor Contribution Bar Chart**: Inward volume by textile supplier.
5. **Inventory Out-of-Stock Table**: Identifies saree designs with zero available inventory units for rapid restock triggers.
6. **Recent Activity Feed**: Real-time audit log of inward additions and retail checkouts.

### User Interactions & Data Flow
- Changing time filters dynamically recalculates metrics using `useMemo`.
- Clicking "Open in Inventory Tab" or "Record Sale" invokes `onNavigate(page)`.

---

## 3. Purchase Details / Inward Inventory

- **Source File**: [src/pages/PurchaseDetails.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/PurchaseDetails.tsx)
- **Navigation Key**: `'Purchase Details'`
- **Target Role**: Inventory Manager, Inward Stock Clerks

### Layout & Sub-sections
1. **Header Banner**: Eyebrow `INVENTORY REGISTER`, title, and primary actions (`+ Add Saree`, `Import Excel`, `Download Template`, `Export`).
2. **Tabbed Quick Filters**: Quick tabs for All Sarees, In Stock, and Sold Out.
3. **Primary Data Table (`DataTable`)**:
   - `Code (TRIS)`: e.g., `TRIS01` to `TRIS151`.
   - `SKU`: Formatted SKU code (e.g., `TRSATIP102`).
   - `Product Type`: Silk, Organza, Banarasi, Tissue, Chiffon, etc.
   - `Pattern / Fabric`: Jamdani, Sequence, Dolla Silk, etc.
   - `Color`: Color name with visual hex swatch pill.
   - `Vendor`: Sourced manufacturer.
   - `Purchase Price`: Net purchase rate from mill.
   - `Landing Cost`: Purchase rate + allocated expense snapshot.
   - `Status`: Green `Available` or Rose `Sold` badge.
   - `Actions`: `View Details`, `Edit Saree`, `Delete Saree`.

### Key Modals & Workflows
- **Add Saree Modal**: Manual entry with live SKU preview generation.
- **Excel Batch Import Modal**:
  - File uploader accepting `.xlsx`, `.xls`.
  - Expense configuration step: Users adjust delivery, tag, and bag expense allocations before committing rows.
  - Duplicate detection: Verifies against existing `TRIS` codes to avoid duplicate inserts.
- **Delete Confirmation**: Warning modal preventing accidental deletion of inventory records.

---

## 4. Selling Details / Outward Checkout

- **Source File**: [src/pages/SellingDetails.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/SellingDetails.tsx)
- **Navigation Key**: `'Selling Details'`
- **Target Role**: Billing Staff, Counter Sales

### Core Business Rules Implemented
1. **Single-Sale Enforcement**: Each physical saree identified by its unique `TRIS` code can only be sold once. Once sold, it is removed from available checkout dropdowns.
2. **Two-Way Dynamic Pricing Formula**:
   $$\text{Landing Cost} = \text{Purchase Price} + \text{Expenses}$$
   $$\text{Calculated Price} = \text{Landing Cost} \times \left(1 + \frac{\text{Margin \%}}{100}\right) + \text{Extra Expenses}$$
   $$\text{Profit} = \text{Actual Selling Price} - \text{Landing Cost}$$
   $$\text{Discount} = \text{Tag Price} - \text{Actual Selling Price}$$

### Modals & Features
- **Record Sale Modal**:
  - Saree code picker with instant auto-fill of purchase price, expenses, and calculated price.
  - Customer name and mobile number fields for retail loyalty tracking.
  - Date selector and payment method (Cash, UPI, Card, Net Banking).
- **View Sale Slip Modal**: Displays receipt-style breakdown for verified audit.

---

## 5. Expenses Management

- **Source File**: [src/pages/Expenses.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/Expenses.tsx)
- **Navigation Key**: `'Expenses'`
- **Target Role**: Accounts Manager, Finance Officer

### Features & Layout
1. **Expense Category Summary Cards**:
   - Total Operational Expenses (`₹`)
   - Vendor Inward Payments
   - Packaging, Tags & Bag Costs
   - Logistics & Freight
2. **Expense Register Table**:
   - Columns: Expense Date, Vendor/Party, Description, Quantity, Rate, Discount, GST %, Subtotal, Total Expense, Payment Mode.
3. **Add Expense Modal**:
   - Automated line-item tax calculation:
     $$\text{Subtotal} = \text{Quantity} \times \text{Rate}$$
     $$\text{Discount Amount} = \text{Subtotal} \times \frac{\text{Discount \%}}{100}$$
     $$\text{Taxable Base} = \text{Subtotal} - \text{Discount Amount}$$
     $$\text{GST Amount} = \text{Taxable Base} \times \frac{\text{GST \%}}{100}$$
     $$\text{Total Expense} = \text{Taxable Base} + \text{GST Amount}$$

---

## 6. Invoice & Optical Character Recognition

- **Source File**: [src/pages/Invoice.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/Invoice.tsx)
- **Navigation Key**: `'Invoice'`
- **Target Role**: Purchase Auditor, Store Manager

### Optical Character Recognition (OCR) Engine
- Built-in integration with `tesseract.js` for scanning supplier purchase invoices from camera uploads or PDF/images.
- **Regex Auto-Extraction Pipeline**:
  - Automatically extracts: Invoice Number, Bill Date, Vendor Name, Total Invoice Value, GST Amount, and HSN codes.
  - Displays side-by-side verification preview allowing manual field overrides before storing to database.

### Bulk Import & Attachment Archival
- Supports Excel template imports for batch supplier bills.
- Stores invoice attachments in IndexedDB / cloud storage with high-resolution view preview.

---

## 7. Master Configuration

- **Source File**: [src/pages/Master.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/Master.tsx)
- **Navigation Key**: `'Master'`
- **Target Role**: System Administrator

### Master Attribute Tabs
1. **Store Defaults & Rates**:
   - Brand Code (default `TR`), Code Prefix (default `TRIS`).
   - Default Profit Margin % (default `95%`).
   - Default Inward Expenses Head (default `₹260`).
   - Default Tag Discount % (default `10%`).
2. **Product Types Tab**: Silk, Organza, Banarasi, Chiffon, Georgette, etc.
3. **Fabrics & Patterns Tab**: Jamdani, Sequence, Zari, Tissue, Cotton, etc.
4. **Colors Tab**:
   - Color name with custom hex picker (`color_hex`).
   - Shows linked product count.
   - **Luxury View Modal (1080px Width)**: High-resolution inspect modal displaying all matching sarees for a selected color swatch, with batch checkbox selection and multi-column sorting.
5. **Vendors Tab**:
   - Manufacturer name, contact number, GSTIN, address, and city.
   - Cross-references products linked to each vendor.

---

## 8. Luxury Price Tag Studio

- **Source File**: [src/pages/PriceTag.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/PriceTag.tsx)
- **Navigation Key**: `'Price Tag'`
- **Target Role**: Merchandiser, Label Printing Staff

### Technical Specifications
- **Tag Canvas Dimensions**: Exact $60\,\text{mm} \times 90\,\text{mm}$ standard luxury jewelry and saree hangtag ratio.
- **Artwork Background**: High-resolution TRIVENA branded label artwork (`src/assets/hero.png` or pre-printed tag paper).
- **Coordinate Calibration System**:
  - Stored in browser `localStorage` (`trivena_tag_code_top`, `trivena_tag_price_top`, `trivena_tag_left`, `trivena_tag_width`).
  - Tested production coordinates:
    - Code Top: `73.6%`
    - Price Top: `80.7%`
    - Left Offset: `23.3%`
    - Text Width: `54.0%`
- **Batch Print Queue**:
  - Allows staging multiple sarees in a print queue.
  - Automatically isolates tag artwork for `@media print` physical thermal or laser sticker printing.

---

## 9. Wholesale Price Catalog

- **Source File**: [src/pages/PriceCatalog.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/PriceCatalog.tsx)
- **Navigation Key**: `'Price Catalog'`
- **Target Role**: Wholesale Sales Reps, Catalog Showroom

### Features
- Formats inventory into a digital showroom catalog.
- Displays calculated retail tag prices alongside minimum wholesale trade prices.
- Live stock status indicators (`In Stock` vs `Sold`).
- Excel export utility generating professional wholesale line sheets.

---

## 10. Business & System Settings

- **Source File**: [src/pages/Settings.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/Settings.tsx)
- **Navigation Key**: `'Settings'`
- **Target Role**: Owner, Super Admin

### Tabbed Settings Modules
1. **Business Profile**: Store Name, Registration Number, Contact Email, Support Phone, Storefront Address.
2. **Branding**: Logo upload, brand colors, tag watermark.
3. **Users & RBAC**: Manage team members, email accounts, and assigned roles (`Owner`, `Admin`, `Manager`, `Staff`, `Viewer`).
4. **Security**: Change administrative login PIN/password, active sessions overview.
5. **Data & Backups**:
   - **Export Full JSON Backup**: Bundles products, sales, expenses, invoices, and master tables into a single encrypted JSON payload.
   - **Restore Backup**: Validates and restores previous snapshots with zero record loss.

---

## 11. Authentication Portal

- **Source Files**:
  - `src/pages/LoginPage.tsx` (Route component placeholder)
  - `src/contexts/AuthContext.tsx` (Auth logic provider)
  - `index.html` (Runtime modal authentication portal)

### Workflow & Security
- Supports passwordless OTP / Magic Link through Supabase Auth.
- In offline or unconfigured environments, seamlessly runs in administrative demo mode (`DEMO_USER`: `admin@trivena.com`, role `admin`).
- Automatically intercepts unauthenticated route actions and displays modal prompt.

---

## 12. Realtime Retail Engine Extensions (`index.html`)

### 12.1 Inventory Tab & Single-Line Filter Toolbar
- **Single-Line Layout**: Search bar, Saree Type dropdown, Fabric dropdown, Color dropdown, Vendor dropdown, Status dropdown, Sort selector, and Reset button are aligned on a single clean horizontal flex row with zero clutter.
- **Shared Worksheet Integration**: One-click instant load for 151 verified product records with pre-calculated landing costs and SKUs.
- **Real-Time Notification Island**: Displays live status toasts and a modern notification drawer bell in the top-right header with unread badge counters.

### 12.2 Exhibition Management Module
- Dedicated module designed for traveling exhibitions and pop-up boutiques.
- Enables setting up multi-day exhibition events, assigning allocated saree stock, recording fast cash sales, and reconciling exhibition-end balances.

---

## 13. Page Verification & Feature Matrix

| Feature / Capability | Dashboard | Purchase | Selling | Expenses | Invoice | Master | Price Tag | Catalog | Settings |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Search Filtering | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | No |
| Column Sorting | Yes | Yes | Yes | Yes | Yes | Yes | No | Yes | No |
| Multi-Row Selection | No | Yes | Yes | Yes | Yes | Yes | No | No | No |
| Bulk Delete Action | No | Yes | Yes | Yes | Yes | Yes | No | No | No |
| Excel Export | No | Yes | Yes | Yes | Yes | No | No | Yes | No |
| Print Formatting | No | No | No | No | Yes | No | Yes | No | No |
| Dynamic Calculations | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | No |
| Local Persistence | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Cloud Sync Ready | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
