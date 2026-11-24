/**
 * Centralized AWS DynamoDB Client & Configuration
 * 
 * Manages connections to AWS DynamoDB using official AWS SDK v3:
 * - @aws-sdk/client-dynamodb
 * - @aws-sdk/lib-dynamodb
 * 
 * Supports AWS credentials via Environment Variables (least privilege IAM),
 * DynamoDB Local (development/offline testing), or AWS IAM Roles.
 */

import { DynamoDBClient, DynamoDBClientConfig } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, TranslateConfig } from '@aws-sdk/lib-dynamodb';

export interface DynamoConfig {
  region: string;
  tableName: string;
  endpoint?: string;
  isConfigured: boolean;
}

const getEnv = (key: string): string => {
  // Check process.env first (server-side / migration scripts), then Vite import.meta.env
  try {
    const proc = (globalThis as any).process;
    if (proc && proc.env && proc.env[key]) {
      return proc.env[key] || '';
    }
  } catch {
    // ignore
  }
  try {
    // @ts-ignore - Vite environment
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      // @ts-ignore
      return import.meta.env[key] || '';
    }
  } catch {
    // ignore
  }
  return '';
};

const AWS_REGION = getEnv('AWS_REGION') || getEnv('VITE_AWS_REGION') || 'ap-south-1';
const DYNAMODB_TABLE_NAME = getEnv('DYNAMODB_TABLE_NAME') || getEnv('VITE_DYNAMODB_TABLE_NAME') || 'trivena_master';
const DYNAMODB_ENDPOINT = getEnv('DYNAMODB_ENDPOINT') || getEnv('VITE_DYNAMODB_ENDPOINT') || undefined;
const AWS_ACCESS_KEY_ID = getEnv('AWS_ACCESS_KEY_ID') || getEnv('VITE_AWS_ACCESS_KEY_ID') || '';
const AWS_SECRET_ACCESS_KEY = getEnv('AWS_SECRET_ACCESS_KEY') || getEnv('VITE_AWS_SECRET_ACCESS_KEY') || '';

export const isDynamoConfigured = (): boolean => {
  if (DYNAMODB_ENDPOINT && DYNAMODB_ENDPOINT.includes('localhost')) {
    return true; // Local development endpoint configured
  }
  return (
    AWS_ACCESS_KEY_ID.length > 0 &&
    AWS_SECRET_ACCESS_KEY.length > 0 &&
    !AWS_ACCESS_KEY_ID.includes('placeholder') &&
    !AWS_SECRET_ACCESS_KEY.includes('placeholder')
  );
};

export const dynamoConfig: DynamoConfig = {
  region: AWS_REGION,
  tableName: DYNAMODB_TABLE_NAME,
  endpoint: DYNAMODB_ENDPOINT,
  isConfigured: isDynamoConfigured(),
};

const clientConfig: DynamoDBClientConfig = {
  region: AWS_REGION,
  ...(DYNAMODB_ENDPOINT ? { endpoint: DYNAMODB_ENDPOINT } : {}),
};

if (AWS_ACCESS_KEY_ID && AWS_SECRET_ACCESS_KEY) {
  clientConfig.credentials = {
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY,
  };
}

const rawClient = new DynamoDBClient(clientConfig);

const translateConfig: TranslateConfig = {
  marshallOptions: {
    convertEmptyValues: false,
    removeUndefinedValues: true,
    convertClassInstanceToMap: true,
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
};

export const ddbDocClient = DynamoDBDocumentClient.from(rawClient, translateConfig);
export { rawClient };
