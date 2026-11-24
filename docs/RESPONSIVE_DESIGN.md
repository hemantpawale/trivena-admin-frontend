# TRIVENA Admin Console — Responsive Design Guide

## Table of Contents
- [1. Responsive Design Philosophy](#1-responsive-design-philosophy)
- [2. Viewport Breakpoints](#2-viewport-breakpoints)
- [3. Desktop Layout (1024px and above)](#3-desktop-layout)
- [4. Tablet Layout (768px to 1023px)](#4-tablet-layout)
- [5. Mobile Layout (Below 768px)](#5-mobile-layout)
- [6. Responsive Navigation Drawer](#6-responsive-navigation-drawer)
- [7. Responsive Data Tables & Horizontal Scrolling](#7-responsive-data-tables)
- [8. Single-Line Filter Toolbar (Inventory Tab)](#8-single-line-filter-toolbar)
- [9. Responsive Modals & Dialog Windows](#9-responsive-modals)
- [10. Touch Target Accessibility (WCAG 2.1 AA)](#10-touch-target-accessibility)
- [11. Print Layout & Media Queries](#11-print-layout)

---

## 1. Responsive Design Philosophy

Retail staff and boutique owners access TRIVENA across diverse hardware: desktop counter terminals, Apple iPads, Android inventory tablets, and mobile smartphones on showroom floors. 

The application adheres to four responsive pillars:
1. **Fluid Layout Grids**: Flexbox and CSS Grid adapt from multi-column grids down to single-column phone stacks.
2. **Mobile Drawer Navigation**: Screen-efficient off-canvas sliding menu for viewports $< 1024\text{px}$.
3. **Data Density Preservation**: Tabular retail ledgers maintain complete financial columns via smooth horizontal scrolling containers.
4. **Touch-Safe Targets**: Minimum $44\times 44\,\text{px}$ touch bounding boxes on all buttons, selectors, and checkboxes.

---

## 2. Viewport Breakpoints

The application utilizes Tailwind CSS standard media query breakpoints:

| Breakpoint | Minimum Width | Typical Hardware Target | Layout Characteristics |
|---|---|---|---|
| `base` | $0\,\text{px}$ | Mobile phones (iPhone, Pixel) | Full-width single column, off-canvas menu, modal full screen |
| `sm` | $640\,\text{px}$ | Large phones / Small phablets | 2-column KPI grids, condensed search pills |
| `md` | $768\,\text{px}$ | Small tablets / iPads in portrait | Expanded search bars, 2-to-3 column forms |
| `lg` | $1024\,\text{px}$ | Tablets landscape / Small laptops | Persistent sidebar rail, desktop topbar controls |
| `xl` | $1280\,\text{px}$ | Standard desktop monitors | Full expanded sidebar (`w-64`), multi-column analytics |
| `2xl` | $1536\,\text{px}$ | Large desktop monitors | Max container limit `max-w-[1700px]` centered |

---

## 3. Desktop Layout

- **Sidebar**: Persistent left-hand column. Operators can toggle between expanded (`w-64`) and compact icon mode (`w-20`).
- **Main Content**: Fixed height viewport (`h-screen overflow-hidden`) with a scrollable `<main>` container centered at `max-w-[1700px]`.
- **Top Utility Bar**: Displays search input pill, live inventory counter, Supabase/Local connection badge, and user dropdown.
- **KPI Cards**: Rendered in 4-column or 5-column CSS grids (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5`).

---

## 4. Tablet Layout

- On tablets ($768\,\text{px} - 1023\,\text{px}$), the sidebar shifts to compact icon rail mode or off-canvas drawer to maximize tabular workspace.
- The topbar breadcrumb automatically truncates to save horizontal space.
- Form grids transition from 3 columns down to 2 columns (`sm:grid-cols-2`).

---

## 5. Mobile Layout

- **Off-Canvas Sliding Drawer**: The sidebar is positioned off-screen (`-translate-x-full lg:translate-x-0 fixed inset-y-0 left-0 z-50`).
- **Drawer Trigger**: A high-contrast hamburger button (`Menu` icon) in the Topbar opens the drawer.
- **Backdrop Overlay**: Tapping outside the drawer automatically dismisses it via a semi-transparent blurred backdrop (`fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs`).
- **Typography Sizing**: Serif headings scale smoothly from `text-2xl` on desktop down to `text-lg` or `text-xl` on mobile devices.

---

## 6. Responsive Navigation Drawer

```mermaid
graph TD
    UserTap[Tap Hamburger Button] --> StateChange[setIsMobileOpen = true]
    StateChange --> RenderBackdrop[Mount Backdrop: fixed inset-0 bg-black/60]
    StateChange --> SlideDrawer[Sidebar: translate-x-0 shadow-2xl]
    
    SlideDrawer --> NavClick[Tap Module Link]
    NavClick --> CloseDrawer[setIsMobileOpen = false & onNavigate]
    
    RenderBackdrop --> BackdropClick[Tap Backdrop]
    BackdropClick --> CloseDrawer
```

---

## 7. Responsive Data Tables & Horizontal Scrolling

Dense tables (`PurchaseDetails`, `SellingDetails`, `Expenses`, `Invoice`) contain up to 12 columns. To prevent column compression or layout breaking:

1. **Outer Scroll Container**: Wrapped in `<div className="overflow-x-auto w-full">`.
2. **Minimum Table Width**: Enforces `min-w-[900px]` or `min-w-[1100px]` to maintain legible column padding.
3. **Subtle Scrollbars**: Custom styled scrollbar styling prevents visual clutter.
4. **Sticky Action Columns**: Row action buttons (`View`, `Edit`, `Delete`) remain pinned on the right for immediate access.

---

## 8. Single-Line Filter Toolbar (Inventory Tab)

The user requested and received a streamlined, single-line inventory filter toolbar in `index.html`:

```html
<div class="flex items-center gap-2 flex-nowrap overflow-x-auto pb-1 text-xs">
  <input type="text" placeholder="Search Code, SKU, Type..." class="w-48 shrink-0" />
  <select class="shrink-0">All Types (27)</select>
  <select class="shrink-0">All Fabrics (19)</select>
  <select class="shrink-0">All Colors (47)</select>
  <select class="shrink-0">All Vendors (8)</select>
  <select class="shrink-0">All Statuses</select>
  <select class="shrink-0">Sort: Sr. No.</select>
  <button class="btn-burgundy shrink-0">Reset</button>
</div>
```

- **Zero Vertical Clutter**: All selectors, search inputs, and actions fit on a single horizontal row.
- **Horizontal Overflow**: On narrow viewports, the toolbar scrolls horizontally without wrapping into a messy multi-line stack.

---

## 9. Responsive Modals & Dialog Windows

Modals implemented in [src/components/ui/Modal.tsx](file:///D:/Trivena/trivena_admin_consol/src/components/ui/Modal.tsx) adapt dynamically:
- **Maximum Height Constraint**: Capped at `max-h-[92vh]` to ensure modals never exceed the screen.
- **Scrollable Body**: Form bodies have `overflow-y-auto` with sticky headers and footer action buttons.
- **Responsive Width Clamping**:
  - `sm`: `max-w-sm` ($384\,\text{px}$)
  - `md`: `max-w-md` ($448\,\text{px}$)
  - `lg`: `max-w-lg` ($512\,\text{px}$)
  - `xl`: `max-w-xl` ($576\,\text{px}$)
  - `2xl`: `max-w-2xl` ($672\,\text{px}$)
  - `4xl`: `max-w-4xl` ($896\,\text{px}$)

---

## 10. Touch Target Accessibility

In compliance with WCAG 2.1 Success Criterion 2.5.5 (Target Size):
- All mobile navigation links, drawer close icons, topbar toggles, and table action buttons implement minimum dimensions:
  ```css
  min-width: 44px;
  min-height: 44px;
  ```
- Form select dropdowns and numeric steppers provide ample padding (`py-2.5 px-3`) for effortless fingertip selection.

---

## 11. Print Layout & Media Queries

Printing invoices and luxury price tags requires specific viewport suppression:
- **`.no-print` Class**: Applied to `<Sidebar>`, `<Topbar>`, action buttons, pagination controls, and filter toolbars.
- **Print Optimization**:
  ```css
  @media print {
    .no-print {
      display: none !important;
    }
    body, #main-content {
      background: white !important;
      overflow: visible !important;
      padding: 0 !important;
      margin: 0 !important;
    }
  }
  ```
- **Price Tag Canvas**: In `@media print`, only the active $60\times 90\,\text{mm}$ artwork canvas is output to thermal or laser sticker sheets.
