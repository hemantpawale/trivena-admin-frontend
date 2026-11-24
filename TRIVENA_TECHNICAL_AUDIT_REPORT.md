# SENIOR FULL-STACK SOFTWARE ARCHITECT TECHNICAL AUDIT REPORT
**Project Name:** Trivena Admin Console  
**Workspace:** `d:\Trivena\trivena_admin_consol`  
**Audit Type:** Read-Only Source Code & Architectural Inspection  
**Audit Date:** November 23, 2026  
**Auditor:** Senior Full-Stack Software Architect  

---

## EXECUTIVE ARCHITECTURAL SUMMARY: THE DUAL-CODEBASE REALITY

A comprehensive inspection of the entire repository reveals a fundamental architectural condition: **two distinct codebases currently coexist inside this repository**:

1. **The Active Runtime Application (`index.html`)**:
   The application that actually renders when running `npm run dev` or opening the browser is a **monolithic, 16,313-line Single-Page Application (SPA)** written in **Vanilla JavaScript (ES6+), custom CSS custom properties, and semantic HTML5**. It executes 100% in the browser, stores all business data in browser `localStorage`, performs client-side OCR using Tesseract.js, reads/writes Excel files via SheetJS, and renders charts directly with raw inline SVG geometry.
2. **The Dormant React 19 Application (`src/`)**:
   A modular, modern codebase exists under [src/](file:///d:/Trivena/trivena_admin_consol/src/) containing React 19, TypeScript, Tailwind CSS v4, Lucide React icons, Recharts, and Supabase integration. **However, [index.html](file:///d:/Trivena/trivena_admin_consol/index.html) does NOT mount this application.** It contains neither `<div id="root"></div>` nor `<script type="module" src="/src/main.tsx"></script>`. Therefore, **none of the React components in `src/` are currently executed in the running application.**

---

## 1. FRONTEND TECHNOLOGY ANALYSIS

### Frontend Framework
- **Active Runtime Application:** **Vanilla JavaScript (ES6+)**
  - Implemented entirely inside [index.html](file:///d:/Trivena/trivena_admin_consol/index.html#L1-L16313). No framework runtime is attached to the active DOM.
- **Installed / Dormant Framework:** **React 19**
  - Configured in [package.json](file:///d:/Trivena/trivena_admin_consol/package.json#L12-L13): `"react": "^19.3.1"`, `"react-dom": "^19.3.1"`.
  - Configured in [vite.config.ts](file:///d:/Trivena/trivena_admin_consol/vite.config.ts#L6) with `@vitejs/plugin-react` (`^5.0.0`).
  - Implemented in [src/main.tsx](file:///d:/Trivena/trivena_admin_consol/src/main.tsx#L1-L10) and [src/App.tsx](file:///d:/Trivena/trivena_admin_consol/src/App.tsx#L1-L120).
- **Angular, Vue, Next.js:** **Not Found / Not Present**.

### Programming Languages
- **JavaScript (ES6+)**: Actively used in [index.html](file:///d:/Trivena/trivena_admin_consol/index.html#L15-L16310) (approx. 11,000 lines of script logic) and [tests/calculations.js](file:///d:/Trivena/trivena_admin_consol/tests/calculations.js#L1-L120).
- **TypeScript (`~7.0.2`)**: Used in [src/](file:///d:/Trivena/trivena_admin_consol/src/) (`.ts` and `.tsx` files), configured via [tsconfig.json](file:///d:/Trivena/trivena_admin_consol/tsconfig.json#L1-L25). Not executed at runtime by `index.html`.
- **HTML5**: Active markup structure in [index.html](file:///d:/Trivena/trivena_admin_consol/index.html#L1-L16313).
- **CSS3**: Embedded `<style>` block in [index.html](file:///d:/Trivena/trivena_admin_consol/index.html#L607-L4780).

### UI Framework & Component Library
- **Active Runtime Application:** **Custom Design System & CSS Variables**
  - No CSS framework library is linked in `index.html`. It uses a custom luxury design system defined via CSS Custom Properties on `:root`:
    - Palette: `--burgundy: #5B1424;`, `--rose: #A3485E;`, `--gold: #C99700;`, `--bg: #FAF7F2;`, `--surface: #FFFFFF;`, `--border: #E8DFD5;`, `--text: #1C1917;`, `--muted: #78716C;` ([index.html#L609-L628](file:///d:/Trivena/trivena_admin_consol/index.html#L609-L628)).
- **Installed / Dormant UI Framework:** **Tailwind CSS v4 (`^4.3.5`)**
  - Integrated via `@tailwindcss/vite` (`^4.3.5`) in [vite.config.ts](file:///d:/Trivena/trivena_admin_consol/vite.config.ts#L7).
  - Loaded in [src/index.css](file:///d:/Trivena/trivena_admin_consol/src/index.css#L1) via `@import "tailwindcss";`.
  - Utility helpers installed: `clsx` (`^2.1.1`) and `tailwind-merge` (`^3.5.4`) in [package.json](file:///d:/Trivena/trivena_admin_consol/package.json#L15-L21).
- **Bootstrap, Material UI, Ant Design, Chakra UI:** **Not Found / Not Present**.

### Icon Libraries
- **Active Runtime Application:** **Raw Inline SVG Elements**
  - Hand-crafted SVG vectors embedded inline throughout [index.html](file:///d:/Trivena/trivena_admin_consol/index.html) (e.g., search magnifying glass, sort arrows, calendar icons, export icons).
- **Installed / Dormant Library:** **Lucide React (`^1.73.0`)**
  - Installed in [package.json](file:///d:/Trivena/trivena_admin_consol/package.json#L14).
  - Imported in React components (e.g., `LayoutDashboard`, `Tag`, `ShoppingBag`, `Package` in [src/components/Sidebar.tsx](file:///d:/Trivena/trivena_admin_consol/src/components/Sidebar.tsx#L2-L13)).
- **FontAwesome, Material Icons, Remix Icon:** **Not Found / Not Present**.

### Animation Libraries
- **Framer Motion, GSAP, Anime.js:** **Not Found / Not Present**.
- All transitions are native CSS transitions (`transition: all 0.15s ease-in-out`) defined in [index.html#L650-L750](file:///d:/Trivena/trivena_admin_consol/index.html#L650-L750).

### Routing Library
- **React Router, Vue Router, TanStack Router:** **Not Found / Not Present**.
- **Active Routing Mechanism:** **State-Driven DOM View Switching (Vanilla SPA)**
  - Function `go(page)` in [index.html#L5454-L5550](file:///d:/Trivena/trivena_admin_consol/index.html#L5454-L5550) manipulates DOM visibility by toggling CSS display styles on container sections (`#view-dashboard`, `#view-products`, `#view-purchases`, `#view-selling`, `#view-expenses`, `#view-invoices`, `#view-tags`, `#view-analytics`, `#view-exhibitions`, `#view-settings`).
- **Dormant Routing Mechanism:** State-driven tab switching via React `useState('dashboard')` in [src/App.tsx#L16](file:///d:/Trivena/trivena_admin_consol/src/App.tsx#L16).

### State Management Library
- **Redux, Zustand, Recoil, MobX, Pinia:** **Not Found / Not Present**.
- **Active State Architecture:** Global in-memory JavaScript variables synchronized directly with browser `window.localStorage`:
  - `trivenaProducts`, `trivenaSelling`, `trivenaExpenseRows`, `trivenaInvoiceRecords`, `trivenaInventory`, `trivena_exhibitions`, `trivenaUsers`, `trivenaSecurity` ([index.html#L5390-L5450](file:///d:/Trivena/trivena_admin_consol/index.html#L5390-L5450)).
- **Dormant State Architecture:** React local state (`useState`, `useEffect`) and context hooks (`useContext`) in [src/contexts/](file:///d:/Trivena/trivena_admin_consol/src/contexts/).

### Form Handling & Validation Libraries
- **React Hook Form, Formik, Yup, Zod:** **Not Found / Not Present**.
- Forms rely on native HTML5 inputs with custom imperative JavaScript event listeners (`onsubmit`, `onchange`, `oninput`) and programmatic regex/numeric validation routines in [index.html#L6300-L8500](file:///d:/Trivena/trivena_admin_consol/index.html#L6300-L8500).

### Chart and Visualization Libraries
- **Active Runtime Visualization:** **Direct SVG Geometry Rendering Engine**
  - Custom mathematical functions `polarToCartesian()` and `describeArc()` in [index.html#L5735-L5850](file:///d:/Trivena/trivena_admin_consol/index.html#L5735-L5850) dynamically calculate trigonometric SVG path coordinates (`<path d="...">`) to draw donut charts and render bar charts directly into SVG DOM elements.
- **Installed / Dormant Visualization:** **Recharts (`^3.10.1`)**
  - Installed in [package.json](file:///d:/Trivena/trivena_admin_consol/package.json#L16).
  - Used in [src/components/AnalyticsDashboard.tsx](file:///d:/Trivena/trivena_admin_consol/src/components/AnalyticsDashboard.tsx) (`ResponsiveContainer`, `BarChart`, `PieChart`, `LineChart`, `Tooltip`).
- **Chart.js, D3.js, ApexCharts:** **Not Found / Not Present**.

### Other Frontend Dependencies (CDN-Delivered)
1. **SheetJS / xlsx (`v0.18.5`)**:
   - CDN Link: `https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js` in [index.html#L12](file:///d:/Trivena/trivena_admin_consol/index.html#L12).
   - Used for parsing Excel spreadsheets on import and generating `.xlsx` workbook files on export ([index.html#L8722-L8735](file:///d:/Trivena/trivena_admin_consol/index.html#L8722-L8735), [L11728-L11767](file:///d:/Trivena/trivena_admin_consol/index.html#L11728-L11767)).
2. **Tesseract.js (`v5`)**:
   - CDN Link: `https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js` in [index.html#L13](file:///d:/Trivena/trivena_admin_consol/index.html#L13).
   - Used for running Optical Character Recognition (OCR) directly in the browser via a client-side WebAssembly worker to extract invoice fields from uploaded images ([index.html#L9784-L9905](file:///d:/Trivena/trivena_admin_consol/index.html#L9784-L9905)).
3. **Mozilla PDF.js (`v3.11.174`)**:
   - CDN Link: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js` in [index.html#L14](file:///d:/Trivena/trivena_admin_consol/index.html#L14) and worker configuration in [index.html#L602](file:///d:/Trivena/trivena_admin_consol/index.html#L602).
   - Used for rendering uploaded PDF pages onto an HTML5 canvas so Tesseract.js can perform OCR on PDF invoices ([index.html#L9801-L9810](file:///d:/Trivena/trivena_admin_consol/index.html#L9801-L9810)).
4. **Google Fonts (`Inter`)**:
   - Loaded via CDN in [index.html#L4-L6](file:///d:/Trivena/trivena_admin_consol/index.html#L4-L6).

---

## 2. BACKEND TECHNOLOGY ANALYSIS

### Backend Framework & Server Architecture
- **Dedicated Backend Server Framework (Express.js, NestJS, Fastify, Django, Flask, Laravel, Spring Boot, ASP.NET):** **EXPLICITLY NOT FOUND / NOT PRESENT**.
- The project **does not possess a standalone backend server process**.
- **Backend Model:** **Serverless / Backend-as-a-Service (BaaS) Architecture**:
  - In the **active application (`index.html`)**, there is **no backend communication at all**. All database operations, validations, calculations, and persistence are executed 100% locally on the user's client machine inside the browser runtime.
  - In the **dormant codebase (`src/`)**, the architecture is designed as a direct client-to-cloud BaaS model communicating directly with **Supabase** via the Supabase JavaScript Client SDK.

### Backend Programming Language
- **None** for custom server execution. (Node.js is used solely as a development-time toolchain to run Vite and test scripts).

### API Architecture
- **Active Runtime Application:** **No Network APIs**. Operations are purely local synchronous JavaScript calls to `localStorage`.
- **Dormant React Architecture:** **RESTful PostgREST over HTTPS** and **WebSocket Realtime subscriptions** provided by Supabase Cloud.
- **GraphQL, gRPC, tRPC:** **Not Found / Not Present**.

### Backend Entry Point & Endpoint Locations
- **Backend Entry Point:** **Not Found / Non-Existent**. No `server.js`, `app.js`, `index.js`, or backend bootstrap file exists.
- **API Endpoints:** **No custom local endpoints**. The endpoints consumed by `@supabase/supabase-js` point directly to external Supabase URL endpoints (`https://<project-ref>.supabase.co/rest/v1/*`).

### Middleware & Authentication Mechanisms
- **Active App Middleware:** None. Client-side route guard function `checkAuth()` in [index.html#L4807-L4830](file:///d:/Trivena/trivena_admin_consol/index.html#L4807-L4830) checks the existence of `trivena_auth_session` in `localStorage`.
- **Dormant App Middleware:** Client-side interceptors managed internally by `@supabase/supabase-js`, passing JWT bearer tokens via HTTP `Authorization: Bearer <token>` headers.

### Business Logic Implementation
- All business calculations are implemented in client-side JavaScript:
  - Margins, Landing Costs, Discounts, GST, and Tax calculations: [index.html#L5500-L5700](file:///d:/Trivena/trivena_admin_consol/index.html#L5500-L5700) and mirrored in [tests/calculations.js#L1-L120](file:///d:/Trivena/trivena_admin_consol/tests/calculations.js#L1-L120).
  - Tag barcode and pricing formatting: [index.html#L12500-L13500](file:///d:/Trivena/trivena_admin_consol/index.html#L12500-L13500).

### File Upload & Storage Services
- **AWS S3, Google Cloud Storage, Cloudinary, Firebase Storage:** **Not Found / Not Present**.
- **Active File Handling:** Local client-side conversion via browser `FileReader.readAsDataURL()`. Images (e.g., product photos) are serialized into Base64 data strings (`data:image/jpeg;base64,...`) and stored directly within `localStorage` JSON objects.

### Background Jobs & Scheduled Tasks
- **BullMQ, Celery, Agenda, Cron Daemons:** **Not Found / Not Present**.
- Background activity is limited to in-browser JavaScript timers (`setInterval`, `setTimeout`) for UI session timeout detection and live clock displays ([index.html#L4850-L4870](file:///d:/Trivena/trivena_admin_consol/index.html#L4850-L4870)).

---

## 3. DATABASE ANALYSIS

### Database Technology
1. **Active Database (Runtime):** **Browser Web Storage (`localStorage`)**
   - Technology: Key-Value client-side storage with JSON serialization.
   - Storage keys:
     - `trivenaProducts`: Array of product catalog objects.
     - `trivenaSelling`: Array of sales and transaction records.
     - `trivenaExpenseRows`: Array of business operating expenses.
     - `trivenaInvoiceRecords`: Array of supplier invoices.
     - `trivenaInventory`: Stock counts and alerts.
     - `trivena_exhibitions`: Exhibition events and stall records.
     - `trivenaUsers` & `trivenaSecurity`: User credentials and security flags.
2. **Planned / Configured Database:** **Supabase PostgreSQL**
   - Technology: PostgreSQL relational database hosted on Supabase Cloud.
   - Defined in [supabase/migrations/001_initial_schema.sql](file:///d:/Trivena/trivena_admin_consol/supabase/migrations/001_initial_schema.sql#L1-L177).

### Database Connection Configuration
- Client initialization located in [src/config/supabase.ts#L1-L16](file:///d:/Trivena/trivena_admin_consol/src/config/supabase.ts#L1-L16):
  ```typescript
  import { createClient } from '@supabase/supabase-js';
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  export const supabase = createClient(supabaseUrl, supabaseAnonKey);
  ```
- Environment template provided in [.env.example](file:///d:/Trivena/trivena_admin_consol/.env.example#L1-L3).

### ORM or Database Client
- **Prisma, Drizzle, TypeORM, Sequelize, Mongoose:** **EXPLICITLY NOT FOUND / NOT PRESENT**.
- Database Client: **`@supabase/supabase-js` (`^2.119.0`)** (a PostgREST query builder wrapper).

### Database Schema, Tables, and Models
The relational schema defined in [supabase/migrations/001_initial_schema.sql](file:///d:/Trivena/trivena_admin_consol/supabase/migrations/001_initial_schema.sql) defines **10 tables**:
1. `profiles`: User accounts, roles (`role IN ('admin', 'manager', 'staff')`), timestamps.
2. `master_defaults`: System default configurations (brand code, prefixes, default margins, low stock alerts).
3. `master_patterns`: Design patterns (e.g., Bandhani, Banarasi, Zari).
4. `master_colors`: Color master list.
5. `master_product_types`: Product categorization master.
6. `master_vendors`: Supplier list with GSTIN, contact, and address.
7. `products`: Saree inventory items, purchase costs, tag prices, QR/barcodes.
8. `selling_records`: Completed customer sales, sale prices, realized profit/margins.
9. `expense_records`: Operational expenses, categories, payment accounts.
10. `invoices`: Supplier invoices, bill totals, OCR image links.

### Relationships Between Entities
- `products.product_type_id` $\rightarrow$ `master_product_types.id`
- `products.pattern_id` $\rightarrow$ `master_patterns(id)`
- `products.color_id` $\rightarrow$ `master_colors(id)`
- `products.vendor_id` $\rightarrow$ `master_vendors(id)`
- `selling_records.product_id` $\rightarrow$ `products(id)`
- `invoices.vendor_id` $\rightarrow$ `master_vendors(id)`
- `profiles.id` $\rightarrow$ `auth.users(id)` (`ON DELETE CASCADE`)

### Migration Tools
- Supabase SQL Migration scripts located under [supabase/migrations/](file:///d:/Trivena/trivena_admin_consol/supabase/migrations/).

---

## 4. AUTHENTICATION AND SECURITY

### Login and Registration Implementation
- **Active Runtime Application:**
  - Implementation: Imperative HTML form in modal `#loginModal` triggered by `checkAuth()` and `doLogin()` ([index.html#L4807-L4835](file:///d:/Trivena/trivena_admin_consol/index.html#L4807-L4835)).
  - Mechanism: Matches user input against hardcoded default admin username (`trivenaadmin`) and accounts saved in `localStorage.trivenaUsers`.
  - Session Storage: Key `trivena_auth_session` containing a JSON object `{ user: '...', role: 'Owner', timestamp: ... }`.
  - Registration: Admin user management interface under System Settings allows creating staff usernames.
- **Dormant React Application:**
  - Supabase Auth SDK integration in [src/contexts/AuthContext.tsx](file:///d:/Trivena/trivena_admin_consol/src/contexts/) using `supabase.auth.signInWithPassword()` and `supabase.auth.onAuthStateChange()`.

### Authentication Method
- Active: **Client-Side Mock Session Token (localStorage)**.
- Dormant: **JWT Bearer Token** managed by Supabase Auth service.
- OAuth (Google, GitHub, Apple), SAML, WebAuthn: **Not Found / Not Present**.

### Role-Based Access Control (RBAC)
- **Active App:** Simulated UI access levels (`Owner`, `Manager`, `Staff`) enforced solely by hiding/showing HTML DOM elements in JavaScript ([index.html#L5100-L5150](file:///d:/Trivena/trivena_admin_consol/index.html#L5100-L5150)).
- **Dormant Codebase:** PostgreSQL **Row Level Security (RLS)** policies defined in [001_initial_schema.sql#L131-L177](file:///d:/Trivena/trivena_admin_consol/supabase/migrations/001_initial_schema.sql#L131-L177) utilizing `auth.uid() = user_id`.

### Password Hashing
- **Active App:** **None / Plaintext**. Password strings are compared directly in memory against `localStorage` values without hashing.
- **Dormant App:** Handled externally by Supabase Auth service (using server-side bcrypt/Argon2).
- `bcryptjs`, `argon2`, `crypto-js`: **Not Found / Not Present**.

### Protected Routes
- **Active App:** Single-page view guard. If `trivena_auth_session` is missing or expired, `checkAuth()` forcefully shows `#loginModal` and hides main container `#appRoot` ([index.html#L4815-L4825](file:///d:/Trivena/trivena_admin_consol/index.html#L4815-L4825)).

### Environment Variables & Secret Management
- Build-time environment file template: [.env.example](file:///d:/Trivena/trivena_admin_consol/.env.example).
- Variables exposed to client: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Loaded via Vite standard `import.meta.env`.

---

## 5. THIRD-PARTY SERVICES AND INTEGRATIONS

| Service Category | Provider / Library | Status | Details / Location |
| :--- | :--- | :--- | :--- |
| **Payment Gateways** | None (Stripe, Razorpay, Paytm) | **Not Found** | No payment gateway SDK or API integration found in source code. |
| **Email Services** | None (SendGrid, SES, Resend) | **Not Found** | No transactional email service integrated. |
| **SMS / WhatsApp** | None (Twilio, Gupshup, Meta API) | **Not Found** | No SMS or WhatsApp messaging APIs integrated. |
| **Cloud Storage** | None (S3, GCS, Cloudinary) | **Not Found** | Product images and scans stored locally as Base64 strings. |
| **Maps / Location** | None (Google Maps, Mapbox) | **Not Found** | No geospatial or mapping APIs integrated. |
| **AI / Machine Learning** | **Tesseract.js OCR engine** | **Actively Used** | Client-side WASM OCR loaded via CDN ([index.html#L13](file:///d:/Trivena/trivena_admin_consol/index.html#L13)). No external AI API keys used. |
| **Document Processing** | **Mozilla PDF.js** | **Actively Used** | Client-side PDF rasterization loaded via CDN ([index.html#L14](file:///d:/Trivena/trivena_admin_consol/index.html#L14)). |
| **Spreadsheet Engine** | **SheetJS (xlsx)** | **Actively Used** | Client-side Excel reading/writing loaded via CDN ([index.html#L12](file:///d:/Trivena/trivena_admin_consol/index.html#L12)). |
| **Cloud Database / BaaS**| **Supabase Cloud** | **Configured** | Configured in [src/config/supabase.ts](file:///d:/Trivena/trivena_admin_consol/src/config/supabase.ts) and `.env.example`. |
| **Web Fonts** | **Google Fonts (Inter)** | **Actively Used** | Preconnected and loaded in [index.html#L4-L6](file:///d:/Trivena/trivena_admin_consol/index.html#L4-L6). |
| **Analytics Tracking** | None (GA4, Mixpanel, PostHog) | **Not Found** | No analytics tracking scripts found in code. |

---

## 6. PROJECT ARCHITECTURE

### Overall Architecture & Data Flow
- **Active Runtime Architecture:** A **Client-Side Heavy, Zero-Backend Single Page Application**. All state, domain logic, OCR parsing, file exports, and UI rendering execute directly within the browser thread. State is synchronized to `localStorage` via JSON serialization.
- **Frontend-to-Backend Communication:**
  - Active runtime has **zero network communication** with any server.
  - The dormant React architecture uses the `@supabase/supabase-js` client communicating via HTTPS to Supabase PostgREST endpoints.
- **Folder and Directory Structure:**
  - `index.html`: The monolithic active runtime application (1.31 MB).
  - `src/`: Complete React 19 + TypeScript application codebase (dormant).
    - `components/`: Modular UI components (`Sidebar`, `Header`, `ProductList`, `ProductForm`, `MasterData`, `SareeTagGenerator`, `AnalyticsDashboard`, `ExhibitionManager`).
    - `config/`: Supabase client initialization ([supabase.ts](file:///d:/Trivena/trivena_admin_consol/src/config/supabase.ts)).
    - `contexts/`: React state contexts (e.g., `AuthContext.tsx`).
    - `types/`: TypeScript type declarations (`database.ts`, `index.ts`).
  - `supabase/migrations/`: PostgreSQL DDL schemas (`001_initial_schema.sql`).
  - `tests/`: Business calculation verification engine (`calculations.js`, `run-tests.mjs`).
  - `dist/`: Generated build output from Vite.
  - `package.json` & `vite.config.ts`: Modern build configuration files.

---

## 7. DEVELOPMENT AND DEPLOYMENT TOOLS

- **Build Tool:** **Vite (`v8.3.6`)**
  - Plugins: `@vitejs/plugin-react` (`^5.0.0`), `@tailwindcss/vite` (`^4.3.5`).
  - Configuration file: [vite.config.ts](file:///d:/Trivena/trivena_admin_consol/vite.config.ts).
- **Package Manager:** **npm**
  - Lockfile: [package-lock.json](file:///d:/Trivena/trivena_admin_consol/package-lock.json) (`lockfileVersion: 3`).
- **Development Server:** **Vite Dev Server**
  - Running on `http://localhost:5173/` (actively served during development).
- **Available npm Scripts:** Defined in [package.json#L6-L10](file:///d:/Trivena/trivena_admin_consol/package.json#L6-L10):
  - `npm run dev`: Invokes `vite` to start local HMR development server.
  - `npm run build`: Invokes `tsc -b && vite build` to compile TypeScript and generate production assets.
  - `npm run preview`: Invokes `vite preview` to serve the production build locally.
  - `npm run test`: Invokes `node tests/run-tests.mjs` to execute unit tests.
- **Testing Framework:** **Custom Node.js ES Module Test Runner**
  - Implemented in [tests/run-tests.mjs](file:///d:/Trivena/trivena_admin_consol/tests/run-tests.mjs#L1-L75) using native Node.js assertion library (`import assert from 'node:assert'`).
  - Tests 14 distinct business calculations from [tests/calculations.js](file:///d:/Trivena/trivena_admin_consol/tests/calculations.js) (landing costs, margin formulas, GST calculations).
- **Linting & Code Formatting:** **Not Found / Not Present**.
  - No `.eslintrc`, `eslint.config.js`, or `.prettierrc` configuration files exist in the repository.
- **Deployment Platform Configuration:** **Not Found / Not Configured**.
- **Containerization & CI/CD:** **Not Found / Not Configured**.

---

## 8. TECHNOLOGY STACK SUMMARY

| Category | Technology Used | Version | Evidence |
| :--- | :--- | :--- | :--- |
| **Frontend (Active Runtime)** | Vanilla JavaScript / HTML5 / CSS3 | Modern ES6+ / HTML5 | [index.html#L1-L16313](file:///d:/Trivena/trivena_admin_consol/index.html#L1-L16313) |
| **Frontend (Dormant React)** | React / React DOM | `^19.3.1` | [package.json#L12-L13](file:///d:/Trivena/trivena_admin_consol/package.json#L12-L13), [src/main.tsx](file:///d:/Trivena/trivena_admin_consol/src/main.tsx#L1-L10) |
| **Backend** | None (Serverless Client-Side Architecture) | N/A | No Node/Express/Django server files found |
| **Programming Language (Active)** | JavaScript | ES6+ | [index.html](file:///d:/Trivena/trivena_admin_consol/index.html), [tests/calculations.js](file:///d:/Trivena/trivena_admin_consol/tests/calculations.js) |
| **Programming Language (Tooling/Dormant)**| TypeScript | `~7.0.2` | [package.json#L26](file:///d:/Trivena/trivena_admin_consol/package.json#L26), [tsconfig.json](file:///d:/Trivena/trivena_admin_consol/tsconfig.json#L1-L25) |
| **UI Framework (Active)** | Custom Luxury Design Tokens | Native CSS | [index.html#L607-L640](file:///d:/Trivena/trivena_admin_consol/index.html#L607-L640) (`:root` variables) |
| **CSS Framework (Dormant)**| Tailwind CSS | `^4.3.5` | [package.json#L24](file:///d:/Trivena/trivena_admin_consol/package.json#L24), [vite.config.ts#L7](file:///d:/Trivena/trivena_admin_consol/vite.config.ts#L7), [src/index.css#L1](file:///d:/Trivena/trivena_admin_consol/src/index.css#L1) |
| **Database (Active Runtime)**| Browser Web Storage (`localStorage`) | HTML5 Spec | [index.html#L5390-L5450](file:///d:/Trivena/trivena_admin_consol/index.html#L5390-L5450) |
| **Database (Dormant / Cloud)**| Supabase PostgreSQL | PostgreSQL 15+ | [supabase/migrations/001_initial_schema.sql](file:///d:/Trivena/trivena_admin_consol/supabase/migrations/001_initial_schema.sql#L1-L177) |
| **ORM** | None (PostgREST Client Query Builder) | `^2.119.0` | `@supabase/supabase-js` in [package.json#L17](file:///d:/Trivena/trivena_admin_consol/package.json#L17) |
| **API Architecture** | Direct BaaS REST (PostgREST) / None | N/A | [src/config/supabase.ts](file:///d:/Trivena/trivena_admin_consol/src/config/supabase.ts#L1-L16) |
| **Authentication (Active)** | Local Storage Session Token | Custom Mock | [index.html#L4807-L4835](file:///d:/Trivena/trivena_admin_consol/index.html#L4807-L4835) (`trivena_auth_session`) |
| **Authentication (Dormant)**| Supabase Auth (JWT) | `^2.119.0` | [src/contexts/AuthContext.tsx](file:///d:/Trivena/trivena_admin_consol/src/contexts/) |
| **State Management (Active)**| In-Memory Arrays + `localStorage` | Native JS | [index.html#L5390-L5450](file:///d:/Trivena/trivena_admin_consol/index.html#L5390-L5450) |
| **Routing (Active)** | DOM Visibility Switcher (`go(page)`) | Native JS | [index.html#L5454-L5550](file:///d:/Trivena/trivena_admin_consol/index.html#L5454-L5550) |
| **Icons (Active)** | Inline SVG Vector Elements | SVG 1.1 | Embedded directly in [index.html](file:///d:/Trivena/trivena_admin_consol/index.html) |
| **Icons (Dormant)** | Lucide React | `^1.73.0` | [package.json#L14](file:///d:/Trivena/trivena_admin_consol/package.json#L14), [src/components/Sidebar.tsx](file:///d:/Trivena/trivena_admin_consol/src/components/Sidebar.tsx) |
| **Charts (Active)** | Trigonometric SVG Path Generator | Custom JS | [index.html#L5735-L5850](file:///d:/Trivena/trivena_admin_consol/index.html#L5735-L5850) (`describeArc`) |
| **Charts (Dormant)** | Recharts | `^3.10.1` | [package.json#L16](file:///d:/Trivena/trivena_admin_consol/package.json#L16), [src/components/AnalyticsDashboard.tsx](file:///d:/Trivena/trivena_admin_consol/src/components/AnalyticsDashboard.tsx) |
| **Spreadsheet Parsing** | SheetJS (xlsx) | `0.18.5` | CDN in [index.html#L12](file:///d:/Trivena/trivena_admin_consol/index.html#L12) & usage in [L8722-L8735](file:///d:/Trivena/trivena_admin_consol/index.html#L8722-L8735) |
| **OCR Text Extraction** | Tesseract.js | `5.x` | CDN in [index.html#L13](file:///d:/Trivena/trivena_admin_consol/index.html#L13) & usage in [L9784-L9905](file:///d:/Trivena/trivena_admin_consol/index.html#L9784-L9905) |
| **PDF Rendering** | Mozilla PDF.js | `3.11.174` | CDN in [index.html#L14](file:///d:/Trivena/trivena_admin_consol/index.html#L14) & worker in [L602](file:///d:/Trivena/trivena_admin_consol/index.html#L602) |
| **Build Tool** | Vite | `^8.3.6` | [package.json#L23](file:///d:/Trivena/trivena_admin_consol/package.json#L23), [vite.config.ts](file:///d:/Trivena/trivena_admin_consol/vite.config.ts) |
| **Package Manager** | npm | v10+ (lockfile v3) | [package-lock.json](file:///d:/Trivena/trivena_admin_consol/package-lock.json) |
| **Testing Engine** | Node.js Test Script (`node:assert`) | Node v20+ / ES Modules | [package.json#L9](file:///d:/Trivena/trivena_admin_consol/package.json#L9), [tests/run-tests.mjs](file:///d:/Trivena/trivena_admin_consol/tests/run-tests.mjs) |

---

## 9. FILE-LEVEL EVIDENCE

### 1. SheetJS (`xlsx`)
- **File Path:** [index.html](file:///d:/Trivena/trivena_admin_consol/index.html)
- **Line Numbers:** Line 12 (CDN link), Lines 8722–8735, Lines 9201–9208, Lines 11728–11767.
- **Reason for Identification:** Generates Excel files (`XLSX.writeFile(wb, 'Trivena_Product_Register.xlsx')`) and parses imported bulk saree inventory spreadsheets (`XLSX.read(e.target.result)`).
- **Installed vs. Actually Used:** **Actually Used** via CDN script in the active application.

### 2. Tesseract.js
- **File Path:** [index.html](file:///d:/Trivena/trivena_admin_consol/index.html)
- **Line Numbers:** Line 13 (CDN link), Lines 9784–9905.
- **Reason for Identification:** Performs optical character recognition on scanned supplier invoice images (`await Tesseract.recognize(source, 'eng')`) to extract invoice numbers, dates, and amounts.
- **Installed vs. Actually Used:** **Actually Used** via CDN script in the active application.

### 3. Mozilla PDF.js
- **File Path:** [index.html](file:///d:/Trivena/trivena_admin_consol/index.html)
- **Line Numbers:** Line 14 (CDN link), Line 602 (`pdfjsLib.GlobalWorkerOptions.workerSrc`), Lines 9801–9810.
- **Reason for Identification:** Rasterizes multi-page PDF invoices into HTML5 canvas bitmap contexts so that Tesseract.js can perform OCR on PDF documents.
- **Installed vs. Actually Used:** **Actually Used** via CDN script in the active application.

### 4. React 19 & React DOM
- **File Path:** [package.json](file:///d:/Trivena/trivena_admin_consol/package.json#L12-L13), [src/main.tsx](file:///d:/Trivena/trivena_admin_consol/src/main.tsx#L1-L10), [src/App.tsx](file:///d:/Trivena/trivena_admin_consol/src/App.tsx#L1-L120).
- **Reason for Identification:** Declared as core dependencies; instantiated in `src/main.tsx` (`createRoot(document.getElementById('root')!)`).
- **Installed vs. Actually Used:** **Installed but Unused at Runtime** (because `index.html` does not load `/src/main.tsx` and lacks `<div id="root"></div>`).

### 5. Tailwind CSS v4 & @tailwindcss/vite
- **File Path:** [package.json](file:///d:/Trivena/trivena_admin_consol/package.json#L24-L25), [vite.config.ts](file:///d:/Trivena/trivena_admin_consol/vite.config.ts#L7), [src/index.css](file:///d:/Trivena/trivena_admin_consol/src/index.css#L1).
- **Reason for Identification:** Configured as a Vite build plugin and imported into `src/index.css`.
- **Installed vs. Actually Used:** **Installed but Unused at Runtime** (active runtime uses custom CSS classes in `index.html`).

### 6. Lucide React
- **File Path:** [package.json](file:///d:/Trivena/trivena_admin_consol/package.json#L14), [src/components/Sidebar.tsx](file:///d:/Trivena/trivena_admin_consol/src/components/Sidebar.tsx#L2-L13).
- **Reason for Identification:** Imported in React component files to render SVG icons for navigation.
- **Installed vs. Actually Used:** **Installed but Unused at Runtime** (active application uses raw inline SVG).

### 7. Recharts
- **File Path:** [package.json](file:///d:/Trivena/trivena_admin_consol/package.json#L16), [src/components/AnalyticsDashboard.tsx](file:///d:/Trivena/trivena_admin_consol/src/components/AnalyticsDashboard.tsx).
- **Reason for Identification:** Imported in React analytics dashboard for rendering bar and line charts.
- **Installed vs. Actually Used:** **Installed but Unused at Runtime** (active application uses custom SVG geometry `describeArc`).

### 8. Supabase Client (`@supabase/supabase-js`)
- **File Path:** [package.json](file:///d:/Trivena/trivena_admin_consol/package.json#L17), [src/config/supabase.ts](file:///d:/Trivena/trivena_admin_consol/src/config/supabase.ts#L1-L16).
- **Reason for Identification:** Initializes the Supabase client using environment variables.
- **Installed vs. Actually Used:** **Installed but Unused at Runtime** (active runtime persists exclusively to `localStorage`).

### 9. Supabase PostgreSQL Schema
- **File Path:** [supabase/migrations/001_initial_schema.sql](file:///d:/Trivena/trivena_admin_consol/supabase/migrations/001_initial_schema.sql#L1-L177).
- **Reason for Identification:** Contains complete DDL SQL statements creating 10 relational tables, constraints, foreign keys, triggers, and RLS policies.
- **Installed vs. Actually Used:** **Defined Schema (Dormant/Pending Connection)**.

### 10. Node.js Native Assertion Test Suite
- **File Path:** [package.json](file:///d:/Trivena/trivena_admin_consol/package.json#L9), [tests/run-tests.mjs](file:///d:/Trivena/trivena_admin_consol/tests/run-tests.mjs#L1-L75), [tests/calculations.js](file:///d:/Trivena/trivena_admin_consol/tests/calculations.js#L1-L120).
- **Reason for Identification:** Implements automated test assertions (`assert.strictEqual`) validating landing cost, profit margin, GST, and invoice math.
- **Installed vs. Actually Used:** **Actively Used** via `npm run test` (14 passing unit tests).

---

## 10. FINAL TECHNICAL REPORT

### 1. Complete Frontend Technology Stack
- **Active Production Runtime:** Vanilla JavaScript (ES6+), Semantic HTML5, Custom CSS3 Design System with CSS Custom Properties, Google Fonts (`Inter`).
- **Client Libraries (CDN):** SheetJS (`xlsx@0.18.5`), Tesseract.js (`v5`), Mozilla PDF.js (`v3.11.174`).
- **Dormant Codebase:** React 19 (`^19.3.1`), TypeScript (`~7.0.2`), Tailwind CSS v4 (`^4.3.5`), Lucide React (`^1.73.0`), Recharts (`^3.10.1`), `clsx` (`^2.1.1`), `tailwind-merge` (`^3.5.4`).

### 2. Complete Backend Technology Stack
- **Dedicated Server:** **None**. There is no Node.js Express, NestJS, Python, or Java server backend.
- **Target Backend Architecture:** Serverless Backend-as-a-Service (BaaS) via **Supabase Cloud** (PostgREST API over HTTPS + WebSocket Realtime).

### 3. Database Technology
- **Active Runtime Database:** Client-side **Browser `localStorage`** (Key-Value storage holding JSON serialized arrays: `trivenaProducts`, `trivenaSelling`, `trivenaExpenseRows`, `trivenaInvoiceRecords`, `trivenaInventory`, `trivena_exhibitions`).
- **Target Cloud Database:** **PostgreSQL** hosted on Supabase, structured into 10 relational tables (`profiles`, `master_defaults`, `master_patterns`, `master_colors`, `master_product_types`, `master_vendors`, `products`, `selling_records`, `expense_records`, `invoices`).

### 4. Authentication and Security Stack
- **Active Runtime Authentication:** Client-side mock session authentication stored in `localStorage` under key `trivena_auth_session` with plain-text credential matching against default user `trivenaadmin` and local user records.
- **Target Security Stack:** Supabase Auth (JWT Bearer tokens, secure server-side Argon2/bcrypt password hashing) combined with PostgreSQL Row Level Security (RLS) policies.

### 5. Third-Party Integrations
- **Active Integrations:**
  - JSDelivr & Cloudflare CDNs for SheetJS (`xlsx`), Tesseract.js, and PDF.js.
  - Google Fonts CDN for the `Inter` font family.
- **Target Integrations:**
  - Supabase Cloud Infrastructure (`.supabase.co`).
- **Absent Integrations:** Payment gateways (Razorpay, Stripe), SMS/WhatsApp APIs (Twilio, Gupshup), Cloud Storage (S3, Cloudinary), and Analytics tracking (Google Analytics, Mixpanel) are completely absent.

### 6. Complete Application Architecture
The architecture is currently a **Monolithic Single-Page Application (SPA) with Local Client Storage**. When Vite serves the project, it serves [index.html](file:///d:/Trivena/trivena_admin_consol/index.html) as a standalone HTML file containing all styles, scripts, and views. There is no separation of concerns between backend and frontend at runtime; business calculations, DOM manipulation, state persistence, OCR processing, and reporting occur on the client machine.

### 7. Technologies Installed but Unused
The following dependencies declared in [package.json](file:///d:/Trivena/trivena_admin_consol/package.json) are installed in `node_modules` and implemented in `src/`, but are **completely unused by the active application (`index.html`)**:
1. `react` & `react-dom` (`^19.3.1`)
2. `lucide-react` (`^1.73.0`)
3. `recharts` (`^3.10.1`)
4. `@supabase/supabase-js` (`^2.119.0`)
5. `tailwindcss` & `@tailwindcss/vite` (`^4.3.5`)
6. `clsx` (`^2.1.1`) & `tailwind-merge` (`^3.5.4`)
7. `typescript` (`~7.0.2`)

### 8. Missing Backend Components
To operate as an enterprise-grade multi-user business management system, the following backend components are currently missing:
1. **Centralized Relational Database Server:** Currently, data exists only in an individual browser's `localStorage`. If a user clears browser cache, switches browsers, or opens the app on another computer or phone, no data is shared or retained.
2. **True User Authentication & Credential Hashing:** Passwords are verified in cleartext in client-side JavaScript.
3. **Secure API Gateway & Data Validation:** There is no server-side endpoint verifying payload schema integrity, data consistency, or business rules before writes occur.
4. **Cloud Media Storage (S3 / Supabase Storage):** Product photos and invoice scans are converted to Base64 strings, which quickly exceeds the standard 5 MB to 10 MB browser `localStorage` quota.

### 9. Potential Technical Risks & Architectural Issues
1. **Storage Quota Depletion (`QUOTA_EXCEEDED_ERR`):** Browser `localStorage` is strictly capped at approximately 5 MB to 10 MB per origin. Storing product photos and invoice scans as Base64 strings will rapidly hit this limit, causing subsequent data saves to fail silently or throw unhandled exceptions.
2. **Data Isolation & Loss Risk:** Because data resides exclusively on the client machine in `localStorage`, there is no automatic backup, no multi-device synchronization, and any clearing of browser history or site data permanently deletes all business inventory and sales records.
3. **Monolithic Maintenance Overhead:** [index.html](file:///d:/Trivena/trivena_admin_consol/index.html) has grown to 16,313 lines (1.31 MB). Maintaining and debugging UI layouts, event handlers, and data flows inside a single 16,000-line file significantly increases regression risk.
4. **Codebase Bifurcation (Technical Debt):** Having a full modern React 19 / TypeScript application sitting dormant in `src/` while development continues inside `index.html` creates confusion regarding the true source of truth.

### 10. Recommended Improvements for Production Readiness
1. **Unify the Codebase Strategy:**
   - **Path A (Transition to React + Supabase):** Connect `src/main.tsx` to `index.html` by adding `<div id="root"></div>` and `<script type="module" src="/src/main.tsx"></script>`, porting any active features from `index.html` into the React components, and connecting the Supabase database.
   - **Path B (Commit to Monolithic Static SPA):** If keeping the Vanilla JS architecture is intentional, clean up `package.json` by removing React, Tailwind, and Recharts dependencies to avoid build confusion and dependency bloat.
2. **Migrate from `localStorage` to Supabase Cloud Database:**
   - Execute the SQL migration [supabase/migrations/001_initial_schema.sql](file:///d:/Trivena/trivena_admin_consol/supabase/migrations/001_initial_schema.sql) on a live Supabase project.
   - Replace `localStorage.setItem()` calls with Supabase PostgREST client queries (`await supabase.from('products').insert(...)`).
3. **Adopt Cloud Blob Storage for Photos and Invoices:**
   - Configure a Supabase Storage bucket (`saree-images`, `invoice-scans`) so that uploaded images store secure public or signed HTTPS URLs rather than multi-megabyte Base64 strings in storage.
4. **Implement Production CI/CD & Automated Testing:**
   - Integrate the existing unit test suite ([tests/run-tests.mjs](file:///d:/Trivena/trivena_admin_consol/tests/run-tests.mjs)) into a GitHub Actions CI pipeline to verify business math on every commit.
