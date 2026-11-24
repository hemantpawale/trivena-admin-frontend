# TRIVENA Boutique Business Management Console — Backend Architecture & Database Specification

> **Version**: 2.0.0 (Production Release)  
> **Target Database**: AWS DynamoDB (Single-Table Design)  
> **Authentication**: Supabase Auth (Session & OTP)  
> **SDK**: AWS SDK for JavaScript v3 (`@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`)  
> **Runtime**: Node.js 20+ / Vite Backend Proxy / Express Middleware  

---

## 1. System Architecture Overview

The Trivena Admin Console backend is engineered as a secure, high-performance, single-table architecture on **AWS DynamoDB**, eliminating relational bottlenecks while guaranteeing sub-10ms response times for retail operations.

```mermaid
flowchart TD
    subgraph Client ["Frontend Client (React 19 / TypeScript / HTML5)"]
        UI["Web Application UI\n(Dashboard, Inventory, Sales, Master)"]
        DClient["DynamoClientService\n(src/services/dynamoClientService.ts)"]
        AuthCtx["AuthContext\n(src/contexts/AuthContext.tsx)"]
    end

    subgraph BackendAPI ["Secure Backend Layer (Node.js / Vite Middleware)"]
        Router["DynamoDB Router (/api/dynamo/*)\n(src/server/dynamoBackend.ts)"]
        Service["DynamoService (CRUD & Transactions)\n(src/services/dynamoService.ts)"]
        Config["Centralized DynamoConfig\n(src/config/dynamodb.ts)"]
    end

    subgraph Cloud ["Cloud Infrastructure"]
        DDB[("AWS DynamoDB\n(Single-Table: trivena_master)\nRegion: ap-south-1")]
        SupaAuth[("Supabase Auth\n(Session & Identity)")]
    end

    UI --> DClient
    UI --> AuthCtx
    AuthCtx --> SupaAuth
    DClient -->|HTTPS REST| Router
    Router --> Service
    Service --> Config
    Config -->|AWS SDK v3 / IAM Role| DDB
```

### Key Architectural Tenets
1. **Zero Credential Exposure**: AWS Access Keys and Secrets are strictly confined to backend execution (`src/server/dynamoBackend.ts`, server environments, or AWS IAM Instance Profiles). They are never bundled into the client browser.
2. **ACID Transactional Integrity**: Saree sales execute atomic locking via DynamoDB's `TransactWriteCommand`, preventing race conditions and ensuring no saree code can ever be double-sold.
3. **Decoupled Identity & Data**: Supabase Authentication handles identity tokens and OTP flows, while all operational retail data lives natively in AWS DynamoDB.

---

## 2. AWS DynamoDB Single-Table Schema Design

All application entities reside inside a single table named **`trivena_master`** partitioned by Tenant/User ID.

### Table Core Keys
- **Partition Key (`PK`)**: `USER#<user_id>` (String) — Guarantees complete tenant data isolation.
- **Sort Key (`SK`)**: `ENTITY#<id>` (String) — Identifies the specific entity record.

### Global Secondary Indexes (GSIs)
To avoid costly table scans and enable fast queries:

```mermaid
erDiagram
    TENANT ||--o{ PRODUCT : contains
    TENANT ||--o{ SALE : records
    TENANT ||--o{ EXPENSE : logs
    TENANT ||--o{ INVOICE : stores
    TENANT ||--o{ MASTER_CATALOG : manages

    PRODUCT {
        string PK "USER#<uid>"
        string SK "PROD#<id>"
        string GSI1PK "USER#<uid>"
        string GSI1SK "CODE#<CODE_UPPER>"
        string GSI2PK "USER#<uid>#PRODUCT"
        string GSI2SK "<created_at>"
        string code "Unique Saree Code"
        string sku "Generated SKU"
        number purchase "Purchase Price"
        number landing "Landing Cost"
        number tag "Tag Price"
        number stock "Available Quantity"
        string status "In Stock | Low Stock | Out of Stock | Sold"
    }

    SALE {
        string PK "USER#<uid>"
        string SK "SALE#<id>"
        string GSI2PK "USER#<uid>#SALE"
        string GSI2SK "<sale_date>"
        string code "Saree Code (Sold)"
        number actualSellingPrice "Final Sale Price"
        number profit "Net Margin"
        string customerName "Buyer Name"
    }
```

