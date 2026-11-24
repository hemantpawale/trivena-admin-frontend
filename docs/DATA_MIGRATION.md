# TRIVENA Admin Console — Data Migration Specification (Supabase to AWS DynamoDB)

## Table of Contents
- [1. Migration Scope & Executive Summary](#1-migration-scope--executive-summary)
- [2. Architectural Transition (Relational vs. Single-Table)](#2-architectural-transition)
- [3. Entity Transformation & Key Mapping Rules](#3-entity-transformation--key-mapping-rules)
  - [3.1 Products Table Mapping](#31-products-table-mapping)
  - [3.2 Sales Records Mapping](#32-sales-records-mapping)
  - [3.3 Operational Expenses Mapping](#33-operational-expenses-mapping)
  - [3.4 Supplier Invoices Mapping](#34-supplier-invoices-mapping)
  - [3.5 Master Catalog & Store Defaults Mapping](#35-master-catalog--store-defaults-mapping)
- [4. Migration Scripts & Verification Artifacts](#4-migration-scripts--verification-artifacts)
- [5. Pre-Flight Verification & Audit Results](#5-pre-flight-verification--audit-results)
- [6. Current Migration Status](#6-current-migration-status)
- [7. Production Cutover Execution Plan](#7-production-cutover-execution-plan)
- [8. Rollback & Disaster Recovery Strategy](#8-rollback--disaster-recovery-strategy)

---

## 1. Migration Scope & Executive Summary

This document specifies the technical migration of the TRIVENA Boutique Business Management Platform from its legacy **Supabase PostgreSQL** relational database to an enterprise **AWS DynamoDB Single-Table** architecture (`trivena_master`).

### Core Objectives
1. **Eliminate Relational Joins**: Consolidate disparate SQL tables into a single high-performance partition.
2. **Sub-10ms Latency**: Leverage DynamoDB's key-value query engine for instant barcode lookups and checkout workflows.
3. **Decouple Identity from Data**: Retain Supabase strictly for user authentication while housing 100% of commercial retail records in AWS DynamoDB.
4. **Zero Downtime Cutover**: Support optimistic local caching and batch writes during data import.

---

## 2. Architectural Transition

```mermaid
graph LR
    subgraph LegacyRelational [Legacy Supabase PostgreSQL]
        sql_products[(products)]
        sql_sales[(sales)]
        sql_expenses[(expenses)]
        sql_invoices[(invoices)]
        sql_defaults[(master_defaults)]
        sql_vendors[(vendors)]
        sql_items[(master_items)]
    end

    subgraph TransformationEngine [Migration Mapping Pipeline]
        Extractor[JSON / SQL Extractor]
        KeyMapper[Single-Table Key Transformer]
        GSIBuilder[GSI1 & GSI2 Generator]
        Extractor --> KeyMapper --> GSIBuilder
    end

    subgraph TargetSingleTable [Target: AWS DynamoDB trivena_master]
        DDB[("Single Table: trivena_master
        PK: USER#<uid>
        SK: ENTITY#<id>
        GSI1: Saree Code Lookup
        GSI2: Chronological Sort")]
    end

    LegacyRelational --> Extractor
    GSIBuilder --> DDB
```

---

## 3. Entity Transformation & Key Mapping Rules

### 3.1 Products Table Mapping
- **Source**: `products` table in Supabase.
- **Target Item in DynamoDB**:
  - `PK` $\rightarrow$ `USER#<user_id>`
  - `SK` $\rightarrow$ `PROD#<product_id>`
  - `GSI1PK` $\rightarrow$ `USER#<user_id>`
  - `GSI1SK` $\rightarrow$ `CODE#<code.toUpperCase()>` (e.g., `CODE#TRIS02`)
  - `GSI2PK` $\rightarrow$ `USER#<user_id>#PRODUCT`
  - `GSI2SK` $\rightarrow$ `<created_at>` (ISO timestamp)
  - `entity_type` $\rightarrow$ `"product"`

---

### 3.2 Sales Records Mapping
- **Source**: `sales` / `selling_records` in Supabase.
- **Target Item in DynamoDB**:
  - `PK` $\rightarrow$ `USER#<user_id>`
  - `SK` $\rightarrow$ `SALE#<sale_id>`
  - `GSI1PK` $\rightarrow$ `USER#<user_id>`
  - `GSI1SK` $\rightarrow$ `SALE#<code.toUpperCase()>`
  - `GSI2PK` $\rightarrow$ `USER#<user_id>#SALE`
  - `GSI2SK` $\rightarrow$ `<sale_date>`
  - `entity_type` $\rightarrow$ `"sale"`

---

### 3.3 Operational Expenses Mapping
- **Source**: `expenses` in Supabase.
- **Target Item in DynamoDB**:
  - `PK` $\rightarrow$ `USER#<user_id>`
  - `SK` $\rightarrow$ `EXP#<expense_id>`
  - `GSI2PK` $\rightarrow$ `USER#<user_id>#EXPENSE`
  - `GSI2SK` $\rightarrow$ `<expense_date>`
  - `entity_type` $\rightarrow$ `"expense"`

---

### 3.4 Supplier Invoices Mapping
- **Source**: `invoices` in Supabase.
- **Target Item in DynamoDB**:
  - `PK` $\rightarrow$ `USER#<user_id>`
  - `SK` $\rightarrow$ `INV#<invoice_id>`
  - `GSI2PK` $\rightarrow$ `USER#<user_id>#INVOICE`
  - `GSI2SK` $\rightarrow$ `<invoice_date>`
  - `entity_type` $\rightarrow$ `"invoice"`

---

### 3.5 Master Catalog & Store Defaults Mapping
- **Store Defaults**:
  - `PK: USER#<uid>`, `SK: DEFAULTS`, `entity_type: "defaults"`
- **Saree Types**:
  - `PK: USER#<uid>`, `SK: TYPE#<id>`, `GSI2PK: USER#<uid>#MASTER`, `GSI2SK: TYPE#<name>`
- **Fabric Patterns**:
  - `PK: USER#<uid>`, `SK: PATTERN#<id>`, `GSI2PK: USER#<uid>#MASTER`, `GSI2SK: PATTERN#<name>`
- **Colors**:
  - `PK: USER#<uid>`, `SK: COLOR#<id>`, `GSI2PK: USER#<uid>#MASTER`, `GSI2SK: COLOR#<name>`
- **Vendors**:
  - `PK: USER#<uid>`, `SK: VENDOR#<id>`, `GSI2PK: USER#<uid>#MASTER`, `GSI2SK: VENDOR#<name>`

---

## 4. Migration Scripts & Verification Artifacts

The repository contains automated migration and verification artifacts:

1. **`migration-items-prepared.json`**: Contains 28 fully serialized DynamoDB Single-Table items with all primary keys, sort keys, GSIs, and attributes validated for DynamoDB SDK v3.
2. **`migration-audit.json`**: Automated audit report detailing entity counts, primary key constraints, and pre-flight validation status.
3. **`migration-verification-report.json`**: Cloud connectivity audit verifying AWS region configuration and endpoint availability.

---

## 5. Pre-Flight Verification & Audit Results

The migration audit script inspected the prepared data set with the following verified record counts:

| Entity Category | Record Count | Partition Key Format | Sort Key Format | Pre-Flight Status |
|---|:---:|---|---|:---:|
| **Master Store Defaults** | 1 | `USER#<uid>` | `DEFAULTS` | Verified |
| **User Profile** | 1 | `USER#<uid>` | `PROFILE` | Verified |
| **Saree Types** | 4 | `USER#<uid>` | `TYPE#<id>` | Verified |
| **Fabric Patterns** | 4 | `USER#<uid>` | `PATTERN#<id>` | Verified |
| **Color Swatches** | 5 | `USER#<uid>` | `COLOR#<id>` | Verified |
| **Textile Vendors** | 3 | `USER#<uid>` | `VENDOR#<id>` | Verified |
| **Inward Saree Products** | 6 | `USER#<uid>` | `PROD#<id>` | Verified |
| **Sale Checkout Records** | 2 | `USER#<uid>` | `SALE#<id>` | Verified |
| **Operational Expenses** | 2 | `USER#<uid>` | `EXP#<id>` | Verified |
| **Supplier Invoices** | 1 | `USER#<uid>` | `INV#<id>` | Verified |
| **Total Items Prepared** | **28** | — | — | **100% Validated** |

---

## 6. Current Migration Status

```text
STATUS: PARTIALLY COMPLETED — PRE-FLIGHT VALIDATED
```

### What is Completed:
1. **Application Code Architecture (100% Complete)**:
   - All commercial queries (`products`, `sales`, `expenses`, `invoices`, `master`) in `DataContext.tsx` have been completely redirected away from Supabase PostgreSQL to the DynamoDB client service (`dynamoClientService.ts`).
   - Secure backend proxy router implemented in `src/server/dynamoBackend.ts`.
   - DynamoDB DocumentClient service with atomic transactions implemented in `src/services/dynamoService.ts`.
2. **Single-Table Schema Design (100% Complete)**:
   - Primary keys (`PK`, `SK`), `GSI1`, and `GSI2` designed and validated.
3. **Pre-Flight Data Mapping (100% Complete)**:
   - 28 baseline items serialized and validated in `migration-items-prepared.json`.

### What is Pending:
1. **AWS Cloud Table Provisioning**:
   - The `.env` file currently contains placeholder AWS credentials (`your-aws-access-key-id`).
   - The live `trivena_master` table must be provisioned on AWS in region `ap-south-1` using real IAM credentials.
2. **Live Data Ingestion**:
   - Once valid AWS credentials are provided, running the live batch write script will ingest all prepared items into the AWS cloud table.

---

## 7. Production Cutover Execution Plan

```mermaid
sequenceDiagram
    participant Admin as System Administrator
    participant AWS as AWS Cloud (DynamoDB)
    participant App as Trivena Admin Backend

    Admin->>AWS: Create Table trivena_master (PAY_PER_REQUEST, GSI1, GSI2)
    Admin->>App: Insert real AWS Credentials in .env
    Admin->>App: Run live migration script (BatchWrite 28 records)
    App->>AWS: Ingest Items into trivena_master
    AWS-->>App: BatchWrite Success (200 OK)
    Admin->>App: Verify /api/dynamo/status -> "ONLINE"
    Admin->>Admin: Confirm Store Cutover Complete
```

---

## 8. Rollback & Disaster Recovery Strategy

If cloud connectivity issues occur during initial deployment:
1. **Automatic Offline Fallback**: The frontend automatically operates using local memory and IndexedDB without crashing.
2. **JSON Ledger Backup**: Operators can export a complete uncorrupted JSON snapshot via **Settings $\rightarrow$ Export Full Backup**.
3. **Zero Data Loss**: Because all writes are validated before commit, no half-migrated states can corrupt the application.
