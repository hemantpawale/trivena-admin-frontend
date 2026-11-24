# TRIVENA Admin Console — Frontend Setup & Developer Guide

## Table of Contents
- [1. System Prerequisites](#1-system-prerequisites)
- [2. Project Repository Structure](#2-project-repository-structure)
- [3. Environment Variable Configuration](#3-environment-variable-configuration)
- [4. Installation Steps](#4-installation-steps)
- [5. Development Server Workflow](#5-development-server-workflow)
- [6. Production Build & Optimization](#6-production-build--optimization)
- [7. Production Build Preview](#7-production-build-preview)
- [8. Running Automated Verification Tests](#8-running-automated-verification-tests)
- [9. Common Troubleshooting & FAQs](#9-common-troubleshooting--faqs)

---

## 1. System Prerequisites

Before running the TRIVENA Admin Console, ensure your local development workstation meets these minimum requirements:

- **Node.js**: `v18.18.0` or higher (Node.js `v20.x LTS` strongly recommended).
- **Package Manager**: `npm` `v9.x` / `v10.x` (or `pnpm` `v8.x` / `v9.x`).
- **Operating System**: Windows 10/11, macOS Ventura/Sonoma, or modern Linux (Ubuntu 22.04+).
- **Web Browser**: Google Chrome, Microsoft Edge, Brave, or Safari (modern Chromium engine recommended for Web Workers & Tesseract OCR).

---

## 2. Project Repository Structure

```text
trivena_admin_consol/
├── .env                     # Local environment credentials (git-ignored)
├── .env.example             # Template for required environment variables
├── index.html               # Entry HTML shell & Standalone Retail Engine
├── package.json             # Dependencies, scripts, and build metadata
├── tsconfig.json            # TypeScript compiler configuration
├── vite.config.ts           # Vite bundler, proxy & server configuration
│
├── docs/                    # Technical & Architecture Documentation
│   ├── FRONTEND_DOCUMENTATION.md
│   ├── UI_DESIGN_SYSTEM.md
│   ├── COMPONENT_DOCUMENTATION.md
│   ├── PAGE_DOCUMENTATION.md
│   ├── ROUTING_DOCUMENTATION.md
│   ├── STATE_MANAGEMENT.md
│   ├── FRONTEND_API_INTEGRATION.md
│   ├── FORM_VALIDATION.md
│   ├── RESPONSIVE_DESIGN.md
│   ├── FRONTEND_SECURITY.md
│   └── FRONTEND_SETUP_GUIDE.md
│
├── src/                     # React 19 Frontend Source
│   ├── assets/              # Static branding images & icons
│   ├── components/          # Reusable UI & Layout components
│   │   ├── layout/          # AppLayout, Sidebar, Topbar
│   │   └── ui/              # DataTable, KPICard, Modal, ConfirmDialog, PageHeader
│   ├── config/              # Supabase & DynamoDB configuration loaders
│   ├── contexts/            # React Contexts (Auth, Data, Toast)
│   ├── lib/                 # Pricing calculators, Excel parsers, Formatters
│   ├── pages/               # 10 Application Module Pages
│   ├── server/              # Backend DynamoDB API router (Vite dev middleware)
│   ├── services/            # Client HTTP service wrappers
│   └── types/               # Core TypeScript interface definitions
│
└── tests/                   # Verification test scripts
```

---

## 3. Environment Variable Configuration

Create a `.env` file in the project root by copying the template:

```bash
cp .env.example .env
```

### Variable Reference
| Variable Name | Required | Environment | Purpose |
|---|:---:|:---:|---|
| `VITE_SUPABASE_URL` | Optional | Frontend | Supabase project URL for authentication sessions. |
| `VITE_SUPABASE_ANON_KEY` | Optional | Frontend | Supabase public anonymous API key. |
| `AWS_REGION` | **Yes** | Backend Server | AWS data center region (e.g., `ap-south-1` for Mumbai). |
| `AWS_ACCESS_KEY_ID` | **Yes** | Backend Server | IAM programmatic access key for DynamoDB. |
| `AWS_SECRET_ACCESS_KEY` | **Yes** | Backend Server | IAM secret access key for DynamoDB. |
| `DYNAMODB_TABLE_NAME` | **Yes** | Backend Server | Target Single-Table name (default: `trivena_master`). |

> [!NOTE]
> If Supabase credentials are left empty, the application automatically boots into **Local DB / Demo Mode**, allowing full offline usage without locking operators out.

---

## 4. Installation Steps

Install all project dependencies using npm:

```bash
npm install
```

Verify that all packages (React 19, TypeScript, Lucide, Recharts, SheetJS, AWS SDK v3) install cleanly without errors.

---

## 5. Development Server Workflow

To start the Vite live development server with Hot Module Replacement (HMR):

```bash
npm run dev
```

By default, Vite binds to port `5173`:
```text
  VITE v8.3.8  ready in 450 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

Open `http://localhost:5173` in your browser. Any edits made to files in `src/` will instantly hot-reload in the browser.

---

## 6. Production Build & Optimization

To compile and bundle the application for production deployment:

```bash
npm run build
```

This script executes:
1. `tsc -b`: Compiles TypeScript without emitting files to verify zero type errors.
2. `vite build`: Tree-shakes, bundles, and minifies JavaScript, CSS, and assets into the `dist/` directory.

### Build Artifact Output
```text
dist/
├── index.html
└── assets/
    ├── index-[hash].js      # Minified application bundle
    ├── index-[hash].css     # Optimized Tailwind v4 stylesheet
    └── [image-assets]       # Optimized images & SVGs
```

---

## 7. Production Build Preview

To locally preview the production build before shipping to a remote web server or CDN:

```bash
npm run preview
```

Vite serves the pre-built `dist/` folder at `http://localhost:4173`, allowing verification of production bundling, code splitting, and asset loading.

---

## 8. Running Automated Verification Tests

TRIVENA includes an automated validation suite that verifies:
- Dynamic pricing calculations (landing cost, calculated price, profit margins, discounts).
- Single-Table DynamoDB item key generation (`PK`, `SK`, `GSI1`, `GSI2`).
- Excel batch parsing logic.

Execute the test suite using Node:

```bash
node tests/run-tests.mjs
```

**Expected Result**:
```text
✔ 14 passed
✔ 0 failed
```

---

## 9. Common Troubleshooting & FAQs

### Q1: The browser shows "Local DB" instead of "Supabase"?
- **Cause**: The `.env` file either lacks `VITE_SUPABASE_URL` or has placeholder values.
- **Solution**: The application is designed to function offline. If cloud auth is needed, enter valid Supabase project credentials in `.env` and restart the Vite server.

### Q2: Port 5173 is already in use?
- **Cause**: Another node process is holding port 5173.
- **Solution**: Run `npm run dev -- --port 5174` or terminate the running node process via Task Manager or `kill`.

### Q3: Getting `EPERM` on Windows when installing packages?
- **Cause**: File locks held by an active anti-virus or file watcher.
- **Solution**: Stop running dev servers before installing packages, or retry running the command in PowerShell as administrator.

### Q4: DynamoDB calls return 503 Service Unavailable?
- **Cause**: AWS credentials in `.env` are missing, invalid, or blocked by local sandbox restrictions.
- **Solution**: Check `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_REGION` in `.env`.