#### 1. `GSI1` — Saree Code & Unique Lookup Index
- **Partition Key (`GSI1PK`)**: `USER#<user_id>`
- **Sort Key (`GSI1SK`)**: `CODE#<CODE_UPPER>` (e.g., `CODE#TRIS101`)
- **Projection**: `ALL`
- **Access Pattern**: Enables sub-millisecond retrieval of saree specifications by Saree Code, and validates uniqueness during barcode scanning and checkout.

#### 2. `GSI2` — Reverse-Chronological Time Index
- **Partition Key (`GSI2PK`)**: `USER#<user_id>#<ENTITY_TYPE>` (e.g., `USER#demo#PRODUCT`, `USER#demo#SALE`)
- **Sort Key (`GSI2SK`)**: `<created_at_or_date>` (ISO-8601 string, e.g., `2026-11-24T10:00:00.000Z`)
- **Projection**: `ALL`
- **Access Pattern**: Powers sorted listing pages, recent sales logs, and pagination without full table scans.

---

### Entity Key & Attribute Mappings

| Entity | PK Format | SK Format | GSI1PK / GSI1SK | GSI2PK / GSI2SK | Key Attributes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **User Profile** | `USER#<uid>` | `PROFILE` | — | — | `email`, `storeName`, `phone`, `role`, `updatedAt` |
| **Master Defaults** | `USER#<uid>` | `DEFAULTS` | — | — | `defaultMargin`, `defaultExtra`, `expenseSnapshot` |
| **Saree Type** | `USER#<uid>` | `TYPE#<id>` | — | `USER#<uid>#MASTER` / `TYPE#<name>` | `id`, `name`, `code` |
| **Fabric / Pattern**| `USER#<uid>` | `PATTERN#<id>` | — | `USER#<uid>#MASTER` / `PATTERN#<name>` | `id`, `name`, `code` |
| **Color** | `USER#<uid>` | `COLOR#<id>` | — | `USER#<uid>#MASTER` / `COLOR#<name>` | `id`, `name`, `code`, `hex` |
| **Vendor** | `USER#<uid>` | `VENDOR#<id>` | — | `USER#<uid>#MASTER` / `VENDOR#<name>` | `id`, `name`, `code`, `city`, `phone` |
| **Product (Saree)** | `USER#<uid>` | `PROD#<id>` | `USER#<uid>` / `CODE#<CODE>` | `USER#<uid>#PRODUCT` / `<createdAt>` | `code`, `sku`, `type`, `pattern`, `color`, `vendor`, `purchase`, `expenses`, `landing`, `margin`, `tag`, `stock`, `status` |
| **Sale Record** | `USER#<uid>` | `SALE#<id>` | `USER#<uid>` / `SALE#<CODE>` | `USER#<uid>#SALE` / `<saleDate>` | `productId`, `code`, `customerName`, `sellingPrice`, `discountAmount`, `profit`, `soldAt` |
| **Expense Record** | `USER#<uid>` | `EXP#<id>` | — | `USER#<uid>#EXPENSE` / `<expenseDate>` | `vendor`, `desc`, `qty`, `cost`, `subtotal`, `discount`, `gst`, `total`, `date` |
| **Invoice** | `USER#<uid>` | `INV#<id>` | — | `USER#<uid>#INVOICE` / `<date>` | `invoiceNo`, `vendor`, `totalBuyingCost`, `date`, `itemCount`, `parsedRows` |

---

## 3. Backend API Specification

