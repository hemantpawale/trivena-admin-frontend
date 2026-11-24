# TRIVENA Admin Console — Component Documentation

## Table of Contents
- [1. Overview & Architectural Principles](#1-overview--architectural-principles)
- [2. Component Hierarchy](#2-component-hierarchy)
- [3. Layout Components](#3-layout-components)
  - [3.1 AppLayout (`src/components/layout/AppLayout.tsx`)](#31-applayout)
  - [3.2 Sidebar (`src/components/layout/Sidebar.tsx`)](#32-sidebar)
  - [3.3 Topbar (`src/components/layout/Topbar.tsx`)](#33-topbar)
- [4. Reusable UI Components](#4-reusable-ui-components)
  - [4.1 DataTable (`src/components/ui/DataTable.tsx`)](#41-datatable)
  - [4.2 KPICard (`src/components/ui/KPICard.tsx`)](#42-kpicard)
  - [4.3 Modal (`src/components/ui/Modal.tsx`)](#43-modal)
  - [4.4 ConfirmDialog (`src/components/ui/ConfirmDialog.tsx`)](#44-confirmdialog)
  - [4.5 PageHeader (`src/components/ui/PageHeader.tsx`)](#45-pageheader)
- [5. Component Styling & Design System Alignment](#5-component-styling--design-system-alignment)
- [6. Testing & Quality Standards](#6-testing--quality-standards)

---

## 1. Overview & Architectural Principles

The TRIVENA Admin Console frontend architecture follows atomic component separation principles designed for luxury retail inventory, billing, wholesale pricing, and multi-channel ledger tracking.

All components adhere to these core rules:
1. **Strong TypeScript Typing**: Every component exports its interface and avoids `any` types wherever possible.
2. **Controlled State & Event Propagation**: Complex UI patterns (such as pagination, sorting, search filtering, and modal lifecycles) are encapsulated internally with clean callback triggers.
3. **Accessibility (WCAG 2.1 AA Compliant)**: Proper `role`, `aria-*` tags, keyboard escape handlers, and minimum 44px tap targets for mobile usability.
4. **Tailwind CSS Styling**: Zero inline arbitrary style leakage; standard burgundy (`#560110`), antique cream (`#f5f1ea`), and royal gold (`#c99b45`) tokens are strictly applied.
5. **Print Optimization**: All navigation and layout frames implement `no-print` classes to ensure price tags, barcodes, invoices, and ledgers format cleanly on physical printers.

---

## 2. Component Hierarchy

```mermaid
graph TD
    App[App.tsx / ToastProvider / AuthProvider / DataProvider]
    App --> AppLayout[AppLayout.tsx]
    
    subgraph Layout [Layout Shell]
        AppLayout --> Sidebar[Sidebar.tsx]
        AppLayout --> Topbar[Topbar.tsx]
        AppLayout --> MainContent[main#main-content]
    end
    
    subgraph PageLevel [Active Module Pages]
        MainContent --> PageHeader[PageHeader.tsx]
        MainContent --> KPICardGrid[KPICard.tsx * N]
        MainContent --> DataTableInstance[DataTable.tsx]
        MainContent --> Modals[Modal.tsx & ConfirmDialog.tsx]
    end
```

---

## 3. Layout Components

### 3.1 AppLayout
- **File Path**: [src/components/layout/AppLayout.tsx](file:///D:/Trivena/trivena_admin_consol/src/components/layout/AppLayout.tsx)
- **Purpose**: Master responsive shell providing persistent top bar, collapsible sidebar navigation, mobile drawer backdrop, and scrollable container.

#### Props & Types
```typescript
interface AppLayoutProps {
  currentPage: NavigationPage;
  onNavigate: (page: NavigationPage) => void;
  children: React.ReactNode;
}
```

#### Internal State
- `collapsed: boolean` — Toggles the desktop sidebar width between `lg:w-64` (expanded) and `lg:w-20` (iconic compact view).
- `isMobileOpen: boolean` — Controls mobile overlay backdrop and sliding drawer translation (`translate-x-0` vs `-translate-x-full`).

#### Key Features & Implementation
- Wraps viewport in a fixed height container (`flex h-screen bg-[#f5f1ea] overflow-hidden`).
- Manages backdrop blur overlay on mobile viewports (`bg-black/60 z-40 lg:hidden backdrop-blur-xs`).
- Contains accessible `<main id="main-content" tabIndex={-1}>` bounding box with max width constraint `max-w-[1700px] mx-auto`.

#### Usage Example
```tsx
import { AppLayout } from './components/layout/AppLayout';

export const AppContent = () => {
  const [currentPage, setCurrentPage] = useState<NavigationPage>('Dashboard');

  return (
    <AppLayout currentPage={currentPage} onNavigate={setCurrentPage}>
      <ActivePageModule />
    </AppLayout>
  );
};
```

---

### 3.2 Sidebar
- **File Path**: [src/components/layout/Sidebar.tsx](file:///D:/Trivena/trivena_admin_consol/src/components/layout/Sidebar.tsx)
- **Purpose**: Left-hand navigation rail containing the authentic TRIVENA circular medallion brand identity, categorized module routing, and sign-out controls.

#### Props & Types
```typescript
interface SidebarProps {
  currentPage: NavigationPage;
  onNavigate: (page: NavigationPage) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}
```

#### Navigation Categories & Items
The navigation rail organizes 9 modules into 4 functional groups:
| Category | Label | Key | Icon (lucide-react) |
|---|---|---|---|
| **OVERVIEW** | Dashboard | `Dashboard` | `LayoutDashboard` |
| **INVENTORY** | Purchase Details | `Purchase Details` | `PackagePlus` |
| **INVENTORY** | Expenses | `Expenses` | `Receipt` |
| **INVENTORY** | Selling Details | `Selling Details` | `ShoppingBag` |
| **SALES & FINANCE** | Invoice | `Invoice` | `FileSpreadsheet` |
| **SALES & FINANCE** | Master | `Master` | `SlidersHorizontal` |
| **SALES & FINANCE** | Price Tag | `Price Tag` | `Tag` |
| **SALES & FINANCE** | Price Catalog | `Price Catalog` | `BookOpen` |
| **SYSTEM** | Settings | `Settings` | `Settings` |

#### Visual & Behavioral Details
- **Brand Medallion**: Circular gold-bordered emblem (`w-20 h-20` expanded, `w-10 h-10` collapsed) housing `/trivena-logo.jpg`.
- **Active Navigation Styling**: Deep burgundy active background with gold edge accent (`bg-[#6e0316] text-white border-l-4 border-[#c99b45]`).
- **Mobile Touch Safety**: Touch targets enforce minimum 44px height and width (`min-w-[44px] min-h-[44px]`).

---

### 3.3 Topbar
- **File Path**: [src/components/layout/Topbar.tsx](file:///D:/Trivena/trivena_admin_consol/src/components/layout/Topbar.tsx)
- **Purpose**: Fixed header utility bar providing breadcrumbs, live search bar, live inventory stock counter, database connection badge, and user profile management menu.

#### Props & Types
```typescript
interface TopbarProps {
  currentPage: NavigationPage;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
  onNavigate?: (page: NavigationPage) => void;
}
```

#### Key Elements
1. **Navigation Breadcrumb**: Shows `TRIVENA / [Current Module]`.
2. **Search Input Pill**: Quick search input box with expand-on-focus transition (`w-44 lg:w-56 focus:w-64`).
3. **Live Stock Pill**: Real-time counter calculating `Math.max(0, products.length - sellingRecords.length)` with pulsating green status indicator.
4. **Database Mode Badge**:
   - `Supabase`: Green pill (`bg-[#eaf4ed] text-[#1e5631] border-[#c2e2cc]`) when cloud session is detected.
   - `Local DB`: Muted crimson pill (`bg-[#faf4f2] text-[#8e2a3b] border-[#ebd2d7]`) when running locally.
5. **Profile Menu Dropdown**: Displays `TA` monogram medallion, user identity, system administrator role, "Online" status badge, and sign-out button. Handles outside-click dismissal via `window.addEventListener('click')`.

---

## 4. Reusable UI Components

### 4.1 DataTable
- **File Path**: [src/components/ui/DataTable.tsx](file:///D:/Trivena/trivena_admin_consol/src/components/ui/DataTable.tsx)
- **Purpose**: Generic, feature-dense tabular data grid supporting multi-column searching, column-specific filtering, custom quick tabs, dynamic sorting, multi-row selection, bulk deletions, and Excel/CSV exporting.

#### Generic Props & Types
```typescript
export interface Column<T> {
  key: string;
  header: string;
  render?: (item: T, index: number) => React.ReactNode;
  sortable?: boolean;
  filterValue?: (item: T) => string | number;
  className?: string;
}

export interface QuickFilterTab {
  id: string;
  label: string;
  count?: number;
  predicate: (item: any) => boolean;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (item: T) => string;
  onBulkDelete?: (selectedIds: string[]) => void;
  onExportExcel?: () => void;
  onExportCsv?: () => void;
  emptyMessage?: string;
  pageSizeDefault?: number;
  searchPlaceholder?: string;
  quickFilterTabs?: QuickFilterTab[];
  customFilterComponent?: React.ReactNode;
}
```

#### Internal Processing Pipeline
1. **Quick Filter Tabs**: Evaluates `tabFilteredData` using active tab predicate function.
2. **Search & Column Filter**: Case-insensitive substring match across all object attributes or a designated column.
3. **Sorting**: Two-pass numeric and alphabetical comparison with null/undefined safety.
4. **Pagination**: Dynamic page slice calculation (`currentPage * pageSize`) with selection state persistence across page boundaries.
5. **Selection State**: Tracks selected records using a `Set<string>` of IDs.

#### Usage Example
```tsx
const columns: Column<Product>[] = [
  { key: 'code', header: 'CODE (TRIS)', sortable: true },
  { key: 'product_type', header: 'PRODUCT TYPE', sortable: true },
  { 
    key: 'purchase_price', 
    header: 'PURCHASE', 
    render: (item) => formatCurrency(item.purchase_price) 
  },
];

<DataTable<Product>
  data={products}
  columns={columns}
  keyExtractor={(p) => p.id}
  onBulkDelete={handleBulkDelete}
  searchPlaceholder="Search saree code, SKU, vendor..."
  pageSizeDefault={15}
/>
```

---

### 4.2 KPICard
- **File Path**: [src/components/ui/KPICard.tsx](file:///D:/Trivena/trivena_admin_consol/src/components/ui/KPICard.tsx)
- **Purpose**: Executive metric visualization card showing primary financial KPI, secondary trend comparison, category icon, and optional status badge.

#### Props & Types
```typescript
interface KPICardProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: React.ReactNode;
  trend?: 'positive' | 'negative' | 'neutral';
  badge?: string;
}
```

#### Visual Styling
- Uses antique gold icon box (`bg-[#faf6ee] text-[#c99b45]`).
- Value rendered in serif typeface (`font-serif font-bold text-2xl lg:text-3xl text-[#560110]`).
- Trend sub-values colorized:
  - `positive`: Emerald green (`#287447`)
  - `negative`: Crimson red (`#a12d3b`)
  - `neutral`: Slate brown (`#8b8176`)

---

### 4.3 Modal
- **File Path**: [src/components/ui/Modal.tsx](file:///D:/Trivena/trivena_admin_consol/src/components/ui/Modal.tsx)
- **Purpose**: Accessible dialog overlay modal supporting multiple responsive widths, keyboard `Escape` dismissal, focus trapping, and body scroll lock.

#### Props & Types
```typescript
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '4xl';
}
```

#### Accessibility & Lifecycle
- Body scroll locked when opened: `document.body.style.overflow = 'hidden'`.
- Keyboard listener automatically closes modal on `Escape`.
- Background overlay includes `backdrop-blur-xs` and backdrop click handler.
- Inner dialog stops event propagation via `e.stopPropagation()`.

---

### 4.4 ConfirmDialog
- **File Path**: [src/components/ui/ConfirmDialog.tsx](file:///D:/Trivena/trivena_admin_consol/src/components/ui/ConfirmDialog.tsx)
- **Purpose**: Specialized modal for critical destructive operations (e.g. saree record deletion, expense removal, vendor deregistration, bulk purging).

#### Props & Types
```typescript
interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
}
```

#### Defaults & Safety
- `confirmLabel` defaults to `'Confirm'`.
- `cancelLabel` defaults to `'Cancel'`.
- `isDestructive` defaults to `true`, rendering a crimson warning triangle (`AlertTriangle`) and high-contrast burgundy action button (`bg-[#560110] text-white hover:bg-[#720a1b]`).

---

### 4.5 PageHeader
- **File Path**: [src/components/ui/PageHeader.tsx](file:///D:/Trivena/trivena_admin_consol/src/components/ui/PageHeader.tsx)
- **Purpose**: Standardized luxury page title banner with gold uppercase eyebrow, high-contrast burgundy heading, explanatory description, and right-aligned action toolbar.

#### Props & Types
```typescript
interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}
```

#### Usage Example
```tsx
<PageHeader
  eyebrow="INVENTORY REGISTER"
  title="Purchase Details"
  description="Manage inward saree inventory, batch imports, vendor receipts, and unit landing costs."
  actions={
    <>
      <button onClick={openImportModal} className="btn-secondary">Import Excel</button>
      <button onClick={openAddModal} className="btn-primary">+ Add Saree</button>
    </>
  }
/>
```

---

## 5. Component Styling & Design System Alignment

All components adhere to the TRIVENA Luxury Retail design tokens:
- **Primary Brand Color**: `#560110` (Heritage Maroon / Deep Burgundy)
- **Accent Color**: `#c99b45` (Imperial Gold)
- **Background Neutral**: `#f5f1ea` (Warm Silk Cream)
- **Surface Neutral**: `#ffffff` (Pure White)
- **Border Neutral**: `#e9e1d5` / `#ebdcc5` (Warm Muted Almond)
- **Typography**: Playfair Display / Serif headings combined with clean geometric sans-serif data tables.

---

## 6. Testing & Quality Standards

1. **Clean Dismounting**: Every component with `window.addEventListener` cleans up listeners in its `useEffect` return block.
2. **Null/Undefined Resiliency**: `DataTable` handles missing, empty, or undefined record fields gracefully without throwing rendering exceptions.
3. **No Bundle Leakage**: Components do not import heavyweight server-side dependencies or expose database connection credentials.
