/**
 * DynamoDB Table Provisioning Script
 * 
 * Creates the single-table schema for TRIVENA in AWS DynamoDB (or DynamoDB Local).
 * - PK (Partition Key, String)
 * - SK (Sort Key, String)
 * - GSI1: GSI1PK (String), GSI1SK (String) -> Unique constraints & natural key lookups
 * - GSI2: GSI2PK (String), GSI2SK (String) -> Chronological & category ordered queries
 * - BillingMode: PAY_PER_REQUEST (On-Demand)
 */

import {
  DynamoDBClient,
  CreateTableCommand,
  DescribeTableCommand,
  waitUntilTableExists,
} from '@aws-sdk/client-dynamodb';

const REGION = process.env.AWS_REGION || process.env.VITE_AWS_REGION || 'ap-south-1';
const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME || process.env.VITE_DYNAMODB_TABLE_NAME || 'trivena_master';
const ENDPOINT = process.env.DYNAMODB_ENDPOINT || process.env.VITE_DYNAMODB_ENDPOINT || undefined;

const clientConfig = {
  region: REGION,
  ...(ENDPOINT ? { endpoint: ENDPOINT } : {}),
};

if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
  clientConfig.credentials = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  };
}

const client = new DynamoDBClient(clientConfig);

export async function setupTable() {
  console.log(`\n============================================================`);
  console.log(`[TRIVENA] Provisioning DynamoDB Table: "${TABLE_NAME}"`);
  console.log(`Region: ${REGION} | Endpoint: ${ENDPOINT || 'AWS Cloud Native'}`);
  console.log(`============================================================\n`);

  try {
    const describe = await client.send(new DescribeTableCommand({ TableName: TABLE_NAME }));
    console.log(`✓ Table "${TABLE_NAME}" already exists!`);
    console.log(`  Status: ${describe.Table?.TableStatus}`);
    console.log(`  Item count: ${describe.Table?.ItemCount}`);
    console.log(`  Billing mode: ${describe.Table?.BillingModeSummary?.BillingMode || 'PROVISIONED'}`);
    return describe.Table;
  } catch (err) {
    if (err.name !== 'ResourceNotFoundException') {
      console.error(`Error checking table existence:`, err.message);
      throw err;
    }
  }

  console.log(`Table "${TABLE_NAME}" not found. Creating table with single-table design...`);

  const createParams = {
    TableName: TABLE_NAME,
    BillingMode: 'PAY_PER_REQUEST',
    AttributeDefinitions: [
      { AttributeName: 'PK', AttributeType: 'S' },
      { AttributeName: 'SK', AttributeType: 'S' },
      { AttributeName: 'GSI1PK', AttributeType: 'S' },
      { AttributeName: 'GSI1SK', AttributeType: 'S' },
      { AttributeName: 'GSI2PK', AttributeType: 'S' },
      { AttributeName: 'GSI2SK', AttributeType: 'S' },
    ],
    KeySchema: [
      { AttributeName: 'PK', KeyType: 'HASH' },
      { AttributeName: 'SK', KeyType: 'RANGE' },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'GSI1',
        KeySchema: [
          { AttributeName: 'GSI1PK', KeyType: 'HASH' },
          { AttributeName: 'GSI1SK', KeyType: 'RANGE' },
        ],
        Projection: {
          ProjectionType: 'ALL',
        },
      },
      {
        IndexName: 'GSI2',
        KeySchema: [
          { AttributeName: 'GSI2PK', KeyType: 'HASH' },
          { AttributeName: 'GSI2SK', KeyType: 'RANGE' },
        ],
        Projection: {
          ProjectionType: 'ALL',
        },
      },
    ],
    Tags: [
      { Key: 'Project', Value: 'TRIVENA' },
      { Key: 'ManagedBy', Value: 'Antigravity' },
      { Key: 'Environment', Value: process.env.NODE_ENV || 'production' },
    ],
  };

  await client.send(new CreateTableCommand(createParams));
  console.log(`✓ CreateTable command submitted. Waiting for table to become ACTIVE...`);

  await waitUntilTableExists({ client, maxWaitTime: 60 }, { TableName: TABLE_NAME });
  console.log(`✓ Table "${TABLE_NAME}" is now ACTIVE and ready for operations!\n`);
}

// Run if directly executed
if (process.argv[1]?.endsWith('setup-dynamodb-table.mjs')) {
  setupTable()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Table setup failed:', err);
      process.exit(1);
    });
}
