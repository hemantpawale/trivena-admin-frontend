# TRIVENA UI Design System & Component Styling Standards

> **Brand Identity**: Timeless. Elegant. Yours.  
> **Aesthetic Philosophy**: Luxury Indian Boutique / Heritage Craftsmanship with Modern High-Density Usability  
> **Style Implementation**: Tailwind CSS v4, Custom CSS Variables, and Luxury Glassmorphism  

---

## Table of Contents
1. [Color Palette & Token System](#1-color-palette--token-system)
2. [Typography Hierarchy](#2-typography-hierarchy)
3. [Spacing & Grid Layout](#3-spacing--grid-layout)
4. [Elevation, Shadows & Glassmorphism](#4-elevation-shadows--glassmorphism)
5. [Border Radius System](#5-border-radius-system)
6. [Interactive Controls & Form Elements](#6-interactive-controls--form-elements)
7. [Button Component Hierarchy](#7-button-component-hierarchy)
8. [Data Presentation & Tables](#8-data-presentation--tables)
9. [Cards & Statistical Surfaces](#9-cards--statistical-surfaces)
10. [Modals, Overlays & Dialogs](#10-modals-overlays--dialogs)
11. [Navigation & Notification Islands](#11-navigation--notification-islands)
12. [Dark Mode System](#12-dark-mode-system)

---

## 1. Color Palette & Token System

The Trivena visual identity uses deep royal burgundy, warm gold, champagne line accents, and rich ivory backgrounds.

```mermaid
flowchart LR
    Burgundy["Royal Burgundy\n#560110\nPrimary / Brand Anchor"]
    Gold["Warm Champagne Gold\n#B48342\nAccent / Highlight"]
    Ivory["Warm Silk Ivory\n#FDFBF7\nBase Canvas"]
    Champagne["Champagne Border\n#EBDCC5\nStructural Divider"]
    Ink["Espresso Ink\n#1A1614\nPrimary Typography"]
    
    Burgundy --> Gold --> Champagne --> Ivory --> Ink
```

### 1.1 Brand Color Tokens (Exact CSS Implementations)

| Token Name | Hex Code | RGB | Usage |
| :--- | :--- | :--- | :--- |
| `--primary-color` / `brand-burgundy` | `#560110` | `rgb(86, 1, 16)` | Primary buttons, active sidebar pills, brand headings, table header accents |
| `brand-burgundy-hover` | `#45010d` | `rgb(69, 1, 13)` | Button hover state, deep pressed states |
| `--gold` / `brand-gold` | `#B48342` | `rgb(180, 131, 66)` | Secondary accents, metric highlights, badge trims |
| `brand-gold-light` | `#FBF2DF` | `rgb(251, 242, 223)` | Amber badge backgrounds, soft warning surfaces |
| `--bg` / `canvas-ivory` | `#FDFBF7` | `rgb(253, 251, 247)` | Main application background, page wrapper canvas |
| `--surface` / `surface-white` | `#FFFFFF` | `rgb(255, 255, 255)` | Data panels, modals, table bodies, floating islands |
| `--line` / `border-champagne` | `#EBDCC5` | `rgb(235, 220, 197)` | Panel borders, input borders, table grid lines |
| `border-subtle` | `#D8C8B8` | `rgb(216, 200, 184)` | Button borders, chip borders, dropdown outlines |
| `--ink` / `text-espresso` | `#1A1614` | `rgb(26, 22, 20)` | Headings, table cells, primary readable text |
| `--muted` / `text-warm-gray` | `#7A6D5F` | `rgb(122, 109, 95)` | Subtitles, breadcrumbs, table column headers, helper notes |

### 1.2 Functional Status & Semantic Tokens

| Status | Text Color | Background Fill | Border Accent | Semantic Meaning |
| :--- | :--- | :--- | :--- | :--- |
| **In Stock** | `#166534` | `#ECFDF5` | `#A7F3D0` | Available saree inventory units |
| **Low Stock** | `#B45309` | `#FFFBEB` | `#FDE68A` | Depleting inventory (< 5 units) |
| **Out of Stock** | `#991B1B` | `#FEE2E2` | `#FECACA` | Zero units remaining |
| **Sold** | `#4338CA` | `#EEF2FF` | `#C7D2FE` | Completed boutique transaction |
| **Destructive / Danger**| `#DC2626` | `#FFFFFF` | `#FEE2E2` | Delete button, clear confirmation |

---

## 2. Typography Hierarchy

Trivena pairs a heritage editorial serif for brand headings with a clean modern sans-serif for high-density retail data.

| Level | Family | Size | Weight | Line Height | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display Header** | Georgia, serif | `24px` | `700` | `1.2` | Top-level module titles (Dashboard, Inventory) |
| **Section Header** | Georgia, serif | `18px` | `700` | `1.3` | Panel titles, modal headers |
| **Card Header** | System Sans | `14px` | `600` | `1.4` | KPI card titles, filter bar labels |
| **Body Primary** | System Sans | `13px` | `500` | `1.5` | Standard table cell data, descriptions |
| **Body Secondary** | System Sans | `12px` | `400` | `1.45` | Helper descriptions, timestamps, secondary notes |
| **Micro Badge** | System Sans | `10px` | `700` | `1.2` | Status tags, stock counts, SKU pills |
| **Monospace Code** | Monospace | `12.5px`| `700` | `1.0` | Saree Codes (`TRIS101`), Barcode references |

---

## 3. Spacing & Grid Layout

- **Base Spacing Unit**: 4px (`0.25rem`)
- **Common Pad Spacings**:
  - `p-2` (`8px`): Compact button padding, micro dropdown padding
  - `p-3` (`12px`): Table cell padding, card inner spacing
  - `p-4` (`16px`): Standard panel body, modal headers
  - `p-6` (`24px`): Dashboard canvas layout, large view modals
- **Layout Shell**:
  - Sidebar width: `240px` (desktop), `64px` (collapsed icon-only mode)
  - Content container max-width: Fluid with `padding: 20px 24px`

---

## 4. Elevation, Shadows & Glassmorphism

- **Surface Card**: `box-shadow: 0 1px 3px rgba(42, 32, 24, 0.03)`
- **Interactive Element**: `box-shadow: 0 2px 6px rgba(86, 1, 16, 0.18)`
- **Floating Modal**: `box-shadow: 0 16px 40px rgba(45, 28, 18, 0.22)`
- **2026 Glassmorphism Island**:
  ```css
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(20px) saturate(190%);
  -webkit-backdrop-filter: blur(20px) saturate(190%);
  border: 1px solid rgba(226, 214, 200, 0.75);
  box-shadow: 0 20px 48px -6px rgba(45, 28, 18, 0.16), 0 4px 14px rgba(45, 28, 18, 0.05);
  ```

---

## 5. Border Radius System

- `radius-sm` (`6px`): Status badges, table thumbnails, SKU pills
- `radius-md` (`8px`): Form inputs, standard buttons, select dropdowns
- `radius-lg` (`12px`): Dashboard cards, filter toolbars
- `radius-xl` (`16px`): Master View modals, real-time toast cards
- `radius-full` (`999px`): Pill buttons, unread counters, notification badges

---

## 6. Interactive Controls & Form Elements

### Standard Search Wrap (`.trivena-search-wrap`)
- Fixed height: `36px`
- Rounded corners: `7px`
- Embedded vector search icon at `left: 10px`
- Clear button `×` on input presence
- Smooth focus outline: `border-color: #560110; outline: 2px solid rgba(86, 1, 16, 0.15)`

### Custom Select Dropdowns
- Height: `36px`
- Padding: `0 24px 0 9px`
- Custom SVG chevron arrow embedded via data URI:
  `background-image: url("data:image/svg+xml,...")`
- `white-space: nowrap; text-overflow: ellipsis;`

---

## 7. Button Component Hierarchy

```mermaid
flowchart LR
    P["Primary Button (.btn.gold)\nBurgundy fill #560110, White text\nUsed for: + Add Product, Save"]
    S["Secondary Button (.btn.light)\nWhite fill, #D8C8B8 border, #560110 text\nUsed for: Export CSV, Template"]
    D["Destructive Button (.actionbtn.danger)\nWhite/Red fill, Red text #DC2626\nUsed for: Delete Selected"]
```

1. **Primary Button (`.btn.gold` / `.btn-primary`)**:
   - `background: #560110 !important; color: #FFFFFF !important;`
   - `padding: 0 16px; height: 38px; border-radius: 8px; font-weight: 600;`
   - Hover: `background: #45010d; transform: translateY(-1px);`
2. **Secondary / Outline Button (`.btn.light` / `button.btn-secondary`)**:
   - `background: #FFFFFF !important; color: #560110 !important; border: 1.5px solid #d8c8b8;`
   - Hover: `background: #fbf7ee; border-color: #560110;`
3. **Destructive Bulk Delete (`button.bulk-delete`)**:
   - Disabled state: `opacity: 0.5; cursor: not-allowed; border: 1px solid #ebd7b3;`
   - Active state: `background: #DC2626; color: #FFFFFF; cursor: pointer;`

---

## 8. Data Presentation & Tables

Tables use sticky headers and high-contrast numerical alignment:
- **Sticky Header**: `background: #fbf5ea; position: sticky; top: 0; z-index: 2;`
- **Text Alignment**:
  - Codes, SKUs, Types, Fabrics: Left-aligned
  - Sr. No., Images, Status Badges, Checkboxes: Centered
  - Costs, Landings, Tag Prices, Margins, Profits: Right-aligned (`font-family: monospace, sans-serif`)
- **Row Hover**: `tr:hover { background: #fdfbf7; }`
- **Selected Row**: `tr.row-selected { background: #fdf5e8 !important; }`

---

## 9. Cards & Statistical Surfaces

- **KPI Metric Card**:
  - Dimensions: Clean flex card with 14px padding
  - Top row: Subtitle label + category icon in soft tinted box
  - Bottom row: Bold metric value (`28px`, bold serif/sans) + percent shift badge (`+12% Available`)

---

## 10. Modals, Overlays & Dialogs

- **Backdrop**: `position: fixed; inset: 0; background: rgba(31, 22, 15, 0.72); backdrop-filter: blur(3px); z-index: 99999;`
- **Modal Box**: `border-radius: 14px; background: #FFFFFF; border: 1.5px solid #ebd7b3;`
- **Max Dimensions**:
  - Standard Form Modal: `width: min(760px, 94vw); max-height: 88vh;`
  - Master View Modal: `width: min(1080px, 94vw); max-height: 88vh;` (for wide 13-column tables)

---

## 11. Navigation & Notification Islands

- **Active Sidebar Pill**: `background: rgba(180, 131, 66, 0.15); border-left: 3px solid #B48342; font-weight: 700;`
- **Real-Time Notification Toast**:
  - Top-right floating glass island (`top: 78px; right: 24px; z-index: 999999;`)
  - Glowing category icon ring (Emerald for sales, Amber for inventory, Violet for invoices, Wine for expenses)
  - Pulsing live ring indicator
  - Micro action pill (`Open Details →`) and subtle circular close button

---

## 12. Dark Mode System

Supported via the `.st-dark` body class:
- Surface swaps to deep charcoal espresso (`#1E1815`)
- Text flips to warm pearl white (`#F8F4EE`)
- Borders adjust to soft bronze (`#3D322B`)
- Table sticky headers maintain high contrast (`#2A221E`)
