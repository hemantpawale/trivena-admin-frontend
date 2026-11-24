# TRIVENA Admin Console — Database Schema Specification

## Table of Contents
- [1. Single-Table Architecture Principles](#1-single-table-architecture-principles)
- [2. Primary Key Strategy (`PK` & `SK`)](#2-primary-key-strategy)
- [3. Global Secondary Index Specifications](#3-global-secondary-index-specifications)
  - [3.1 GSI1 — Saree Code & Unique Lookup Index](#31-gsi1--saree-code--unique-lookup-index)
  - [3.2 GSI2 — Reverse-Chronological Time Index](#32-gsi2--reverse-chronological-time-index)
- [4. Complete Entity Attribute Specifications](#4-complete-entity-attribute-specifications)
  - [4.1 User Profile (`PROFILE`)](#41-user-profile)
  - [4.2 Master Defaults (`DEFAULTS`)](#42-master-defaults)
  - [4.3 Saree Types (`TYPE#<id>`)](#43-saree-types)
  - [4.4 Fabric Patterns (`PATTERN#<id>`)](#44-fabric-patterns)
  - [4.5 Colors (`COLOR#<id>`)](#45-colors)
  - [4.6 Vendors (`VENDOR#<id>`)](#46-vendors)
  - [4.7 Products / Sarees (`PROD#<id>`)](#47-products--sarees)
  - [4.8 Sales Transactions (`SALE#<id>`)](#48-sales-transactions)
  - [4.9 Operational Expenses (`EXP#<id>`)](#49-operational-expenses)
  - [4.10 Supplier Invoices (`INV#<id>`)](#410-supplier-invoices)
- [5. Application Access Patterns Matrix](#5-application-access-patterns-matrix)
- [6. Data Types & Storage Optimization](#6-data-types--storage-optimization)

---

## 1. Single-Table Architecture Principles

TRIVENA utilizes an enterprise **Single-Table Design** on AWS DynamoDB (`trivena_master`). Rather than partitioning data across separate relational tables (e.g., `products`, `sales`, `expenses`), all domain models are collocated in one physical table.

### Key Advantages
- **Single Round-Trip Hydration**: The entire boutique ledger can be loaded via a single `QueryCommand` matching `PK = USER#<uid>`.
- **Atomic Multi-Entity Transactions**: Enables true ACID transactions (such as writing a sale while updating product inventory status) without cross-table locking.
- **Predictable Cost & Scalability**: Sub-10ms response times at any volume under `PAY_PER_REQUEST` billing.

---

## 2. Primary Key Strategy

| Key | DynamoDB Type | Value Format | Purpose |
|---|---|---|---|
| **Partition Key (`PK`)** | String (`S`) | `USER#<user_id>` | Isolates multi-tenant store records completely. |
| **Sort Key (`SK`)** | String (`S`) | `<ENTITY_PREFIX>#<id>` | Distinguishes and identifies individual domain items. |

### Sort Key Entity Prefixes
- `PROFILE` — User account and store profile
- `DEFAULTS` — Global pricing parameters and default margin percentages
- `TYPE#<id>` — Saree product categories
- `PATTERN#<id>` — Fabric weaves and patterns
- `COLOR#<id>` — Color swatches with hex codes
- `VENDOR#<id>` — Textile mill and supplier directory
- `PROD#<id>` — Individual saree inventory units
- `SALE#<id>` — Outward retail sale checkout records
- `EXP#<id>` — Operational cost ledger records
- `INV#<id>` — Supplier purchase invoices

---

## 3. Global Secondary Index Specifications

```mermaid
classDiagram
    class TrivenaMasterTable {
        +String PK
        +String SK
        +String GSI1PK
        +String GSI1SK
        +String GSI2PK
        +String GSI2SK
        +String entity_type
    }
    class GSI1_CodeLookup {
        +String GSI1PK (USER#<uid>)
        +String GSI1SK (CODE#<CODE>)
    }
    class GSI2_TimeIndex {
        +String GSI2PK (USER#<uid>#<ENTITY>)
        +String GSI2SK (ISO-8601 Date)
    }
    TrivenaMasterTable --> GSI1_CodeLookup : Project ALL
    TrivenaMasterTable --> GSI2_TimeIndex : Project ALL
```

### 3.1 GSI1 — Saree Code & Unique Lookup Index
- **Partition Key (`GSI1PK`)**: `USER#<user_id>`
- **Sort Key (`GSI1SK`)**: `CODE#<CODE_UPPER>` (e.g., `CODE#TRIS15`)
- **Projection Type**: `ALL`
- **Primary Use Case**: Point-of-Sale barcode scanning, unique code validation, and fast product lookup without querying the main table partition.

### 3.2 GSI2 — Reverse-Chronological Time Index
- **Partition Key (`GSI2PK`)**: `USER#<user_id>#<ENTITY_TYPE>` (e.g., `USER#demo#PRODUCT`, `USER#demo#SALE`)
- **Sort Key (`GSI2SK`)**: `<created_at_or_event_date>` (e.g., `2026-11-24T12:00:00.000Z`)
- **Projection Type**: `ALL`
- **Primary Use Case**: Reverse-chronological table listings, date-filtered revenue summaries, and dashboard audit feeds.

---

## 4. Complete Entity Attribute Specifications

### 4.1 User Profile
- **`PK`**: `USER#<uid>`
- **`SK`**: `PROFILE`
- **Attributes**:
  - `email` (`S`): Administrator email address
  - `full_name` (`S`): Store owner or manager name
  - `role` (`S`): `'admin' | 'staff' | 'viewer'`
  - `created_at` (`S`): ISO-8601 timestamp

---

### 4.2 Master Defaults
- **`PK`**: `USER#<uid>`
- **`SK`**: `DEFAULTS`
- **Attributes**:
  - `brandCode` (`S`): Default `'TR'`
  - `codePrefix` (`S`): Default `'TRIS'`
  - `defaultMargin` (`N`): Default markup percentage (e.g., `95`)
  - `defaultExpenses` (`N`): Default extra per-unit expense allocation (e.g., `260`)
  - `defaultDiscount` (`N`): Default tag discount percentage (e.g., `10`)
  - `lowStockAlert` (`N`): Low inventory alert threshold

---

### 4.3 Saree Types
- **`PK`**: `USER#<uid>`
- **`SK`**: `TYPE#<id>`
- **`GSI2PK`**: `USER#<uid>#MASTER`
- **`GSI2SK`**: `TYPE#<name>`
- **Attributes**:
  - `id` (`S`): UUID
  - `name` (`S`): e.g., "Banarasi Silk", "Tissue", "Organza"
  - `code` (`S`): Short code, e.g., "BS", "TI", "OG"

---

### 4.4 Fabric Patterns
- **`PK`**: `USER#<uid>`
- **`SK`**: `PATTERN#<id>`
- **`GSI2PK`**: `USER#<uid>#MASTER`
- **`GSI2SK`**: `PATTERN#<name>`
- **Attributes**:
  - `id` (`S`): UUID
  - `name` (`S`): e.g., "Jamdani", "Sequence", "Dolla Silk"
  - `code` (`S`): Short code, e.g., "JAM", "SEQ"

---

### 4.5 Colors
- **`PK`**: `USER#<uid>`
- **`SK`**: `COLOR#<id>`
- **`GSI2PK`**: `USER#<uid>#MASTER`
- **`GSI2SK`**: `COLOR#<name>`
- **Attributes**:
  - `id` (`S`): UUID
  - `name` (`S`): Color name (e.g., "Purple", "Wine", "Bottle Green")
  - `code` (`S`): 2-letter code (e.g., "PU", "WN", "BG")
  - `color_hex` (`S`): CSS 6-digit hex string (e.g., `"#800080"`)

---

### 4.6 Vendors
- **`PK`**: `USER#<uid>`
- **`SK`**: `VENDOR#<id>`
- **`GSI2PK`**: `USER#<uid>#MASTER`
- **`GSI2SK`**: `VENDOR#<name>`
- **Attributes**:
  - `id` (`S`): UUID
  - `name` (`S`): Mill or supplier name (e.g., "Kamal Textile", "Bharat Synthetics")
  - `contact_number` (`S`): Phone number
  - `city` (`S`): Manufacturing hub (e.g., "Surat", "Varanasi", "Pune")
  - `gst_number` (`S`): 15-character GSTIN

---

### 4.7 Products / Sarees
- **`PK`**: `USER#<uid>`
- **`SK`**: `PROD#<id>`
- **`GSI1PK`**: `USER#<uid>`
- **`GSI1SK`**: `CODE#<CODE_UPPER>` (e.g., `CODE#TRIS02`)
- **`GSI2PK`**: `USER#<uid>#PRODUCT`
- **`GSI2SK`**: `<created_at>`
- **Attributes**:
  - `id` (`S`): UUID
  - `code` (`S`): Unique barcode/tag code (`TRIS01` to `TRIS151`)
  - `sku` (`S`): Generated retail SKU (e.g., `TRSATIP102`)
  - `product` (`S`): Constant `"Saree"`
  - `product_type` (`S`): Saree type reference
  - `pattern` (`S`): Weave/pattern reference
  - `color` (`S`): Color reference
  - `vendor` (`S`): Supplier reference
  - `city` (`S`): City of origin
  - `purchase_price` (`N`): Net wholesale price from mill
  - `expense_snapshot` (`N`): Allocated unit overhead at inward time
  - `expense_breakdown` (`L`): List of expense objects (`[{ id, name, value }]`)
  - `is_sold` (`BOOL`): `true` if sold, `false` or absent if in stock
  - `created_at` (`S`): ISO-8601 creation timestamp
  - `updated_at` (`S`): Last modification timestamp

---

### 4.8 Sales Transactions
- **`PK`**: `USER#<uid>`
- **`SK`**: `SALE#<id>`
- **`GSI1PK`**: `USER#<uid>`
- **`GSI1SK`**: `SALE#<CODE_UPPER>`
- **`GSI2PK`**: `USER#<uid>#SALE`
- **`GSI2SK`**: `<sale_date>`
- **Attributes**:
  - `id` (`S`): Sale transaction UUID
  - `product_id` (`S`): Link to `PROD#<id>`
  - `code` (`S`): Saree code sold
  - `product_type` (`S`): Saree category
  - `pattern` (`S`), `color` (`S`), `vendor` (`S`)
  - `purchase_price` (`N`): Inward purchase cost
  - `landing_cost` (`N`): Purchase + allocated expenses
  - `tag_price` (`N`): Displayed retail price
  - `selling_price` (`N`): Actual realized payment
  - `discount_amount` (`N`): Tag Price - Selling Price
  - `discount_percent` (`N`): Discount percentage
  - `profit` (`N`): Realized margin (`Selling Price - Landing Cost`)
  - `sale_date` (`S`): `YYYY-MM-DD`
  - `customer_name` (`S`): Optional customer name
  - `customer_phone` (`S`): Optional contact number
  - `payment_method` (`S`): `'Cash' | 'UPI' | 'Card' | 'Bank Transfer'`
  - `created_at` (`S`): ISO-8601 timestamp

---

### 4.9 Operational Expenses
- **`PK`**: `USER#<uid>`
- **`SK`**: `EXP#<id>`
- **`GSI2PK`**: `USER#<uid>#EXPENSE`
- **`GSI2SK`**: `<expense_date>`
- **Attributes**:
  - `id` (`S`): UUID
  - `expense_date` (`S`): Date of expenditure
  - `vendor` (`S`): Payee
  - `description` (`S`): Line-item description
  - `quantity` (`N`): Units purchased
  - `per_qty_cost` (`N`): Unit rate
  - `discount_percent` (`N`): Applied discount
  - `gst_percent` (`N`): Applicable GST
  - `subtotal` (`N`): Quantity * Rate
  - `total_expense` (`N`): Final payment amount
  - `paid_by` (`S`): Payment mode

---

### 4.10 Supplier Invoices
- **`PK`**: `USER#<uid>`
- **`SK`**: `INV#<id>`
- **`GSI2PK`**: `USER#<uid>#INVOICE`
- **`GSI2SK`**: `<invoice_date>`
- **Attributes**:
  - `id` (`S`): UUID
  - `invoice_number` (`S`): Supplier bill serial number
  - `invoice_date` (`S`): Bill issue date
  - `vendor` (`S`): Supplier mill
  - `buying_quantity` (`N`): Number of sarees on bill
  - `per_qty_cost` (`N`): Unit cost
  - `delivery_charges` (`N`): Shipping / parcel charges
  - `total_amount` (`N`): Grand total payable
  - `payment_status` (`S`): `'Paid' | 'Unpaid' | 'Partial'`

---

## 5. Application Access Patterns Matrix

| # | Access Pattern | Target Key / Index | DynamoDB Operation | Cost / Complexity |
|---|---|---|---|---|
| **1** | Fetch complete boutique data on login | `PK = USER#<uid>` | `QueryCommand` | $O(N)$ within partition (Single round-trip) |
| **2** | Lookup saree by code during sale | `GSI1PK = USER#<uid> AND GSI1SK = CODE#<CODE>` | `QueryCommand` (GSI1) | $O(1)$ (< 5ms) |
| **3** | List sarees sorted by newest inward | `GSI2PK = USER#<uid>#PRODUCT` (ScanIndexForward=false) | `QueryCommand` (GSI2) | $O(\text{page size})$ |
| **4** | List sales records sorted by date | `GSI2PK = USER#<uid>#SALE` (ScanIndexForward=false) | `QueryCommand` (GSI2) | $O(\text{page size})$ |
| **5** | Fetch master rates and store defaults | `PK = USER#<uid> AND SK = DEFAULTS` | `GetCommand` | $O(1)$ |
| **6** | Atomic saree checkout reservation | `TransactItems: [Put(SALE#id), Update(PROD#id)]` | `TransactWriteCommand` | ACID Guaranteed |
| **7** | Batch insert 151 Excel sarees | `PK = USER#<uid>`, `SK = PROD#<id>` | `BatchWriteCommand` (25/batch) | Highly Optimized |

> [!TIP]
> Notice that **zero access patterns require table scans (`ScanCommand`)**. All retail queries run exclusively against indexed partitions.

---

## 6. Data Types & Storage Optimization

- **String Values**: Stripped of trailing whitespace; codes normalized to uppercase.
- **Numbers**: Coerced to native JavaScript numbers before serialization.
- **Booleans**: Stored as native DynamoDB boolean types (`BOOL`).
- **Lists / Maps**: Expense heads stored directly as document lists (`L`), eliminating the need for relational joins.
