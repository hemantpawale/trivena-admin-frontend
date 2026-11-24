# TRIVENA Admin Console — Routing Documentation

## Table of Contents
- [1. Overview & Routing Architecture](#1-overview--routing-architecture)
- [2. Navigation Page Union Definition](#2-navigation-page-union-definition)
- [3. React Application Router (`src/App.tsx`)](#3-react-application-router)
- [4. Navigation Bar & Sidebar Routing](#4-navigation-bar--sidebar-routing)
- [5. Standalone Retail Engine Navigation (`index.html`)](#5-standalone-retail-engine-navigation)
- [6. Public vs. Protected Routes](#6-public-vs-protected-routes)
- [7. Authentication Interception & Redirects](#7-authentication-interception--redirects)
- [8. Role-Based Access Control (RBAC)](#8-role-based-access-control-rbac)
- [9. Deep Linking & URL State Handling](#9-deep-linking--url-state-handling)
- [10. Error Boundaries & Fallback Routing](#10-error-boundaries--fallback-routing)

---

## 1. Overview & Routing Architecture

The TRIVENA Admin Console employs a high-performance, state-driven client-side routing model rather than relying on heavy third-party routing packages (such as `react-router-dom`). This architectural choice guarantees instant transitions with zero full-page flashes, eliminates browser history pollution during rapid POS checkout workflows, and provides seamless offline execution.

```mermaid
graph TD
    User([User Action / Tab Click]) --> NavEvent[onNavigate: NavigationPage]
    NavEvent --> AppRouter{AppContent Component State}
    
    AppRouter -->|'Dashboard'| Dash[src/pages/Dashboard.tsx]
    AppRouter -->|'Purchase Details'| Purch[src/pages/PurchaseDetails.tsx]
    AppRouter -->|'Selling Details'| Sell[src/pages/SellingDetails.tsx]
    AppRouter -->|'Expenses'| Exp[src/pages/Expenses.tsx]
    AppRouter -->|'Invoice'| Inv[src/pages/Invoice.tsx]
    AppRouter -->|'Master'| Mast[src/pages/Master.tsx]
    AppRouter -->|'Price Tag'| Tag[src/pages/PriceTag.tsx]
    AppRouter -->|'Price Catalog'| Cat[src/pages/PriceCatalog.tsx]
    AppRouter -->|'Settings'| Sett[src/pages/Settings.tsx]
    AppRouter -->|Unknown / Default| Fallback[Dashboard Fallback]
```

---

## 2. Navigation Page Union Definition

The core navigation route paths are strictly typed in [src/types/index.ts](file:///D:/Trivena/trivena_admin_consol/src/types/index.ts#L3-L12):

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

Every route key maps to a dedicated business module. Any invalid string passed to `onNavigate` is rejected at compile time by the TypeScript type checker.

---

## 3. React Application Router

The primary routing switch resides in [src/App.tsx](file:///D:/Trivena/trivena_admin_consol/src/App.tsx#L19-L52):

```tsx
export const AppContent: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<NavigationPage>('Dashboard');

  const renderPage = () => {
    switch (currentPage) {
      case 'Dashboard':
        return <Dashboard onNavigate={setCurrentPage} />;
      case 'Purchase Details':
        return <PurchaseDetails />;
      case 'Selling Details':
        return <SellingDetails />;
      case 'Expenses':
        return <Expenses />;
      case 'Price Tag':
        return <PriceTag />;
      case 'Price Catalog':
        return <PriceCatalog />;
      case 'Invoice':
        return <InvoicePage />;
      case 'Master':
        return <Master />;
      case 'Settings':
        return <Settings />;
      default:
        return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  return (
    <AppLayout currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </AppLayout>
  );
};
```

### Route Table
| Navigation Key | Component Rendered | Default Parameters Passed |
|---|---|---|
| `'Dashboard'` | `<Dashboard />` | `onNavigate={setCurrentPage}` |
| `'Purchase Details'` | `<PurchaseDetails />` | None (reads `useData()`) |
| `'Selling Details'` | `<SellingDetails />` | None (reads `useData()`) |
| `'Expenses'` | `<Expenses />` | None (reads `useData()`) |
| `'Price Tag'` | `<PriceTag />` | None (reads `useData()`) |
| `'Price Catalog'` | `<PriceCatalog />` | None (reads `useData()`) |
| `'Invoice'` | `<InvoicePage />` | None (reads `useData()`) |
| `'Master'` | `<Master />` | None (reads `useData()`) |
| `'Settings'` | `<Settings />` | None (reads `useData()`) |

---

## 4. Navigation Bar & Sidebar Routing

Routing events originate from two distinct triggers in the layout:

### 4.1 Sidebar Rail (`Sidebar.tsx`)
Each navigation item is declared with category metadata:
```typescript
const NAV_ITEMS: NavItem[] = [
  { page: 'Dashboard', label: 'Dashboard', icon: <LayoutDashboard />, category: 'OVERVIEW' },
  { page: 'Purchase Details', label: 'Purchase Details', icon: <PackagePlus />, category: 'INVENTORY' },
  { page: 'Expenses', label: 'Expenses', icon: <Receipt />, category: 'INVENTORY' },
  { page: 'Selling Details', label: 'Selling Details', icon: <ShoppingBag />, category: 'INVENTORY' },
  { page: 'Invoice', label: 'Invoice', icon: <FileSpreadsheet />, category: 'SALES & FINANCE' },
  { page: 'Master', label: 'Master', icon: <SlidersHorizontal />, category: 'SALES & FINANCE' },
  { page: 'Price Tag', label: 'Price Tag', icon: <Tag />, category: 'SALES & FINANCE' },
  { page: 'Price Catalog', label: 'Price Catalog', icon: <BookOpen />, category: 'SALES & FINANCE' },
  { page: 'Settings', label: 'Settings', icon: <SettingsIcon />, category: 'SYSTEM' },
];
```
When clicked:
1. `onNavigate(item.page)` fires, updating `currentPage` in `AppContent`.
2. Mobile navigation drawer automatically closes via `onCloseMobile()`.
3. The selected item applies active styles (`bg-[#6e0316] text-white border-l-4 border-[#c99b45]`).

### 4.2 Topbar Breadcrumbs & Profile Links (`Topbar.tsx`)
- Clicking the active breadcrumb displays the module name.
- Selecting "Business Settings" in the profile dropdown routes immediately to `'Settings'`.

---

## 5. Standalone Retail Engine Navigation (`index.html`)

In `index.html`, routing is governed by an interactive tab dispatcher:
```javascript
function switchTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById('tab-' + tabId);
  if (target) {
    target.classList.remove('hidden');
    window.location.hash = tabId;
  }
}
```

Supported runtime tabs include:
- `#dashboard`
- `#inventory` (Includes single-line filter toolbar and 151-product worksheet)
- `#exhibition` (Pop-up sales counter)
- `#sales`
- `#expenses`
- `#invoices`
- `#master`
- `#pricetags`
- `#catalog`
- `#settings`

---

## 6. Public vs. Protected Routes

| Route Category | Pages | Access Condition |
|---|---|---|
| **Public Routes** | Login Portal, Password Reset Modal | No session required |
| **Protected Routes** | Dashboard, Purchase Details, Selling Details, Expenses, Invoice, Master, Price Tag, Price Catalog, Settings | Valid session (`user !== null`) |

---

## 7. Authentication Interception & Redirects

Authentication state is monitored by `AuthProvider` in [src/contexts/AuthContext.tsx](file:///D:/Trivena/trivena_admin_consol/src/contexts/AuthContext.tsx):

```mermaid
sequenceDiagram
    participant User
    participant Router as App Router
    participant Auth as AuthContext
    participant Backend as Supabase / DynamoDB

    User->>Router: Launch App
    Router->>Auth: Check Active Session
    alt Supabase Configured & Session Exists
        Auth->>Router: user = UserProfile
        Router->>User: Render Dashboard
    else Session Missing
        Auth->>Router: user = null
        Router->>User: Display Login Portal Modal
    else Offline / Local DB Mode
        Auth->>Router: user = DEMO_USER (Admin)
        Router->>User: Render Dashboard with Local DB Badge
    end
```

---

## 8. Role-Based Access Control (RBAC)

User profiles define role access (`'admin' | 'staff' | 'viewer'`).
- **`admin`**: Full access to all 9 modules, Settings, Master rate modifications, and bulk deletion tools.
- **`staff`**: Access to Dashboard, Purchase Details, Selling Details, Expenses, Price Tags, and Catalog. Settings and rate configurations are hidden or disabled.
- **`viewer`**: Read-only access to Catalog and Dashboard metrics.

---

## 9. Deep Linking & URL State Handling

- **Browser Hash Sync**: When running the standalone runtime engine, changing tabs synchronizes with `window.location.hash`.
- **Page Refresh Resiliency**: In the React build, the root state defaults to `'Dashboard'`. Module drill-downs pass navigation callbacks (e.g. Dashboard out-of-stock table passes `onNavigate('Purchase Details')`).

---

## 10. Error Boundaries & Fallback Routing

If an unexpected page identifier is encountered, the switch statement safely falls back:
```tsx
default:
  return <Dashboard onNavigate={setCurrentPage} />;
```
This guarantees the user is never stranded on a blank or broken view.