All backend endpoints are mounted at `/api/dynamo/*` and executed through [`src/server/dynamoBackend.ts`](file:///d:/Trivena/trivena_admin_consol/src/server/dynamoBackend.ts).

### 3.1 System Health & Tenant Synchronization

#### `GET /api/dynamo/status`
Verifies backend connectivity and DynamoDB configuration.
- **Response `200 OK`**:
  ```json
  {
    "status": "online",
    "configured": true,
    "region": "ap-south-1",
    "tableName": "trivena_master"
  }
  ```

#### `GET /api/dynamo/tenant`
Fetches all tenant master items, defaults, products, sales, and expenses in parallel upon user login.
- **Headers**: `x-user-id: <user_id>`
- **Response `200 OK`**:
  ```json
  {
    "products": [...],
    "sellingRecords": [...],
    "expenseRecords": [...],
    "invoices": [...],
    "masterDefaults": { "defaultMargin": 95, "defaultExtra": 160 },
    "patterns": [...],
    "colors": [...],
    "productTypes": [...],
    "vendors": [...]
  }
  ```

---

### 3.2 Product & Saree Inventory Management

#### `POST /api/dynamo/products`
Creates a single saree inventory item.
- **Request Body**:
  ```json
  {
    "code": "TRIS152",
    "sku": "TRSATIS152",
    "type": "Maheshwari",
    "pattern": "Cotton Silk",
    "color": "Wine",
    "vendor": "Bengal Handloom",
    "purchase": 550,
    "expenses": 60,
    "margin": 95,
    "extra": 160,
    "tag": 1399,
    "stock": 1
  }
  ```

#### `POST /api/dynamo/products/batch`
Batch imports up to 25 products per call chunk using `BatchWriteCommand`.
- **Request Body**: `{ "products": [ { ... }, { ... } ] }`

#### `PUT /api/dynamo/products/:id`
Updates existing saree specifications, stock status, or tag pricing.
- **Request Body**: Modified product attributes.

#### `DELETE /api/dynamo/products/:id`
Permanently deletes a saree from the catalog.

#### `POST /api/dynamo/products/batch-delete`
Batch deletes multiple sarees by ID array.
- **Request Body**: `{ "ids": ["id_1", "id_2"] }`

---

### 3.3 ACID Transactional Saree Checkout

#### `POST /api/dynamo/sales/transact`
Executes an atomic checkout. Locks the inventory product, sets `stock = 0`, updates status to `'Sold'`, and creates the immutable `SellingRecord` in a single transaction.

```mermaid
sequenceDiagram
    autonumber
    actor Cashier as Boutique Cashier
    participant Client as Frontend (Selling Details)
    participant Backend as Backend Router (/api/dynamo/sales/transact)
    participant DDB as AWS DynamoDB (TransactWriteItems)

    Cashier->>Client: Submit Saree Sale (Code: TRIS101)
    Client->>Backend: POST /api/dynamo/sales/transact
    Note over Backend,DDB: ACID Transaction Begins
    Backend->>DDB: 1. ConditionCheck: Product stock > 0 and status != 'Sold'
    Backend->>DDB: 2. Update: PROD#<id> set stock = 0, status = 'Sold'
    Backend->>DDB: 3. Put: SALE#<sale_id> with sale price & profit
    DDB-->>Backend: Transaction Committed (HTTP 200)
    Note over Backend,DDB: ACID Transaction Complete
    Backend-->>Client: Success { saleId, profit, timestamp }
    Client-->>Cashier: Display Invoice & Print Receipt
```

- **Request Body**:
  ```json
  {
    "productId": "prod_12345",
    "productCode": "TRIS101",
    "sellingPrice": 1499,
    "discountAmount": 100,
    "profit": 689,
    "customerName": "Ananya Sharma",
    "customerPhone": "+91 9876543210"
  }
  ```
- **Error `409 Conflict`**: Returned if the saree was already sold concurrently (`TransactionCanceledException: ConditionalCheckFailed`).

---

## 4. Retail Calculation Engine Specifications

The backend and verification test suite ([`tests/run-tests.mjs`](file:///d:/Trivena/trivena_admin_consol/tests/run-tests.mjs)) enforce standard retail financial formulas:

| Metric | Mathematical Formula | Description |
| :--- | :--- | :--- |
| **Landing Cost** | $$\text{Landing} = \text{Purchase} + \text{Expenses}$$ | Total base cost of acquiring the saree into the boutique |
| **Margin Amount** | $$\text{Margin Amount} = \text{Landing} \times \left(1 + \frac{\text{Margin } \%}{100}\right)$$ | Gross targeted wholesale price before packaging extras |
| **Calculated Price** | $$\text{Calc Price} = \text{Margin Amount} + \text{Extra Expenses}$$ | Standard system tag recommendation |
| **Tag Price** | $$\text{Tag Price} = \text{Manual Tag} \text{ if set else } \text{Calc Price}$$ | Explicit retail tag price printed on garment artwork |
| **Discount Amount** | $$\text{Discount Amt} = \max(0, \text{Tag Price} - \text{Selling Price})$$ | Absolute deduction given to customer at checkout |
| **Discount %** | $$\text{Discount } \% = \frac{\text{Discount Amt}}{\text{Tag Price}} \times 100$$ | Percentage discount printed on receipt |
| **Net Profit** | $$\text{Profit} = \text{Selling Price} - \text{Purchase} - \text{Expenses}$$ | Net boutique profit earned per saree unit |
| **Expense Subtotal**| $$\text{Subtotal} = \text{Quantity} \times \text{Cost per Unit}$$ | Operational expense gross baseline |
| **Expense Total** | $$\text{Total} = (\text{Subtotal} - \text{Discount}) \times \left(1 + \frac{\text{GST } \%}{100}\right)$$ | Net expense paid to supplier with tax |

---

## 5. Security & IAM Least-Privilege Policies

### Recommended IAM Policy for AWS DynamoDB
Attach this policy to the IAM User or IAM Role executing the backend:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "TrivenaDynamoDBTableAccess",
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:BatchGetItem",
        "dynamodb:BatchWriteItem",
        "dynamodb:Query",
        "dynamodb:Scan",
        "dynamodb:ConditionCheckItem"
      ],
      "Resource": [
        "arn:aws:dynamodb:ap-south-1:*:table/trivena_master",
        "arn:aws:dynamodb:ap-south-1:*:table/trivena_master/index/*"
      ]
    },
    {
      "Sid": "TrivenaDynamoDBManagement",
      "Effect": "Allow",
      "Action": [
        "dynamodb:CreateTable",
        "dynamodb:DescribeTable"
      ],
      "Resource": "arn:aws:dynamodb:ap-south-1:*:table/trivena_master"
    }
  ]
}
```

---

## 6. Migration & Operational Tooling

The [`scripts/`](file:///d:/Trivena/trivena_admin_consol/scripts) directory contains automated, restartable operational CLI utilities:

### 1. Table Provisioning: `scripts/setup-dynamodb-table.mjs`
Provisions the `trivena_master` table on AWS with On-Demand billing (`PAY_PER_REQUEST`), creating primary keys and both GSIs.
```bash
node scripts/setup-dynamodb-table.mjs
```

### 2. Supabase-to-DynamoDB Data Migration: `scripts/migrate-supabase-to-dynamodb.mjs`
Extracts all records from Supabase PostgreSQL (or local fallback backup), normalizes identifiers, transforms items into Single-Table entities, and writes them idempotently using chunked batch requests with exponential backoff.
```bash
node scripts/migrate-supabase-to-dynamodb.mjs
```

### 3. Migration Verification Engine: `scripts/verify-migration.mjs`
Validates record parity between Supabase and DynamoDB, confirming primary keys, pricing calculations, timestamp accuracy, and null safety.
```bash
node scripts/verify-migration.mjs
```

### 4. Business Logic Test Suite: `tests/run-tests.mjs`
Runs all 14 business verification tests across calculations, unique constraints, and transaction rules.
```bash
node tests/run-tests.mjs
```

---

## 7. Production Deployment Checklist

1. **Environment Configuration**:
   Create `.env` in the deployment environment with real credentials:
   ```env
   NODE_ENV=production
   AWS_REGION=ap-south-1
   AWS_ACCESS_KEY_ID=AKIAXXXXXXXXXXXXXXXX
   AWS_SECRET_ACCESS_KEY=XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
   DYNAMODB_TABLE_NAME=trivena_master

   # Supabase Authentication
   VITE_SUPABASE_URL=https://<your-project>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your-anon-key>
   ```

2. **Provision Cloud Resources**:
   ```bash
   node scripts/setup-dynamodb-table.mjs
   ```

3. **Migrate Existing Records**:
   ```bash
   node scripts/migrate-supabase-to-dynamodb.mjs
   ```

4. **Run Verification**:
   ```bash
   node scripts/verify-migration.mjs
   ```

5. **Build & Start Service**:
   ```bash
   npm run build
   node server/index.mjs
   ```
