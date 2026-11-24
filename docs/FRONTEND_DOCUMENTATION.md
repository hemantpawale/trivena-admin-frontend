# TRIVENA Frontend Technical Architecture & Developer Guide

> **Project**: Trivena Admin Console (Boutique Saree Retail OS)  
> **Framework**: React 19 / TypeScript 5.8 / Vite 8.3 / Tailwind CSS v4  
> **Architecture**: Component-Driven SPA with State Isolation & Dual Engine Fallback  
> **Status**: Production Release  

---

## Table of Contents
1. [Architecture Overview](#1-architecture-overview)
2. [Technology Stack & Versions](#2-technology-stack--versions)
3. [Project Directory Structure](#3-project-directory-structure)
4. [Application Entry Point & Boot Sequence](#4-application-entry-point--boot-sequence)
5. [Component Hierarchy & Design Architecture](#5-component-hierarchy--design-architecture)
6. [Page Architecture & Navigation](#6-page-architecture--navigation)
7. [State Management Architecture](#7-state-management-architecture)
8. [API & Data Flow Pipeline](#8-api--data-flow-pipeline)
9. [Error Handling & Loading States](#9-error-handling--loading-states)
10. [Reusable Utility & Calculation Layer](#10-reusable-utility--calculation-layer)
11. [Execution Flow Diagrams](#11-execution-flow-diagrams)

---

## 1. Architecture Overview

The Trivena Admin Console frontend is a high-density, luxury retail operating system engineered for boutique saree inventory management, landing cost analysis, point-of-sale transaction tracking, and bill scanning.

```mermaid
flowchart TD
    subgraph Browser ["Browser Client"]
        Entry["main.tsx\n(ReactDOM.createRoot)"]
        Providers["Context Provider Tree\n(ToastProvider > AuthProvider > DataProvider)"]
        Layout["AppLayout\n(Sidebar + Topbar + Main Canvas)"]
        Router["Dynamic State Router\n(AppContent / currentPage state)"]
        Pages["Module Pages\n(Dashboard, Purchases, Sales, Inventory, Invoices, Master)"]
    end

    subgraph StateAndServices ["Frontend Services & State"]
        AuthCtx["AuthContext (Supabase Session)"]
        DataCtx["DataContext (Single-Table Tenant State)"]
        ClientService["DynamoClientService (/api/dynamo/*)"]
        CalcEngine["calculations.ts (Retail Formula Engine)"]
        IndexedDBStore["IndexedDB (Product Image Cache)"]
    end

    subgraph BackendAPI ["Backend Proxy Layer"]
        ExpressRouter["src/server/dynamoBackend.ts"]
        DynamoDBSDK["AWS SDK v3 DocumentClient"]
    end

    Entry --> Providers
    Providers --> Layout
    Layout --> Router
    Router --> Pages
    Pages --> DataCtx
    Pages --> CalcEngine
    Pages --> IndexedDBStore
    DataCtx --> ClientService
    ClientService --> ExpressRouter
    ExpressRouter --> DynamoDBSDK
```

### Core Architecture Pillars
- **Strict Separation of Concerns**: UI rendering is decoupled from backend credentials. Frontend components interface solely through React Contexts (`DataContext`, `AuthContext`, `ToastContext`) and service clients.
- **Dual Engine Execution**: Standard modular React components reside in `src/` while a unified, zero-latency desktop engine runs in `index.html`, sharing the same DynamoDB `/api/dynamo/*` proxy and IndexedDB asset stores.
- **Micro-Interactions & Luxury Aesthetic**: Built around a burgundy (`#560110`), warm gold (`#B48342`), and ivory (`#FDFBF7`) palette with modern glassmorphic real-time notifications.

---

## 2. Technology Stack & Versions

Extracted directly from [`package.json`](file:///d:/Trivena/trivena_admin_consol/package.json):

| Category | Library / Dependency | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Core Framework** | `react` | `^19.0.0` | UI Component rendering & reconciliation |
| **DOM Renderer** | `react-dom` | `^19.0.0` | Virtual DOM mount and browser rendering |
| **Language** | `typescript` | `~5.8.2` | Static typing, interface contracts, and safety |
| **Build Tooling** | `vite` | `^8.3.8` | Next-gen lightning-fast dev server & Rollup bundler |
| **CSS Framework** | `tailwindcss` | `^4.0.0` | Modern utility-first CSS styling engine |
| **Styling Tool** | `@tailwindcss/vite`| `^4.0.0` | Direct Vite integration plugin for Tailwind |
| **Charts** | `recharts` | `^2.15.1` | Analytics donut charts & category breakdown |
| **Excel Parser** | `xlsx` | `^0.18.5` | Spreadsheet ingestion & workbook parsing |
| **Icons** | `lucide-react` | `^1.16.0` | Modern vector SVG UI iconography |
| **AWS SDK** | `@aws-sdk/client-dynamodb` | `^3.1176.0` | Official AWS DynamoDB client |
| **AWS Lib** | `@aws-sdk/lib-dynamodb` | `^3.1176.0` | DynamoDB Document Client (marshall/unmarshall) |
| **Auth Client** | `@supabase/supabase-js` | `^2.119.0` | Supabase Authentication & Session management |

---

## 3. Project Directory Structure

```
trivena_admin_console/
│
├── public/                     # Static public assets
├── src/                        # Primary frontend source tree
│   ├── assets/                 # Brand imagery and vector icons
│   │   ├── hero.png            # Luxury boutique dashboard hero
│   │   ├── typescript.svg      # Platform branding
│   │   └── vite.svg            # Build branding
│   ├── components/             # Reusable UI component library
│   │   ├── layout/             # Shell layout containers
│   │   │   ├── AppLayout.tsx   # Master responsive shell
│   │   │   ├── Sidebar.tsx     # Boutique navigation menu
│   │   │   └── Topbar.tsx      # Header, breadcrumb, notifs, profile
│   │   └── ui/                 # Atomic UI components
│   │       ├── ConfirmDialog.tsx # Accessible modal confirmation
│   │       ├── DataTable.tsx   # Generic sortable/filterable table
│   │       ├── KPICard.tsx     # Stat cards with trend indicators
│   │       ├── Modal.tsx       # Reusable overlay dialog
│   │       └── PageHeader.tsx  # Section title with action slots
│   ├── config/                 # Environment & client configurations
│   │   ├── dynamodb.ts         # AWS DynamoDB client configuration
│   │   └── supabase.ts         # Supabase client configuration
│   ├── contexts/               # Global React Context state providers
│   │   ├── AuthContext.tsx     # User sessions & OTP authentication
│   │   ├── DataContext.tsx     # Centralized boutique retail store
│   │   └── ToastContext.tsx    # Toast notification queue
│   ├── lib/                    # Reusable pure business logic
│   │   ├── calculations.ts     # Margin, Landing, Tag, Discount formulas
│   │   ├── excel.ts            # Saree workbook auto-detection & import
│   │   └── formatters.ts       # Currency (₹), SKU, Date formatters
│   ├── pages/                  # Module route pages
│   │   ├── Dashboard.tsx       # Executive analytics & distribution
│   │   ├── Expenses.tsx        # Operational cost register
│   │   ├── Invoice.tsx         # Bill register & OCR scanner
│   │   ├── LoginPage.tsx       # Identity authentication portal
│   │   ├── Master.tsx          # Master attributes (Types, Colors, etc.)
│   │   ├── PriceCatalog.tsx    # Wholesale design catalog
│   │   ├── PriceTag.tsx        # 60x90mm print artwork generator
│   │   ├── PurchaseDetails.tsx # Inward saree register & Excel upload
│   │   ├── SellingDetails.tsx  # Outward sales checkout & margin engine
│   │   └── Settings.tsx        # Profile & default store preferences
│   ├── server/                 # Local backend proxy router
│   │   └── dynamoBackend.ts    # Secure DynamoDB API endpoints
│   ├── services/               # Frontend network service wrappers
│   │   ├── dynamoClientService.ts # API client for /api/dynamo/*
│   │   └── dynamoService.ts    # DynamoDB Single-Table service layer
│   ├── types/                  # TypeScript interface contracts
│   │   └── index.ts            # Global retail data models
│   ├── App.tsx                 # Root component with dynamic router
│   ├── index.css               # Global Tailwind CSS definitions
│   └── main.tsx                # Client application bootstrap
│
├── index.html                  # Live standalone retail application engine
├── vite.config.ts              # Vite server configuration & API proxy
├── tsconfig.json               # TypeScript compiler rules
└── package.json                # Project dependencies and npm scripts
```

---

## 4. Application Entry Point & Boot Sequence

The React application bootstraps in [`src/main.tsx`](file:///d:/Trivena/trivena_admin_consol/src/main.tsx):

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

### Provider Wrapping Hierarchy
In [`src/App.tsx`](file:///d:/Trivena/trivena_admin_consol/src/App.tsx), providers wrap the component tree in order of dependency:

```mermaid
flowchart TD
    A["<ToastProvider>"] --> B["<AuthProvider>"]
    B --> C["<DataProvider>"]
    C --> D["<AppContent>"]
    D --> E{"Authenticated?"}
    E -- No --> F["<LoginPage>"]
    E -- Yes --> G["<AppLayout> -> renderPage()"]
```

1. **`ToastProvider`**: Mounts the floating alert toast viewport.
2. **`AuthProvider`**: Subscribes to Supabase auth events (`getSession`, `onAuthStateChange`). If unauthenticated, displays `<LoginPage />`.
3. **`DataProvider`**: Connects to the AWS DynamoDB client service (`dynamoClientService.ts`), loads tenant products, sales, expenses, and master items.
4. **`AppLayout`**: Renders the authenticated sidebar, topbar, and main view canvas.

---

## 5. Component Hierarchy & Design Architecture

Trivena adheres to an atomic, reusable component hierarchy:

- **Layout Shell**:
  - `AppLayout`: High-level CSS grid establishing fixed navigation and fluid scrollable main content.
  - `Sidebar`: Collapsible luxury burgundy sidebar with boutique icon badges and active page pill highlighting.
  - `Topbar`: Dynamic breadcrumb, search trigger, real-time notification bell with unread badge, and user dropdown menu.
- **UI Atoms & Molecules**:
  - `KPICard`: Statistical card displaying current metric, percent shift, sub-label, and themed Lucide icon.
  - `DataTable`: Generic generic-typed table with sticky headers, checkbox selection, column sorting, search filtering, and pagination.
  - `Modal`: Accessible dialog supporting keyboard `Escape`, focus trapping, backdrop click dismissal, and responsive max-height scrolling.
  - `ConfirmDialog`: Specialized modal for destructive operations (e.g. bulk deleting inventory records).
  - `PageHeader`: Standardized view header containing title, subtitle, and action buttons (`Export CSV`, `+ Add Product`).

---

## 6. Page Architecture & Navigation

The platform uses a state-driven navigation router in [`src/App.tsx`](file:///d:/Trivena/trivena_admin_consol/src/App.tsx) controlled by `NavigationPage`:

```typescript
export type NavigationPage =
  | 'Dashboard'
  | 'Purchase Details'
  | 'Expenses'
  | 'Selling Details'
  | 'Invoice'
  | 'Master'
  | 'Price Tag'
  | 'Price Catalog'
  | 'Settings';
```

When `onNavigate(page)` is triggered from the sidebar, breadcrumbs, or quick action links, `currentPage` updates instantly without reloading the page, preserving form states and memory caches.

---

## 7. State Management Architecture

State is partitioned into three distinct tiers:

1. **Global Authentication State (`AuthContext`)**:
   - `session`: Current Supabase JWT session.
   - `user`: Authenticated user email and ID.
   - `isConfigured`: Indicates whether valid Supabase credentials exist.
2. **Global Retail Domain State (`DataContext`)**:
   - `products`: Active saree inventory catalog.
   - `sellingRecords`: Historical sales and profit records.
   - `expenseRecords`: Operational boutique expenditures.
   - `invoices`: Supplier purchase bills and OCR extractions.
   - `masterDefaults`: Store margin %, extra charges, and defaults.
   - `patterns`, `colors`, `productTypes`, `vendors`: Master catalog attributes.
   - `loading`: Global network synchronization state.
3. **Local Component State**:
   - Filter inputs, modal visibility, multi-select checkboxes, and active sorting columns are kept in local `useState` hooks to minimize re-renders.

---

## 8. API & Data Flow Pipeline

Frontend components communicate with AWS DynamoDB through [`src/services/dynamoClientService.ts`](file:///d:/Trivena/trivena_admin_consol/src/services/dynamoClientService.ts):

```mermaid
sequenceDiagram
    participant UI as Page Component (e.g. PurchaseDetails)
    participant DataCtx as DataContext
    participant Client as DynamoClientService
    participant Backend as Backend Router (/api/dynamo/*)
    participant DDB as AWS DynamoDB

    UI->>DataCtx: addProduct(productData)
    DataCtx->>Client: createProduct(productData)
    Client->>Backend: POST /api/dynamo/products
    Backend->>DDB: PutCommand(PK=USER#<id>, SK=PROD#<id>)
    DDB-->>Backend: 200 OK
    Backend-->>Client: { success: true, data: Product }
    Client-->>DataCtx: Product
    DataCtx->>DataCtx: Update local products array (Optimistic/Sync)
    DataCtx-->>UI: Re-render table & Toast("Product created")
```

If the backend server is unreachable or offline, `dynamoClientService` gracefully degrades to local memory/IndexedDB persistence without crashing the UI.

---

## 9. Error Handling & Loading States

- **Network Resilience**: API requests inside `dynamoClientService` use `fetch` with error wrapping:
  ```typescript
  try {
    const res = await fetch(endpoint, ...);
    if (!res.ok) return { error: `HTTP ${res.status}: ${res.statusText}` };
    return { data: await res.json() };
  } catch (e: any) {
    return { error: e.message || 'Network request failed' };
  }
  ```
- **User Feedback**: Errors trigger immediate feedback via `useToast().showToast(msg, 'error')`.
- **Skeleton / Loading Overlays**: During tenant synchronization, `DataContext` exposes `loading: true`, triggering animated shimmer cards on the Dashboard and disabled table states.

---

## 10. Reusable Utility & Calculation Layer

- **`src/lib/calculations.ts`**: Pure functions calculating:
  - `calcLandingCost(purchase, expenses)`
  - `calcMarginAmount(landing, marginPct)`
  - `calcPrice(marginAmount, extraExpenses)`
  - `calcDiscount(tagPrice, sellingPrice)`
  - `calcProfit(sellingPrice, purchase, expenses)`
  - `calcExpenseTotal(qty, cost, discountPct, gstPct)`
- **`src/lib/formatters.ts`**:
  - `formatCurrency(val)`: Formats numbers into Indian Rupee strings (`₹1,01,630.50`).
  - `formatDate(val)`: Converts ISO strings into readable local dates (`24 Nov 2026`).
- **`src/lib/excel.ts`**: Implements worksheet reading with column-header fuzzy matching (`TRIS`, `SKU`, `Product Type`, `Vendor`, `Purchase Cost`).
