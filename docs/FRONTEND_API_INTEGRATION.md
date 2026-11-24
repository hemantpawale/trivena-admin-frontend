# TRIVENA Admin Console — Frontend API Integration

## Table of Contents
- [1. Integration Architecture & Security Boundary](#1-integration-architecture--security-boundary)
- [2. API Client Service (`src/services/dynamoClientService.ts`)](#2-api-client-service)
- [3. Backend REST Endpoint Reference](#3-backend-rest-endpoint-reference)
  - [3.1 System Status (`GET /api/dynamo/status`)](#31-system-status)
  - [3.2 Tenant Initialization (`GET /api/dynamo/init-data`)](#32-tenant-initialization)
  - [3.3 Product Endpoints](#33-product-endpoints)
  - [3.4 Sales & Checkout Endpoints (Atomic Transactions)](#34-sales--checkout-endpoints)
  - [3.5 Expenses Endpoints](#35-expenses-endpoints)
  - [3.6 Invoices Endpoints](#36-invoices-endpoints)
  - [3.7 Master Attributes Endpoints](#37-master-attributes-endpoints)
- [4. Request & Response Payload Standards](#4-request--response-payload-standards)
- [5. Error Handling & Offline Fallback Strategy](#5-error-handling--offline-fallback-strategy)
- [6. Supabase Authentication API Integration](#6-supabase-authentication-api-integration)
- [7. Security & Credential Isolation](#7-security--credential-isolation)

---

## 1. Integration Architecture & Security Boundary

The TRIVENA Admin Console employs a secure backend proxy model for all AWS DynamoDB operations. The browser client **never** holds AWS Access Keys or Secret Keys. Instead, the frontend communicates with a server-side API router mounted at `/api/dynamo/*`.

```mermaid
graph LR
    subgraph BrowserClient [Frontend Browser Bundle]
        ReactUI[React Pages & Components]
        DataContext[DataContext.tsx]
        DynamoClient[dynamoClientService.ts]
        ReactUI --> DataContext --> DynamoClient
    end

    subgraph ServerSide [Backend Server / Vite Middleware]
        BackendRouter[dynamoBackend.ts]
        DynamoService[dynamoService.ts]
        DynamoClient -->|HTTP JSON Requests| BackendRouter
        BackendRouter --> DynamoService
    end

    subgraph AWSCloud [AWS Cloud]
        DynamoService -->|AWS SDK v3 / IAM Role| DynamoDBTable[(AWS DynamoDB: trivena_master)]
    end
```

---

## 2. API Client Service

The client layer is implemented as a singleton in [src/services/dynamoClientService.ts](file:///D:/Trivena/trivena_admin_consol/src/services/dynamoClientService.ts):

### Key Characteristics
- **Unified Request Handler**: Centralizes `fetch` calls, JSON serialization, headers, and error capture.
- **Backend Availability Probing**: Implements `checkStatus()` to determine whether the cloud backend is reachable.
- **Fail-Safe Offline Mode**: If `/api/dynamo/status` fails or returns 503, the client marks `backendAvailable = false` and signals the UI to continue operating locally.

```typescript
class DynamoClientService {
  private backendAvailable: boolean | null = null;

  async checkStatus(): Promise<{ configured: boolean; tableName?: string; endpoint?: string }>;
  isAvailable(): boolean;
  private async request<T = any>(endpoint: string, method: string, body?: any): Promise<{ data?: T; error?: string }>;
  
  // Entity Mutators
  async fetchInitialData(userId: string): Promise<{ data?: InitialTenantData; error?: string }>;
  async addProduct(userId: string, product: Product): Promise<{ success: boolean; error?: string }>;
  async addProductsBatch(userId: string, products: Product[]): Promise<{ count: number; error?: string }>;
  async updateProduct(userId: string, id: string, updates: Partial<Product>): Promise<{ success: boolean; error?: string }>;
  async deleteProduct(userId: string, id: string): Promise<{ success: boolean; error?: string }>;
  async deleteProductsBulk(userId: string, ids: string[]): Promise<{ count: number; error?: string }>;
  async addSellingRecord(userId: string, record: SellingRecord): Promise<{ success: boolean; error?: string }>;
  async deleteSellingRecord(userId: string, id: string): Promise<{ success: boolean; error?: string }>;
  async addExpenseRecord(userId: string, record: ExpenseRecord): Promise<{ success: boolean; error?: string }>;
  async deleteExpenseRecord(userId: string, id: string): Promise<{ success: boolean; error?: string }>;
  async addInvoice(userId: string, invoice: Invoice): Promise<{ success: boolean; error?: string }>;
  async deleteInvoice(userId: string, id: string): Promise<{ success: boolean; error?: string }>;
}

export const dynamoClient = new DynamoClientService();
```

---

## 3. Backend REST Endpoint Reference

All endpoints accept and return `application/json`.

### 3.1 System Status
- **URL**: `GET /api/dynamo/status`
- **Purpose**: Verifies AWS DynamoDB connection health and table readiness.
- **Response (200 OK)**:
  ```json
  {
    "configured": true,
    "region": "ap-south-1",
    "tableName": "trivena_master",
    "endpoint": "AWS Cloud Native",
    "status": "ONLINE"
  }
  ```

---

### 3.2 Tenant Initialization
- **URL**: `GET /api/dynamo/init-data?userId={USER_UUID}`
- **Purpose**: Fetches the complete commercial ledger for a store tenant in a single round-trip.
- **Response (200 OK)**:
  ```json
  {
    "products": [...],
    "sellingRecords": [...],
    "expenseRecords": [...],
    "invoices": [...],
    "masterDefaults": {
      "brandCode": "TR",
      "codePrefix": "TRIS",
      "defaultMargin": 95,
      "defaultExpenses": 260
    },
    "patterns": [...],
    "colors": [...],
    "productTypes": [...],
    "vendors": [...]
  }
  ```

---

### 3.3 Product Endpoints

| Method | Endpoint | Description | Request Body | Response |
|---|---|---|---|---|
| `POST` | `/api/dynamo/product` | Insert single saree | `{ userId, product }` | `{ success: true }` |
| `POST` | `/api/dynamo/products-batch` | Batch insert sarees | `{ userId, products: [...] }` | `{ count: N }` |
| `PUT` | `/api/dynamo/product` | Update saree details | `{ userId, id, updates }` | `{ success: true }` |
| `DELETE` | `/api/dynamo/product` | Delete single saree | `{ userId, id }` | `{ success: true }` |
| `POST` | `/api/dynamo/products-bulk-delete` | Bulk delete sarees | `{ userId, ids: [...] }` | `{ count: N }` |

---

### 3.4 Sales & Checkout Endpoints (Atomic Transactions)

- **URL**: `POST /api/dynamo/sale`
- **Purpose**: Executes an atomic transaction (`TransactWriteCommand`) ensuring:
  1. A new `SALE#<id>` item is written to DynamoDB.
  2. The corresponding `PROD#<id>` record has `is_sold` set to `true`.
  3. Fails if the product has already been sold (Double-Sale Prevention).
- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "record": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "code": "TRIS15",
      "product_type": "Dolla Silk",
      "tag_price": 1799,
      "selling_price": 1599,
      "profit": 650,
      "sale_date": "2026-11-24"
    }
  }
  ```

---

### 3.5 Expenses Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/dynamo/expense` | Create operational expense record |
| `PUT` | `/api/dynamo/expense` | Update expense record |
| `DELETE` | `/api/dynamo/expense` | Remove expense record |
| `POST` | `/api/dynamo/expenses-bulk-delete` | Bulk purge expenses |

---

### 3.6 Invoices Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/dynamo/invoice` | Store verified supplier bill |
| `POST` | `/api/dynamo/invoices-batch` | Batch store Excel invoices |
| `PUT` | `/api/dynamo/invoice` | Update invoice details |
| `DELETE` | `/api/dynamo/invoice` | Delete invoice |

---

### 3.7 Master Attributes Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `PUT` | `/api/dynamo/master-defaults` | Store brand prefix & margins |
| `POST` | `/api/dynamo/master-item` | Add pattern, color, or saree type |
| `DELETE` | `/api/dynamo/master-item` | Remove attribute option |
| `POST` | `/api/dynamo/vendor` | Add textile manufacturer |
| `DELETE` | `/api/dynamo/vendor` | Remove vendor profile |

---

## 4. Request & Response Payload Standards

### Standard Headers
```http
Content-Type: application/json
Accept: application/json
```

### Standard Error Response Format
```json
{
  "error": "Error description or validation message",
  "code": "CONDITIONAL_CHECK_FAILED"
}
```

---

## 5. Error Handling & Offline Fallback Strategy

The integration adopts a resilient offline fallback model:
1. **Network Disconnection / Sandbox Block**: If the browser cannot reach `/api/dynamo/*`, the call catches the exception and returns `{ error: 'Network error connecting to DynamoDB backend' }`.
2. **Local Memory Preservation**: A remote failure never wipes the user's unsaved screen input.
3. **Toast Feedback**: A non-intrusive warning alert notifies the operator: *"AWS DynamoDB is currently unreachable. Changes are saved to local cache."*

---

## 6. Supabase Authentication API Integration

Supabase is used **exclusively** for user session authentication in [src/config/supabase.ts](file:///D:/Trivena/trivena_admin_consol/src/config/supabase.ts) and [src/contexts/AuthContext.tsx](file:///D:/Trivena/trivena_admin_consol/src/contexts/AuthContext.tsx):

- **Session Check**: `supabase.auth.getSession()`
- **Realtime Auth Listener**: `supabase.auth.onAuthStateChange()`
- **Passwordless Sign-In**: `supabase.auth.signInWithOtp({ email })`
- **Sign-Out**: `supabase.auth.signOut()`

**All commercial data queries have been completely decoupled from Supabase PostgreSQL tables and rerouted to AWS DynamoDB.**

---

## 7. Security & Credential Isolation

- **No AWS Keys in Bundle**: Neither `AWS_ACCESS_KEY_ID` nor `AWS_SECRET_ACCESS_KEY` are prefixed with `VITE_`. Vite strictly excludes non-prefixed variables from the client-side JavaScript bundle.
- **Tenant Scoping**: All DynamoDB partition keys enforce `USER#<userId>`. No client can query or overwrite another tenant's commercial data.
