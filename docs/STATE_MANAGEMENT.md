# TRIVENA Admin Console — State Management Architecture

## Table of Contents
- [1. State Architecture Overview](#1-state-architecture-overview)
- [2. Global Contexts Hierarchy](#2-global-contexts-hierarchy)
- [3. Authentication State (`src/contexts/AuthContext.tsx`)](#3-authentication-state)
- [4. Core Retail Ledger State (`src/contexts/DataContext.tsx`)](#4-core-retail-ledger-state)
  - [4.1 State Tree & Data Models](#41-state-tree--data-models)
  - [4.2 Optimistic Updates & Synchronization Flow](#42-optimistic-updates--synchronization-flow)
  - [4.3 Entity Actions & Mutators](#43-entity-actions--mutators)
  - [4.4 Cross-Entity Referential Integrity](#44-cross-entity-referential-integrity)
- [5. Notification & Toast State (`src/contexts/ToastContext.tsx`)](#5-notification--toast-state)
- [6. Component Local State & Memory Management](#6-component-local-state--memory-management)
- [7. Persistent Storage Engines (LocalStorage & IndexedDB)](#7-persistent-storage-engines)
- [8. State Lifecycle Diagram](#8-state-lifecycle-diagram)

---

## 1. State Architecture Overview

The TRIVENA Admin Console implements a multi-tier state architecture combining **React Context**, **Custom Hooks**, **Optimistic UI Updates**, and **Dual-Layer Persistence** (IndexedDB + LocalStorage + AWS DynamoDB backend).

```mermaid
graph TD
    UI[React View Components] -->|Dispatches Actions| DataContext[DataContext.tsx]
    DataContext -->|Optimistic State Mutation| LocalState[(React Memory State)]
    LocalState --> UI
    
    DataContext -->|Background Network Sync| DynamoClient[dynamoClientService.ts]
    DynamoClient -->|HTTP /api/dynamo/*| Backend[dynamoBackend.ts / DynamoDB]
    
    DataContext -->|Persistence & Offline Fallback| Storage[(LocalStorage + IndexedDB)]
    
    AuthContext[AuthContext.tsx] -->|User Session| DataContext
    DataContext -->|Toast Triggers| ToastContext[ToastContext.tsx]
    ToastContext -->|Banner Alerts| UI
```

---

## 2. Global Contexts Hierarchy

As initialized in [src/App.tsx](file:///D:/Trivena/trivena_admin_consol/src/App.tsx#L54-L64):

```tsx
export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <DataProvider>
          <AppContent />
        </DataProvider>
      </AuthProvider>
    </ToastProvider>
  );
};
```

1. **`ToastProvider` (Outermost)**: Ensures notification messages and error alerts can be triggered anywhere in the component tree, including during authentication boot.
2. **`AuthProvider` (Middle)**: Manages user credentials, active session tokens, and access roles.
3. **`DataProvider` (Innermost)**: Manages all business records, single-table items, and data mutations. Depends on `AuthProvider` for tenant `userId` scoping.

---

## 3. Authentication State

- **Source File**: [src/contexts/AuthContext.tsx](file:///D:/Trivena/trivena_admin_consol/src/contexts/AuthContext.tsx)
- **Primary Hook**: `useAuth()`

### State Values
```typescript
interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}
```

### Operational Modes
1. **Configured Cloud Mode (`isConfigured === true`)**:
   - Connects to Supabase Auth.
   - Verifies session tokens using `supabase.auth.getSession()`.
   - Listens to active session updates via `supabase.auth.onAuthStateChange()`.
2. **Local / Demo Mode (`isConfigured === false`)**:
   - Uses a default administrative session:
     ```typescript
     const DEMO_USER: UserProfile = {
       id: '00000000-0000-0000-0000-000000000001',
       email: 'admin@trivena.com',
       full_name: 'TRIVENA Administrator',
       role: 'admin',
       created_at: new Date().toISOString(),
     };
     ```
   - Allows full offline functionality without locking the user out.

---

## 4. Core Retail Ledger State

- **Source File**: [src/contexts/DataContext.tsx](file:///D:/Trivena/trivena_admin_consol/src/contexts/DataContext.tsx)
- **Primary Hook**: `useData()`

### 4.1 State Tree & Data Models
The global data context holds all commercial state:
| State Slice | TypeScript Interface | Description |
|---|---|---|
| `products` | `Product[]` | Complete inward saree registry |
| `sellingRecords` | `SellingRecord[]` | Completed sales transactions |
| `expenseRecords` | `ExpenseRecord[]` | Operational expense ledger |
| `invoices` | `Invoice[]` | B2B supplier purchase bills |
| `masterDefaults` | `MasterDefaults` | Store-wide pricing & margin constants |
| `patterns` | `MasterItem[]` | Fabric & pattern attributes |
| `colors` | `MasterItem[]` | Color swatches with hex codes |
| `productTypes` | `MasterItem[]` | Saree categories (Silk, Organza, etc.) |
| `vendors` | `MasterVendor[]` | Supplier profiles with GSTIN & address |
| `defaultExpenseHeads` | `ExpenseItem[]` | Pre-import allocated expenses |
| `priceTagBatch` | `PriceTagBatchItem[]` | Active print queue for physical labels |
| `loading` | `boolean` | Initial data loading indicator |

### 4.2 Optimistic Updates & Synchronization Flow
To deliver an instantaneous luxury retail experience, all user actions update local state immediately, followed by background synchronization:

```mermaid
sequenceDiagram
    participant User
    participant Context as DataContext
    participant Client as dynamoClientService
    participant Backend as AWS DynamoDB

    User->>Context: addProduct(newProduct)
    Context->>Context: Optimistically append newProduct to `products`
    Context->>User: UI updates immediately (0ms delay)
    Context->>Client: addProduct(userId, newProduct)
    Client->>Backend: POST /api/dynamo/product
    alt Remote Write Successful
        Backend-->>Client: 200 OK
        Client-->>Context: success: true
    else Remote Write Fails
        Backend-->>Client: Error / Offline
        Client-->>Context: success: false
        Note over Context: Leaves local state intact with offline flag<br/>Shows Toast notification
    end
```

### 4.3 Entity Actions & Mutators

#### Product Actions
- `addProduct(product)`: Inserts a single product, generating unique UUID and timestamp.
- `addProductsBatch(products)`: Inserts an array of parsed Excel products.
- `updateProduct(id, updates)`: Modifies attributes and recalculates landing cost.
- `deleteProduct(id)`: Removes a product from state.
- `deleteProductsBulk(ids)`: Deletes multiple selected products in a single operation.

#### Selling Actions
- `addSellingRecord(record)`:
  - Enforces single-sale validation: Prevents selling an already-sold saree code.
  - Automatically marks the corresponding product as `is_sold: true`.
- `deleteSellingRecord(id)`: Reverses a sale, returning the saree code to available stock.

#### Master Actions
- `updateMasterDefaults(defaults)`: Updates store margins, default extra expenses, and discount thresholds.
- `addMasterItem(category, name, code, color_hex)`: Adds a new attribute option.
- `deleteMasterItem(category, id, forceClearUsage)`: Verifies if any existing products use this attribute before deletion.

### 4.4 Cross-Entity Referential Integrity
The context provides `checkMasterUsage(category, value)`:
- Returns `{ inProducts: number, inSales: number }`.
- When an administrator attempts to delete a vendor or color, the system inspects active inventory and warns if records would be orphaned.

---

## 5. Notification & Toast State

- **Source File**: [src/contexts/ToastContext.tsx](file:///D:/Trivena/trivena_admin_consol/src/contexts/ToastContext.tsx)
- **Primary Hook**: `useToast()`

### API
```typescript
interface ToastContextValue {
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  removeToast: (id: string) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
}
```

### Implementation Highlights
- Generates toasts with unique IDs.
- Automatically dismisses toasts after 4,000 milliseconds.
- Stacks notifications gracefully in the bottom-right viewport corner.

---

## 6. Component Local State & Memory Management

Components encapsulate transient state that does not need global persistence:
1. **`DataTable`**:
   - `searchTerm: string`: Current text filter.
   - `selectedIds: Set<string>`: Set of selected row identifiers for $O(1)$ lookup performance.
   - `sortKey: string | null`, `sortOrder: 'asc' | 'desc'`.
   - `currentPage: number`, `pageSize: number`.
2. **`PriceTag`**:
   - `calibration: { codeTop, priceTop, leftOffset, textWidth }`: Print alignment coordinates.
   - `batchRows: BatchRow[]`: Staged print queue.

---

## 7. Persistent Storage Engines

TRIVENA utilizes a dual-engine local storage architecture:
1. **`localStorage`**: Stores lightweight configuration tokens:
   - `trivena_master_defaults`
   - `trivena_price_tag_batch`
   - `trivena_tag_calibration_*`
2. **`IndexedDB`**: Used by the standalone engine (`trivena_db`) to store:
   - High-resolution saree product photography.
   - Supplier invoice scan blobs and PDF attachments.
   - Large catalog caches exceeding browser `localStorage` 5MB quota.

---

## 8. State Lifecycle Diagram

```mermaid
stateDiagram-v2
    [*] --> Idle: Application Boot
    Idle --> LoadingData: Mount DataProvider
    LoadingData --> DynamoSync: Query /api/dynamo/init-data
    
    state DynamoSync {
        [*] --> CheckStatus
        CheckStatus --> FetchTenantRecords: Dynamo Online
        CheckStatus --> ReadLocalCache: Dynamo Offline
    }
    
    DynamoSync --> Ready: Populate React Context
    
    state Ready {
        [*] --> NormalOperation
        NormalOperation --> OptimisticAction: User Form Submit
        OptimisticAction --> BackgroundCommit: Trigger Remote Write
        BackgroundCommit --> NormalOperation: Success
    }
```
