# TRIVENA Admin Console — Frontend Security Guide

## Table of Contents
- [1. Security Model & Trust Boundaries](#1-security-model--trust-boundaries)
- [2. Credential Isolation & Secret Management](#2-credential-isolation--secret-management)
- [3. Authentication & Session Security](#3-authentication--session-security)
- [4. Role-Based Access Control (RBAC)](#4-role-based-access-control-rbac)
- [5. Cross-Site Scripting (XSS) Prevention](#5-cross-site-scripting-xss-prevention)
- [6. Input Sanitization & Validation](#6-input-sanitization--validation)
- [7. Secure API Communication (CSRF & CORS)](#7-secure-api-communication-csrf--cors)
- [8. Sensitive Data & Offline Storage Protection](#8-sensitive-data--offline-storage-protection)
- [9. Frontend Security Limitations & Backend Reliance](#9-frontend-security-limitations--backend-reliance)

---

## 1. Security Model & Trust Boundaries

The TRIVENA Admin Console follows strict client-server separation of concerns. While the client-side code enforces input validation, route gating, and credential isolation, **the frontend is considered an untrusted execution environment**. True data protection and commercial authorization are ultimately enforced on the server and AWS IAM levels.

```mermaid
graph TD
    subgraph UntrustedZone [Untrusted Browser Client]
        Browser[User Browser / React Bundle]
        ClientValidation[Client Form Validation]
        UIRoutes[UI Protected Routes & RBAC]
    end

    subgraph TrustBoundary [Trust Boundary: HTTPS / Network Layer]
        Proxy[/api/dynamo/* Gateway]
    end

    subgraph TrustedZone [Trusted Server & Cloud Infrastructure]
        Server[dynamoBackend.ts Server / Node]
        AWSIAM[AWS IAM Policy & Least Privilege]
        DynamoDB[(AWS DynamoDB: trivena_master)]
        Supabase[(Supabase Auth Engine)]
    end

    Browser -->|API Calls (No AWS Keys)| Proxy
    Proxy --> Server
    Server -->|IAM Role / SDK v3| DynamoDB
    Browser -.->|Session Verification| Supabase
```

---

## 2. Credential Isolation & Secret Management

A critical security principle implemented in TRIVENA is **zero AWS credential leakage**:

1. **Vite Variable Filtering**:
   - Only environment variables explicitly prefixed with `VITE_` (e.g., `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) are bundled into client-side JavaScript.
   - Core AWS credentials (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `DYNAMODB_TABLE_NAME`) lack the `VITE_` prefix and are strictly parsed on the backend in `src/server/dynamoBackend.ts` and `src/config/dynamodb.ts`.
2. **Bundle Inspection Verification**:
   - Production builds (`npm run build`) produce client bundles in `dist/` with **zero occurrences** of AWS secret credentials or administrative keys.

---

## 3. Authentication & Session Security

- **Provider**: Supabase Auth via [src/contexts/AuthContext.tsx](file:///D:/Trivena/trivena_admin_consol/src/contexts/AuthContext.tsx)
- **Authentication Method**: Passwordless Email One-Time Password (OTP) / Magic Link.
- **Session Tokens**: JWT access tokens are managed by the Supabase client SDK and stored in secure browser storage (`localStorage` / cookies) with automatic rotation.
- **Session Termination**: Calling `signOut()` purges stored tokens from browser memory and broadcasts an event to close open authenticated tabs.
- **Offline Safety Fallback**: When running unconfigured locally, the application locks down write access to local browser caches and flags the session with a visible `Local DB` indicator.

---

## 4. Role-Based Access Control (RBAC)

The frontend renders views and actions conditioned on user role:

| Module / Action | Owner / Admin | Manager / Staff | Viewer |
|---|:---:|:---:|:---:|
| View Dashboard KPIs | Full | Full | Read-Only |
| Inward Saree Registration | Yes | Yes | No |
| Bulk Saree Excel Import | Yes | Yes | No |
| Saree Record Deletion | Yes | Admin Only | No |
| Process Sale / Billing | Yes | Yes | No |
| Log Operational Expenses | Yes | Yes | No |
| Modify Store Margin Defaults | Yes | No | No |
| User Management & Settings | Yes | No | No |
| Export JSON Ledger Backup | Yes | No | No |

---

## 5. Cross-Site Scripting (XSS) Prevention

1. **JSX Contextual Escaping**: All dynamic strings rendered in JSX (e.g., customer names, vendor names, saree codes) are automatically escaped by React's rendering pipeline.
2. **No Raw HTML Ingestion**: The codebase strictly avoids `dangerouslySetInnerHTML` on untrusted user-supplied inputs or supplier bill descriptions.
3. **OCR Text Sanitization**: Output extracted via `tesseract.js` in the Invoice module undergoes regex cleansing before binding to form state.

---

## 6. Input Sanitization & Validation

1. **String Normalization**: Product codes are automatically uppercase-trimmed (`code.trim().toUpperCase()`) to avoid whitespace pollution and duplicate key collisions.
2. **Numeric Type Guarding**: Prices and percentages are parsed through `Number() || 0`, guarding against `NaN` propagation or SQL/NoSQL injection payloads.
3. **Strict Phone & GSTIN Regex**: Indian GSTIN (15 chars) and mobile numbers (10 digits) are validated against exact government formats.

---

## 7. Secure API Communication

All communication with the backend router enforces:
- **`Content-Type: application/json`**: Prevents browser MIME-type sniffing vulnerabilities.
- **CORS Protection**: The backend accepts requests exclusively from the designated host origin.
- **No Path Traversal**: Endpoints check explicit path prefixes (`/api/dynamo/*`) and reject dynamic file path arguments.

---

## 8. Sensitive Data & Offline Storage Protection

- **Local Storage Scoping**: Data stored in `localStorage` or `IndexedDB` is scoped to the browser domain and origin.
- **No Plaintext Passwords**: User passwords or PINs are not persisted in plaintext in browser caches; only cryptographic session tokens or hash references are kept.
- **Single-Table Partitioning**: In DynamoDB, records enforce `PK = USER#<id>`, preventing any authenticated user from reading another store's inventory.

---

## 9. Frontend Security Limitations & Backend Reliance

> [!IMPORTANT]
> Client-side security checks (such as hiding buttons or redirecting routes) provide user experience guardrails, but cannot prevent determined attackers from tampering with client memory or dev tools.
>
> High-risk operations (such as sale double-booking, bulk record deletion, and rate modifications) must always be authenticated and validated on the backend API and database layer before committing to the database.
