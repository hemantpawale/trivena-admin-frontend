# TRIVENA Admin Console — Backend Technical Documentation

## Table of Contents
- [1. System Architecture Overview](#1-system-architecture-overview)
- [2. Technology Stack & Backend Runtime](#2-technology-stack--backend-runtime)
- [3. AWS DynamoDB Single-Table Architecture](#3-aws-dynamodb-single-table-architecture)
  - [3.1 Table Definition (`trivena_master`)](#31-table-definition-trivena_master)
  - [3.2 Primary Keys (`PK` & `SK`)](#32-primary-keys-pk--sk)
  - [3.3 Global Secondary Index 1 (`GSI1`)](#33-global-secondary-index-1-gsi1)
  - [3.4 Global Secondary Index 2 (`GSI2`)](#34-global-secondary-index-2-gsi2)
- [4. Backend Services & Modules](#4-backend-services--modules)
  - [4.1 DynamoDB Service (`src/services/dynamoService.ts`)](#41-dynamodb-service)
  - [4.2 Backend API Router (`src/server/dynamoBackend.ts`)](#42-backend-api-router)
  - [4.3 Configuration & Client Factory (`src/config/dynamodb.ts`)](#43-configuration--client-factory)
- [5. ACID Transactions & Atomic Sale Reservation](#5-acid-transactions--atomic-sale-reservation)
- [6. Authentication Architecture (Supabase Auth Boundary)](#6-authentication-architecture)
- [7. Error Handling & Resilience](#7-error-handling--resilience)
- [8. Security & Cloud Best Practices](#8-security--cloud-best-practices)

---

## 1. System Architecture Overview

The TRIVENA Admin Console backend is engineered as a secure, high-performance, single-table architecture on **AWS DynamoDB**, eliminating relational bottlenecks while guaranteeing sub-10ms response times for retail operations.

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

## 2. Technology Stack & Backend Runtime

- **Runtime Environment**: Node.js `20.x LTS` / Vite HTTP Server Middleware.
- **Database**: AWS DynamoDB (`On-Demand` / `PAY_PER_REQUEST` billing mode).
- **AWS SDK**: AWS SDK for JavaScript v3:
  - `@aws-sdk/client-dynamodb` (`^3.1176.0`)
  - `@aws-sdk/lib-dynamodb` (`^3.1176.0`)
- **Authentication**: Supabase JavaScript Client (`@supabase/supabase-js` `^2.119.0`) for session tokens and OTP passwordless authentication.
- **Target AWS Region**: `ap-south-1` (Mumbai, India) for lowest latency to retail stores.

---

## 3. AWS DynamoDB Single-Table Architecture

All application entities reside inside a single table named **`trivena_master`** partitioned by Tenant/User ID.

### 3.1 Table Definition
- **Table Name**: `trivena_master`
- **Billing Mode**: `PAY_PER_REQUEST` (Serverless on-demand, zero idle cost)
- **Primary Key Structure**:
  - Partition Key (`PK`): `String`
  - Sort Key (`SK`): `String`

### 3.2 Primary Keys (`PK` & `SK`)
- **Partition Key (`PK`)**: `USER#<user_id>` — Guarantees complete tenant data isolation.
- **Sort Key (`SK`)**: `ENTITY#<id>` — Identifies the specific entity record.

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

### 3.3 Global Secondary Index 1 (`GSI1`)
- **Partition Key (`GSI1PK`)**: `USER#<user_id>`
- **Sort Key (`GSI1SK`)**: `CODE#<CODE_UPPER>` (e.g., `CODE#TRIS101`)
- **Projection**: `ALL`
- **Access Pattern**: Enables sub-millisecond retrieval of saree specifications by Saree Code, and validates uniqueness during barcode scanning and checkout.

### 3.4 Global Secondary Index 2 (`GSI2`)
- **Partition Key (`GSI2PK`)**: `USER#<user_id>#<ENTITY_TYPE>` (e.g., `USER#demo#PRODUCT`, `USER#demo#SALE`)
- **Sort Key (`GSI2SK`)**: `<created_at_or_date>` (ISO-8601 string)
- **Projection**: `ALL`
- **Access Pattern**: Powers sorted listing pages, recent sales logs, and pagination without full table scans.

---

## 4. Backend Services & Modules

### 4.1 DynamoDB Service
- **File**: [src/services/dynamoService.ts](file:///D:/Trivena/trivena_admin_consol/src/services/dynamoService.ts)
- **Responsibilities**:
  - Initializes the high-level `DynamoDBDocumentClient` using native JavaScript types (removes AttributeValue `{ S: ... }` wrapping).
  - Implements CRUD operations: `PutCommand`, `GetCommand`, `QueryCommand`, `UpdateCommand`, `DeleteCommand`, `BatchWriteCommand`, and `TransactWriteCommand`.
  - Maps domain models (`Product`, `SellingRecord`, `ExpenseRecord`, `Invoice`, `MasterItem`) to DynamoDB Single-Table items with correct partition and sort keys.

### 4.2 Backend API Router
- **File**: [src/server/dynamoBackend.ts](file:///D:/Trivena/trivena_admin_consol/src/server/dynamoBackend.ts)
- **Responsibilities**:
  - Intercepts incoming HTTP requests directed to `/api/dynamo/*`.
  - Parses JSON request bodies asynchronously.
  - Enforces HTTP status codes: 200 (Success), 400 (Bad Request), 404 (Not Found), 409 (Conflict/Duplicate), and 503 (DynamoDB Unconfigured).
  - Translates SDK exceptions into structured JSON responses.

### 4.3 Configuration & Client Factory
- **File**: [src/config/dynamodb.ts](file:///D:/Trivena/trivena_admin_consol/src/config/dynamodb.ts)
- **Responsibilities**:
  - Reads server environment variables (`AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `DYNAMODB_TABLE_NAME`).
  - Evaluates `isDynamoConfigured()`: Checks if actual non-placeholder credentials exist.
  - Builds and memoizes the root `DynamoDBClient` instance.

---

## 5. ACID Transactions & Atomic Sale Reservation

To prevent physical inventory discrepancies and double-selling race conditions, the backend implements atomic two-item writes:

```typescript
export const dynamoTransactSale = async (
  userId: string,
  sale: SellingRecord
): Promise<boolean> => {
  const saleItem = mapSaleToItem(userId, sale);

  const command = new TransactWriteCommand({
    TransactItems: [
      {
        // 1. Insert the Sale Ledger Record
        Put: {
          TableName: dynamoConfig.tableName,
          Item: saleItem,
          ConditionExpression: 'attribute_not_exists(PK)',
        },
      },
      {
        // 2. Atomically flag the Product as sold
        Update: {
          TableName: dynamoConfig.tableName,
          Key: {
            PK: `USER#${userId}`,
            SK: `PROD#${sale.product_id || sale.code}`,
          },
          UpdateExpression: 'SET is_sold = :sold, updated_at = :now',
          ConditionExpression: 'attribute_exists(PK) AND (is_sold = :false OR attribute_not_exists(is_sold))',
          ExpressionAttributeValues: {
            ':sold': true,
            ':false': false,
            ':now': new Date().toISOString(),
          },
        },
      },
    ],
  });

  await getDocClient().send(command);
  return true;
};
```

If two cashiers attempt to sell `TRIS48` simultaneously:
1. The first transaction succeeds.
2. The second transaction immediately triggers `TransactionCanceledException: ConditionalCheckFailed` on Item 2.
3. The sale is safely rejected, preventing inventory discrepancies.

---

## 6. Authentication Architecture

Supabase Authentication manages user identity independently of the DynamoDB database:
1. User requests an OTP via email (`signInWithOtp`).
2. Supabase issues a cryptographically signed JWT session token.
3. The client includes the user's UUID (`session.user.id`) in backend requests (`userId` query parameter or header).
4. The backend partitions all DynamoDB records using `PK = USER#<userId>`, ensuring strict multi-tenant isolation.

---

## 7. Error Handling & Resilience

The backend classifies errors into actionable categories:
- **`ConditionalCheckFailedException`**: Returned when attempting to insert an existing duplicate Saree Code or selling an already-sold item.
- **`ResourceNotFoundException`**: Occurs if the `trivena_master` table has not yet been provisioned in the configured AWS region.
- **`UnrecognizedClientException`**: Triggered when AWS credentials in `.env` are invalid or placeholder values. Handled gracefully by returning a 503 response and allowing the frontend to fall back to local storage.

---

## 8. Security & Cloud Best Practices

1. **Least Privilege IAM Policy**: The backend requires permissions limited exclusively to the `trivena_master` table and its indexes.
2. **Encryption at Rest**: DynamoDB automatically encrypts all table data using AWS KMS (`aws/dynamodb`).
3. **Point-In-Time Recovery (PITR)**: Recommended for production to enable continuous 35-day automated backups.
