# TRIVENA Admin Console — Form Validation Guide

## Table of Contents
- [1. Validation Philosophy & Strategy](#1-validation-philosophy--strategy)
- [2. Saree Inward Register Form](#2-saree-inward-register-form)
- [3. Excel Batch Import Validation](#3-excel-batch-import-validation)
- [4. Retail Sale & Checkout Form](#4-retail-sale--checkout-form)
- [5. Operational Expense Register Form](#5-operational-expense-register-form)
- [6. Purchase Invoice & OCR Form](#6-purchase-invoice--ocr-form)
- [7. Master Configuration Forms](#7-master-configuration-forms)
- [8. Vendor Management Form](#8-vendor-management-form)
- [9. Store Settings & RBAC User Forms](#9-store-settings--rbac-user-forms)
- [10. Duplicate Submission Prevention & UX Feedback](#10-duplicate-submission-prevention--ux-feedback)

---

## 1. Validation Philosophy & Strategy

TRIVENA's form validation strategy focuses on commercial accuracy and inventory consistency. Because retail inventory errors directly affect billing and financial margins, all forms apply:

1. **Client-Side Real-Time Validation**: Field errors are detected on `onChange` and `onBlur` before submission.
2. **Strict Type Coercion**: Numeric fields (prices, margins, percentages, taxes) parse strings safely with `Number() || 0` and range guards.
3. **Domain Constraints**: Prevents selling duplicate saree codes, issuing negative pricing, or adding duplicate attribute codes.
4. **Accessible Error Messaging**: High-contrast error banners and inline red border alerts (`border-[#9b1c1c] text-[#9b1c1c]`).

---

## 2. Saree Inward Register Form

- **Location**: [src/pages/PurchaseDetails.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/PurchaseDetails.tsx)
- **Modal Component**: Add Saree Modal / Edit Saree Modal

| Field Name | Type | Required | Validation Rule | Error Message |
|---|---|:---:|---|---|
| `code` | String | **Yes** | Alphanumeric, must match prefix (e.g., `TRIS01` to `TRIS9999`). Must be unique in active inventory. | "Saree Code is required and must be unique." |
| `sku` | String | Optional | Formatted 8-12 char SKU (e.g. `TRSATIP102`). Auto-generated if blank. | N/A |
| `product_type` | Select | **Yes** | Must select a valid type from Master types. | "Please select a Product Type." |
| `pattern` | Select | **Yes** | Must select a valid fabric/pattern. | "Please select a Pattern/Fabric." |
| `color` | Select | **Yes** | Must select a valid color. | "Please select a Color." |
| `vendor` | Select | **Yes** | Must select a registered vendor. | "Please select a Vendor." |
| `purchase_price` | Number | **Yes** | Positive number $> 0$. | "Purchase Price must be greater than 0." |
| `city` | String | Optional | Text string (defaults to "Pune"). | N/A |

---

## 3. Excel Batch Import Validation

- **Location**: [src/lib/excel.ts](file:///D:/Trivena/trivena_admin_consol/src/lib/excel.ts)
- **Validation Pipeline**:

```mermaid
graph TD
    Upload[Upload .xlsx File] --> Parse[Read Workbook with SheetJS]
    Parse --> HeaderCheck{Required Columns Exist?}
    HeaderCheck -->|No| RejectHeader[Throw 'Missing Required Columns' Error]
    HeaderCheck -->|Yes| RowIter[Iterate Rows]
    RowIter --> RowCheck{Valid Code & Price?}
    RowCheck -->|Invalid| SkipRow[Mark Invalid / Report Row Number]
    RowCheck -->|Valid| DupCheck{Code Already in Products?}
    DupCheck -->|Yes| FlagDup[Increment duplicateRows Counter]
    DupCheck -->|No| Collect[Add to pendingImport.rows]
    Collect --> CommitModal[Show Import Summary Modal]
```

### Pre-Import Expense Snapshot
Before writing batch records to the database, the import modal requires users to review and confirm the unit expense breakdown (Tag Price, Delivery Bag, Shipping). The sum of these heads forms the permanent `expense_snapshot`.

---

## 4. Retail Sale & Checkout Form

- **Location**: [src/pages/SellingDetails.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/SellingDetails.tsx)
- **Modal Component**: Record Sale Modal

| Field Name | Type | Required | Validation Rule | Error Handling |
|---|---|:---:|---|---|
| `code` | Select | **Yes** | Saree Code must exist and **must not be already sold** (`!soldCodeSet.has(code)`). | Disabled in selector; submit blocked if code is already sold. |
| `selling_price` | Number | **Yes** | Numeric value $> 0$. | "Selling price is required." |
| `custom_tag_price`| Number | **Yes** | Must be $\ge$ `selling_price` to prevent negative discounts. | Warning banner shown if selling price exceeds tag price. |
| `sale_date` | Date | **Yes** | Valid `YYYY-MM-DD` date. Defaults to current date. | "Sale date cannot be blank." |
| `customer_name` | String | Optional | Trims whitespace. Max 100 characters. | N/A |
| `customer_phone`| String | Optional | 10-digit Indian phone number (`^[6-9]\d{9}$`). | "Invalid phone format." |

---

## 5. Operational Expense Register Form

- **Location**: [src/pages/Expenses.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/Expenses.tsx)
- **Modal Component**: Add Expense Modal

| Field Name | Required | Constraints |
|---|:---:|---|
| `vendor` | **Yes** | Must not be empty. |
| `expense_date` | **Yes** | ISO Date string. |
| `description` | **Yes** | Min 3 characters describing the expense head. |
| `quantity` | **Yes** | Positive integer $\ge 1$. |
| `per_qty_cost` | **Yes** | Number $> 0$. |
| `discount_percent`| Optional | Float between $0.00$ and $100.00\%$. |
| `gst_percent` | Optional | Allowed rates: $0\%, 5\%, 12\%, 18\%, 28\%$. |
| `paid_by` | **Yes** | Options: `'Cash' \| 'Bank Transfer' \| 'UPI' \| 'Card'`. |

---

## 6. Purchase Invoice & OCR Form

- **Location**: [src/pages/Invoice.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/Invoice.tsx)
- **Validation Rules**:
  - `invoice_date`: Cannot be in the future.
  - `buying_quantity`: Must be an integer $\ge 1$.
  - `total_amount`: Auto-computed as $(\text{Qty} \times \text{Cost}) - \text{Discount} + \text{GST} + \text{Delivery}$. Manual override requires explicit confirmation.
  - `payment_status`: Restriced to `'Paid' | 'Unpaid' | 'Partial'`.

---

## 7. Master Configuration Forms

- **Location**: [src/pages/Master.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/Master.tsx)

### Store Defaults Form
- `defaultMargin`: Integer between $1\%$ and $500\%$ (default $95\%$).
- `defaultExpenses`: Positive number (default $₹260$).
- `defaultDiscount`: Percentage between $0\%$ and $90\%$ (default $10\%$).

### Master Item (Type, Pattern, Color) Form
- `name`: Min 2 characters, capitalized.
- `code`: 2-4 uppercase characters.
- `color_hex`: Valid 6-character hex code (`^#([A-Fa-f0-9]{6})$`).

---

## 8. Vendor Management Form

- **Location**: [src/pages/Master.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/Master.tsx#L58-L80)
- **Fields & Constraints**:
  - `name`: Required textile manufacturer name.
  - `contact_number`: Optional 10-digit phone number.
  - `gst_number`: Optional 15-character Indian GSTIN (`^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$`).
  - `city`: Standard text input.

---

## 9. Store Settings & RBAC User Forms

- **Location**: [src/pages/Settings.tsx](file:///D:/Trivena/trivena_admin_consol/src/pages/Settings.tsx)
- **User Role Options**: `'Owner' | 'Admin' | 'Manager' | 'Staff' | 'Viewer'`.
- **Email Validation**: Standard RFC 5322 email regex.
- **PIN / Password**: Enforces minimum 6 characters for administrative credentials.

---

## 10. Duplicate Submission Prevention & UX Feedback

All forms implement:
1. **Button Disabled During Transit**: Submit buttons toggle `disabled={isSubmitting}` and render a loading spinner.
2. **Keyboard Form Enter Guard**: Pressing `Enter` on single-line inputs validates before triggering submission.
3. **Toast Confirmation**: On success, forms close immediately and emit a green toast notification (e.g., *"Saree TRIS15 registered successfully"*).
4. **Form Reset on Modal Open**: Prevents previously entered values from leaking into new submissions.
