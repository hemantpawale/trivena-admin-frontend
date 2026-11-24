# TRIVENA Admin Console — Authentication & Authorization

## Table of Contents
- [1. Authentication Architecture Overview](#1-authentication-architecture-overview)
- [2. Identity & Database Decoupling](#2-identity--database-decoupling)
- [3. Supabase Auth Configuration](#3-supabase-auth-configuration)
- [4. Client Authentication Implementation (`AuthContext.tsx`)](#4-client-authentication-implementation)
- [5. Passwordless OTP & Magic Link Flow](#5-passwordless-otp--magic-link-flow)
- [6. Offline & Local DB Fallback Mode](#6-offline--local-db-fallback-mode)
- [7. Role-Based Access Control (RBAC)](#7-role-based-access-control-rbac)
- [8. Session Lifecycle & Token Management](#8-session-lifecycle--token-management)
- [9. Security Considerations & Production Hardening](#9-security-considerations--production-hardening)

---

## 1. Authentication Architecture Overview

The TRIVENA Admin Console utilizes a dual-tier security architecture that decouples user identity management from retail commercial storage:

```mermaid
graph TD
    User([Boutique Operator]) --> AuthUI[Login Portal / Topbar]
    AuthUI --> AuthContext[AuthContext.tsx]
    
    subgraph IdentityProvider [Identity Provider: Supabase Auth]
        AuthContext -->|signInWithOtp / getSession| SupaAuth[Supabase Auth Service]
        SupaAuth -->|Signed JWT Access Token| AuthContext
    end
    
    subgraph DataAuthorization [Multi-Tenant Data Authorization]
        AuthContext -->|Injects userId: session.user.id| DataContext[DataContext.tsx]
        DataContext -->|All DynamoDB Queries scoped by USER#userId| DynamoDB[(AWS DynamoDB: trivena_master)]
    end
```

---

## 2. Identity & Database Decoupling

> [!IMPORTANT]
> **Key Migration Detail**:  
> In prior versions of TRIVENA, Supabase provided both authentication and relational PostgreSQL database storage.  
> Following the database migration:
> 1. **Supabase PostgreSQL is NO LONGER USED** for commercial tables (`products`, `sales`, `expenses`, `invoices`).
> 2. **Supabase is retained strictly for Authentication & Identity Management** (user creation, passwordless OTP, and JWT issuance).
> 3. All operational inventory, ledger, and sales records are stored and authorized in **AWS DynamoDB**.

---

## 3. Supabase Auth Configuration

The Supabase client is initialized in [src/config/supabase.ts](file:///D:/Trivena/trivena_admin_consol/src/config/supabase.ts):

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = (): boolean => {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl !== 'https://your-project.supabase.co'
  );
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### Required `.env` Variables
```env
VITE_SUPABASE_URL=https://xyzcompany.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 4. Client Authentication Implementation

The application exposes authentication state and actions through the `useAuth()` hook in [src/contexts/AuthContext.tsx](file:///D:/Trivena/trivena_admin_consol/src/contexts/AuthContext.tsx):

### Context Interface
```typescript
interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'staff';
  created_at: string;
}
```

---

## 5. Passwordless OTP & Magic Link Flow

TRIVENA adopts passwordless authentication to protect against credential stuffing, weak staff passwords, and retail counter password leaks:

```mermaid
sequenceDiagram
    participant Cashier as Store Operator
    participant Client as Web App (AuthContext)
    participant Supa as Supabase Auth
    participant Email as Operator Mailbox

    Cashier->>Client: Enters admin@trivena.com
    Client->>Supa: signInWithOtp({ email })
    Supa->>Email: Dispatches 6-digit OTP / Magic Link
    Cashier->>Client: Enters OTP code
    Client->>Supa: verifyOtp({ email, token })
    Supa-->>Client: Returns JWT Session & User Metadata
    Client->>Client: setUser(profile) & onAuthStateChange
    Client-->>Cashier: Grants access to Dashboard
```

---

## 6. Offline & Local DB Fallback Mode

To guarantee uninterrupted store operations during internet disruptions or when deployed without cloud credentials, TRIVENA includes an automatic fallback:

```typescript
const DEMO_USER: UserProfile = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'admin@trivena.com',
  full_name: 'TRIVENA Administrator',
  role: 'admin',
  created_at: new Date().toISOString(),
};
```

When `isSupabaseConfigured() === false`:
- The application automatically initializes the session with `DEMO_USER`.
- Displays a `Local DB` badge in the Topbar.
- Binds all local storage and DynamoDB items to the demo tenant ID (`USER#00000000-0000-0000-0000-000000000001`).

---

## 7. Role-Based Access Control (RBAC)

The application supports three distinct user roles:

| Privilege | Administrator (`admin`) | Counter Staff (`staff`) | Auditor (`viewer`) |
|---|:---:|:---:|:---:|
| View Dashboard Analytics | Yes | Yes | Yes |
| Inward Saree Stock | Yes | Yes | No |
| Process Sales & Checkout | Yes | Yes | No |
| Delete Saree / Sale Records | Yes | No | No |
| Modify Store Margin & Defaults | Yes | No | No |
| View System Settings & Users | Yes | No | No |
| Export Complete JSON Ledger | Yes | No | No |

---

## 8. Session Lifecycle & Token Management

1. **Session Boot Check**: On application load, `supabase.auth.getSession()` inspects browser storage.
2. **Automatic Refresh**: The Supabase SDK handles JWT token refreshing silently in the background before expiration.
3. **Multi-Tab Sync**: `supabase.auth.onAuthStateChange` listens for authentication events across browser tabs. Signing out in one tab immediately logs out all other open tabs.
4. **Clean Logout**: Calling `signOut()` clears the session from browser storage and returns the user to the login screen.

---

## 9. Security Considerations & Production Hardening

- **HTTPS Enforcement**: Production environments must enforce TLS 1.3 / HTTPS to prevent token interception.
- **Strict Tenant Partitioning**: The user's authenticated `id` is prepended to all DynamoDB queries (`PK = USER#<id>`), preventing cross-tenant data access.
- **Custom SMTP**: For production deployments, configure a custom branded SMTP provider (e.g., Amazon SES) in Supabase to deliver authentication OTPs reliably.
