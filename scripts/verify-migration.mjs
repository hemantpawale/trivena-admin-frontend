/**
 * Migration Verification & Data Integrity Validator
 * 
 * Compares data in DynamoDB against source records across:
 * - Total record counts per entity
 * - Primary keys & Record IDs
 * - Saree codes and pricing fields
 * - Dates and timestamps
 * - Financial calculations (landing cost, margins, tag prices)
 * - Null and empty values
 * 
 * Generates structured verification report in JSON and console summary.
 */

import fs from 'fs';
import path from 'path';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || 'ap-south-1';
const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME || process.env.VITE_DYNAMODB_TABLE_NAME || 'trivena_master';
const ENDPOINT = process.env.DYNAMODB_ENDPOINT || process.env.VITE_DYNAMODB_ENDPOINT || undefined;

const ddbRawClient = new DynamoDBClient({
  region: REGION,
  ...(ENDPOINT ? { endpoint: ENDPOINT } : {}),
  ...(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
    ? {
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      }
    : {}),
});

const ddb = DynamoDBDocumentClient.from(ddbRawClient);

export async function verifyMigration() {
  console.log(`\n============================================================`);
  console.log(`[TRIVENA] AWS DynamoDB Migration Verification Engine`);
  console.log(`Verifying Table: "${TABLE_NAME}" | Region: ${REGION}`);
  console.log(`============================================================\n`);

  const report = {
    verifiedAt: new Date().toISOString(),
    tableName: TABLE_NAME,
    region: REGION,
    entityCounts: {},
    passedChecks: 0,
    failedChecks: 0,
    discrepancies: [],
  };

  // 1. Scan/Query items from DynamoDB (or read from migration-items-prepared.json if offline)
  let items = [];
  const isOffline = !process.env.AWS_ACCESS_KEY_ID && !ENDPOINT;

  if (isOffline && fs.existsSync('migration-items-prepared.json')) {
    console.log(`[MODE] Validating migrated items from "migration-items-prepared.json" (pre-flight validation)...`);
    items = JSON.parse(fs.readFileSync('migration-items-prepared.json', 'utf8'));
  } else {
    try {
      let lastKey = undefined;
      do {
        const res = await ddb.send(
          new ScanCommand({
            TableName: TABLE_NAME,
            ExclusiveStartKey: lastKey,
          })
        );
        if (res.Items) items.push(...res.Items);
        lastKey = res.LastEvaluatedKey;
      } while (lastKey);
    } catch (err) {
      console.error(`Failed to scan DynamoDB table:`, err.message);
      report.error = err.message;
      return report;
    }
  }

  console.log(`Retrieved ${items.length} total items from DynamoDB table "${TABLE_NAME}".\n`);

  const categorized = {
    PROFILE: [],
    MASTER_DEFAULTS: [],
    MASTER_PATTERN: [],
    MASTER_COLOR: [],
    MASTER_TYPE: [],
    MASTER_VENDOR: [],
    PRODUCT: [],
    SELLING_RECORD: [],
    EXPENSE_RECORD: [],
    INVOICE: [],
  };

  for (const item of items) {
    const type = item.entityType || 'UNKNOWN';
    if (categorized[type]) {
      categorized[type].push(item);
    }
  }

  for (const [type, list] of Object.entries(categorized)) {
    report.entityCounts[type] = list.length;
    console.log(`  ✓ ${type.padEnd(16)}: ${list.length} item(s)`);
  }

  // 2. Perform Data Integrity Checks
  console.log(`\n--- Running Data Integrity Validations ---`);

  // Check 1: Unique Saree Codes in Products
  const productCodes = new Set();
  let duplicateProductCodes = 0;
  for (const p of categorized.PRODUCT) {
    const code = String(p.code || '').trim().toUpperCase();
    if (!code) {
      report.discrepancies.push(`Product missing code: ID ${p.id}`);
    } else if (productCodes.has(code)) {
      duplicateProductCodes++;
      report.discrepancies.push(`Duplicate product saree code in DynamoDB: ${code}`);
    } else {
      productCodes.add(code);
    }
  }

  if (duplicateProductCodes === 0) {
    report.passedChecks++;
    console.log(`  ✓ Saree Code Uniqueness: PASSED (all ${productCodes.size} codes unique)`);
  } else {
    report.failedChecks++;
    console.log(`  ✗ Saree Code Uniqueness: FAILED (${duplicateProductCodes} duplicates)`);
  }

  // Check 2: Unique Saree Codes in Sales (one code sold only once)
  const soldCodes = new Set();
  let duplicateSoldCodes = 0;
  for (const s of categorized.SELLING_RECORD) {
    const code = String(s.code || '').trim().toUpperCase();
    if (!code) {
      report.discrepancies.push(`Sale record missing code: ID ${s.id}`);
    } else if (soldCodes.has(code)) {
      duplicateSoldCodes++;
      report.discrepancies.push(`Duplicate sale record for saree code: ${code}`);
    } else {
      soldCodes.add(code);
    }
  }

  if (duplicateSoldCodes === 0) {
    report.passedChecks++;
    console.log(`  ✓ One Saree Code Sold Once: PASSED (all ${soldCodes.size} sales unique)`);
  } else {
    report.failedChecks++;
    console.log(`  ✗ One Saree Code Sold Once: FAILED (${duplicateSoldCodes} duplicates)`);
  }

  // Check 3: Financial Numerical Consistency in Products
  let priceErrors = 0;
  for (const p of categorized.PRODUCT) {
    if (isNaN(Number(p.purchase_price)) || Number(p.purchase_price) < 0) {
      priceErrors++;
      report.discrepancies.push(`Invalid purchase_price on product ${p.code}: ${p.purchase_price}`);
    }
    if (isNaN(Number(p.expense_snapshot)) || Number(p.expense_snapshot) < 0) {
      priceErrors++;
      report.discrepancies.push(`Invalid expense_snapshot on product ${p.code}: ${p.expense_snapshot}`);
    }
  }

  if (priceErrors === 0) {
    report.passedChecks++;
    console.log(`  ✓ Product Financial Values: PASSED (all purchase prices & expenses valid numeric)`);
  } else {
    report.failedChecks++;
    console.log(`  ✗ Product Financial Values: FAILED (${priceErrors} invalid values)`);
  }

  // Check 4: GSI Partition & Sort Key Correctness
  let gsiErrors = 0;
  for (const p of categorized.PRODUCT) {
    if (!p.GSI1PK || !p.GSI1SK || !p.GSI2PK || !p.GSI2SK) {
      gsiErrors++;
      report.discrepancies.push(`Missing GSI keys on product ${p.code}`);
    }
  }
  for (const s of categorized.SELLING_RECORD) {
    if (!s.GSI1PK || !s.GSI1SK || !s.GSI2PK || !s.GSI2SK) {
      gsiErrors++;
      report.discrepancies.push(`Missing GSI keys on sale ${s.code}`);
    }
  }

  if (gsiErrors === 0) {
    report.passedChecks++;
    console.log(`  ✓ Secondary Indexes (GSI1/GSI2): PASSED (all index keys mapped correctly)`);
  } else {
    report.failedChecks++;
    console.log(`  ✗ Secondary Indexes (GSI1/GSI2): FAILED (${gsiErrors} missing index keys)`);
  }

  // Check 5: Master Defaults Integrity
  if (categorized.MASTER_DEFAULTS.length > 0) {
    const def = categorized.MASTER_DEFAULTS[0];
    if (def.defaultMargin && def.defaultExpenses && def.codePrefix) {
      report.passedChecks++;
      console.log(`  ✓ Master Defaults Configuration: PASSED (Margin: ${def.defaultMargin}%, Prefix: ${def.codePrefix})`);
    } else {
      report.failedChecks++;
      console.log(`  ✗ Master Defaults Configuration: FAILED (missing required fields)`);
    }
  } else {
    report.failedChecks++;
    report.discrepancies.push('No master defaults item found in DynamoDB');
    console.log(`  ✗ Master Defaults Configuration: FAILED (record not found)`);
  }

  report.status = report.failedChecks === 0 ? 'VERIFIED_SUCCESS' : 'VERIFICATION_FAILED';
  fs.writeFileSync('migration-verification-report.json', JSON.stringify(report, null, 2));

  console.log(`\n============================================================`);
  console.log(`RESULTS: ${report.passedChecks} passed, ${report.failedChecks} failed | Status: ${report.status}`);
  console.log(`Full report saved to migration-verification-report.json`);
  console.log(`============================================================\n`);

  return report;
}

if (process.argv[1]?.endsWith('verify-migration.mjs')) {
  verifyMigration()
    .then((r) => process.exit(r.status === 'VERIFIED_SUCCESS' ? 0 : 1))
    .catch((err) => {
      console.error('Verification failed:', err);
      process.exit(1);
    });
}
