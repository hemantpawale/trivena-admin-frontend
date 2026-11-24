# TRIVENA Admin Console — Backend API Documentation

## Table of Contents
- [1. API Protocol & Base Configuration](#1-api-protocol--base-configuration)
- [2. System Health & Tenant Hydration](#2-system-health--tenant-hydration)
  - [2.1 GET /api/dynamo/status](#21-get-apidynamostatus)
  - [2.2 GET /api/dynamo/init-data](#22-get-apidynamoinit-data)
- [3. Inventory & Product Endpoints](#3-inventory--product-endpoints)
  - [3.1 POST /api/dynamo/product](#31-post-apidynamoproduct)
  - [3.2 POST /api/dynamo/products-batch](#32-post-apidynamoproducts-batch)
  - [3.3 PUT /api/dynamo/product](#33-put-apidynamoproduct)
  - [3.4 DELETE /api/dynamo/product](#34-delete-apidynamoproduct)
  - [3.5 POST /api/dynamo/products-bulk-delete](#35-post-apidynamoproducts-bulk-delete)
- [4. Sales & POS Checkout Endpoints](#4-sales--pos-checkout-endpoints)
  - [4.1 POST /api/dynamo/sale (Atomic Transaction)](#41-post-apidynamosale)
  - [4.2 PUT /api/dynamo/sale](#42-put-apidynamosale)
  - [4.3 DELETE /api/dynamo/sale](#43-delete-apidynamosale)
  - [4.4 POST /api/dynamo/sales-bulk-delete](#44-post-apidynamosales-bulk-delete)
- [5. Operational Expense Endpoints](#5-operational-expense-endpoints)
  - [5.1 POST /api/dynamo/expense](#51-post-apidynamoexpense)
  - [5.2 PUT /api/dynamo/expense](#52-put-apidynamoexpense)
  - [5.3 DELETE /api/dynamo/expense](#53-delete-apidynamoexpense)
  - [5.4 POST /api/dynamo/expenses-bulk-delete](#54-post-apidynamoexpenses-bulk-delete)
- [6. Supplier Invoice Endpoints](#6-supplier-invoice-endpoints)
  - [6.1 POST /api/dynamo/invoice](#61-post-apidynamoinvoice)
  - [6.2 POST /api/dynamo/invoices-batch](#62-post-apidynamoinvoices-batch)
  - [6.3 PUT /api/dynamo/invoice](#63-put-apidynamoinvoice)
  - [6.4 DELETE /api/dynamo/invoice](#64-delete-apidynamoinvoice)
  - [6.5 POST /api/dynamo/invoices-bulk-delete](#65-post-apidynamoinvoices-bulk-delete)
- [7. Master Configuration & Vendor Endpoints](#7-master-configuration--vendor-endpoints)
  - [7.1 PUT /api/dynamo/master-defaults](#71-put-apidynamomaster-defaults)
  - [7.2 POST /api/dynamo/master-item](#72-post-apidynamomaster-item)
  - [7.3 PUT /api/dynamo/master-item](#73-put-apidynamomaster-item)
  - [7.4 DELETE /api/dynamo/master-item](#74-delete-apidynamomaster-item)
  - [7.5 POST /api/dynamo/vendor](#75-post-apidynamovendor)
  - [7.6 PUT /api/dynamo/vendor](#76-put-apidynamovendor)
  - [7.7 DELETE /api/dynamo/vendor](#77-delete-apidynamovendor)
- [8. Error Response Standards](#8-error-response-standards)

---

## 1. API Protocol & Base Configuration

The TRIVENA backend router is executed via [src/server/dynamoBackend.ts](file:///D:/Trivena/trivena_admin_consol/src/server/dynamoBackend.ts).

- **Base URL**: `/api/dynamo`
- **Wire Format**: `application/json`
- **Standard Request Headers**:
  ```http
  Content-Type: application/json
  Accept: application/json
  ```

---

## 2. System Health & Tenant Hydration

### 2.1 GET /api/dynamo/status
Inspects backend configuration, AWS region, and table readiness.

- **Request**: `GET /api/dynamo/status`
- **Success Response (200 OK)**:
  ```json
  {
    "configured": true,
    "region": "ap-south-1",
    "tableName": "trivena_master",
    "endpoint": "AWS Cloud Native",
    "status": "ONLINE"
  }
  ```
- **Unconfigured Response (503 Service Unavailable)**:
  ```json
  {
    "configured": false,
    "error": "AWS DynamoDB is not configured in this environment. Falling back to local offline storage."
  }
  ```

---

### 2.2 GET /api/dynamo/init-data
Loads the entire multi-entity ledger for a store tenant in a single indexed operation.

- **Request**: `GET /api/dynamo/init-data?userId=00000000-0000-0000-0000-000000000001`
- **Success Response (200 OK)**:
  ```json
  {
    "products": [
      {
        "id": "prod-001",
        "code": "TRIS02",
        "sku": "TRSATIP102",
        "product_type": "Morani Sequence",
        "purchase_price": 745,
        "expense_snapshot": 260,
        "is_sold": false
      }
    ],
    "sellingRecords": [],
    "expenseRecords": [],
    "invoices": [],
    "masterDefaults": {
      "brandCode": "TR",
      "codePrefix": "TRIS",
      "defaultMargin": 95,
      "defaultExpenses": 260
    },
    "patterns": [],
    "colors": [],
    "productTypes": [],
    "vendors": []
  }
  ```

---

## 3. Inventory & Product Endpoints

### 3.1 POST /api/dynamo/product
Creates a new inward saree inventory item.

- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "product": {
      "code": "TRIS152",
      "sku": "TRSIOR152",
      "product": "Saree",
      "product_type": "Organza",
      "pattern": "Zari Weave",
      "color": "Royal Blue",
      "vendor": "Kamal Textile",
      "city": "Surat",
      "purchase_price": 850,
      "expense_snapshot": 260
    }
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "product": {
      "id": "e2f170f8-c92e-4b68-b76e-526cf5434789",
      "code": "TRIS152",
      "created_at": "2026-11-24T17:30:00.000Z"
    }
  }
  ```

---

### 3.2 POST /api/dynamo/products-batch
Inserts up to 1,000 sarees in chunks of 25 using DynamoDB's `BatchWriteCommand`.

- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "products": [
      { "code": "TRIS01", "purchase_price": 650, "product_type": "Silk" },
      { "code": "TRIS02", "purchase_price": 745, "product_type": "Tissue" }
    ]
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "count": 2,
    "success": true
  }
  ```

---

### 3.3 PUT /api/dynamo/product
Updates attributes of an existing saree record.

- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "id": "prod-001",
    "updates": {
      "purchase_price": 790,
      "vendor": "Bharat Synthetics"
    }
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true
  }
  ```

---

### 3.4 DELETE /api/dynamo/product
Removes a saree from active inventory.

- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "id": "prod-001"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true
  }
  ```

---

### 3.5 POST /api/dynamo/products-bulk-delete
Purges multiple sarees in a batch operation.

- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "ids": ["prod-001", "prod-002", "prod-003"]
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "count": 3,
    "success": true
  }
  ```

---

## 4. Sales & POS Checkout Endpoints

### 4.1 POST /api/dynamo/sale
**Executes an ACID Two-Item Transaction (`TransactWriteCommand`)**. Atomically creates the sale record while updating the product's `is_sold` status to `true`.

- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "record": {
      "product_id": "prod-002",
      "code": "TRIS02",
      "product_type": "Morani Sequence",
      "pattern": "Tissue",
      "color": "Pista",
      "vendor": "Bharat Synthetics",
      "purchase_price": 745,
      "purchase_expenses": 260,
      "landing_cost": 1005,
      "margin_percent": 95,
      "tag_price": 1499,
      "selling_price": 1399,
      "discount_amount": 100,
      "discount_percent": 6.67,
      "profit": 394,
      "sale_date": "2026-11-24",
      "customer_name": "Pooja Sharma",
      "customer_phone": "9876543210",
      "payment_method": "UPI"
    }
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true
  }
  ```
- **Conflict Response (409 Conflict)**:
  *Triggered if the saree is already sold.*
  ```json
  {
    "error": "This saree has already been sold or the transaction could not be verified."
  }
  ```

---

## 5. Operational Expense Endpoints

### 5.1 POST /api/dynamo/expense
- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "record": {
      "expense_date": "2026-11-24",
      "vendor": "Arihant Plastics",
      "description": "Parcel Bags & Bubble Wrap",
      "quantity": 100,
      "per_qty_cost": 5,
      "discount_percent": 0,
      "gst_percent": 18,
      "subtotal": 500,
      "gst_amount": 90,
      "total_expense": 590,
      "paid_by": "UPI"
    }
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true
  }
  ```

---

## 6. Supplier Invoice Endpoints

### 6.1 POST /api/dynamo/invoice
Stores a verified B2B supplier purchase invoice.

- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "invoice": {
      "invoice_number": "INV-2026-891",
      "invoice_date": "2026-11-20",
      "vendor": "Kamal Textile",
      "buying_quantity": 25,
      "per_qty_cost": 650,
      "discount_percent": 5,
      "gst_percent": 5,
      "delivery_charges": 150,
      "total_amount": 16362.50,
      "payment_status": "Paid",
      "paid_by": "Bank Transfer"
    }
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true
  }
  ```

---

## 7. Master Configuration & Vendor Endpoints

### 7.1 PUT /api/dynamo/master-defaults
Updates store default pricing rules.

- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "defaults": {
      "brandCode": "TR",
      "codePrefix": "TRIS",
      "defaultMargin": 95,
      "defaultExpenses": 260,
      "defaultDiscount": 10,
      "lowStockAlert": 0
    }
  }
  ```

---

### 7.2 POST /api/dynamo/master-item
Adds an attribute option (`pattern`, `color`, or `product_type`).

- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "category": "color",
    "name": "Wine",
    "code": "WN",
    "color_hex": "#722F37"
  }
  ```

---

### 7.5 POST /api/dynamo/vendor
Registers a textile supplier profile.

- **Request Body**:
  ```json
  {
    "userId": "00000000-0000-0000-0000-000000000001",
    "vendor": {
      "name": "Kamal Textile",
      "contact_number": "9825123456",
      "city": "Surat",
      "gst_number": "24AAACK1234F1Z9"
    }
  }
  ```

---

## 8. Error Response Standards

When a request encounters validation or cloud execution errors, the backend returns a structured JSON payload:

```json
{
  "error": "Descriptive human-readable error string",
  "code": "CONDITIONAL_CHECK_FAILED"
}
```

### Common HTTP Status Codes
| Code | Meaning | Typical Trigger |
|---|---|---|
| `200` | OK | Successful write, read, or transaction |
| `400` | Bad Request | Missing required `userId`, invalid JSON, or missing payload fields |
| `404` | Not Found | Record does not exist for the provided ID |
| `409` | Conflict | Saree code already exists or item is already sold |
| `503` | Service Unavailable | AWS DynamoDB credentials not configured in environment |
