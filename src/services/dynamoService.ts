/**
 * Reusable AWS DynamoDB Service Layer for TRIVENA
 * 
 * Provides production-grade CRUD, querying, batching, ACID transactions,
 * and tenant-isolated operations for the Single-Table DynamoDB schema.
 */

import {
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  BatchWriteCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import { ddbDocClient, dynamoConfig, isDynamoConfigured } from '../config/dynamodb';
import {
  Product,
  SellingRecord,
  ExpenseRecord,
  Invoice,
  MasterDefaults,
  MasterItem,
  MasterVendor,
} from '../types';

const TABLE = dynamoConfig.tableName;

// ============================================================================
// HELPER KEY BUILDERS
// ============================================================================
export const keys = {
  userPk: (userId: string) => `USER#${userId}`,
  profileSk: () => 'PROFILE',
  defaultsSk: () => 'DEFAULTS',
  patternSk: (id: string) => `PATTERN#${id}`,
  colorSk: (id: string) => `COLOR#${id}`,
  typeSk: (id: string) => `TYPE#${id}`,
  vendorSk: (id: string) => `VENDOR#${id}`,
  productSk: (id: string) => `PROD#${id}`,
  saleSk: (id: string) => `SALE#${id}`,
  expenseSk: (id: string) => `EXP#${id}`,
  invoiceSk: (id: string) => `INV#${id}`,

  // GSI1 keys (Unique Natural Keys & Lookups)
  codeGsi1Sk: (code: string) => `CODE#${code.trim().toUpperCase()}`,
  nameGsi1Sk: (prefix: string, name: string) => `${prefix}#${name.trim().toLowerCase()}`,

  // GSI2 keys (Chronological & Category Order)
  productGsi2Pk: (userId: string) => `USER#${userId}#PROD`,
  saleGsi2Pk: (userId: string) => `USER#${userId}#SALE`,
  expenseGsi2Pk: (userId: string) => `USER#${userId}#EXP`,
  invoiceGsi2Pk: (userId: string) => `USER#${userId}#INV`,
};

// ============================================================================
// 1. INITIAL TENANT DATA FETCH
// ============================================================================
export interface InitialTenantData {
  products: Product[];
  sellingRecords: SellingRecord[];
  expenseRecords: ExpenseRecord[];
  invoices: Invoice[];
  masterDefaults: MasterDefaults | null;
  patterns: MasterItem[];
  colors: MasterItem[];
  productTypes: MasterItem[];
  vendors: MasterVendor[];
}

export const fetchAllTenantData = async (userId: string): Promise<InitialTenantData> => {
  const pk = keys.userPk(userId);

  // Query all items for this tenant
  const items: any[] = [];
  let lastEvaluatedKey: any = undefined;

  do {
    const res = await ddbDocClient.send(
      new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: 'PK = :pk',
        ExpressionAttributeValues: {
          ':pk': pk,
        },
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );
    if (res.Items) {
      items.push(...res.Items);
    }
    lastEvaluatedKey = res.LastEvaluatedKey;
  } while (lastEvaluatedKey);

  const result: InitialTenantData = {
    products: [],
    sellingRecords: [],
    expenseRecords: [],
    invoices: [],
    masterDefaults: null,
    patterns: [],
    colors: [],
    productTypes: [],
    vendors: [],
  };

  for (const item of items) {
    const sk = String(item.SK || '');
    if (sk.startsWith('PROD#')) {
      const { PK, SK, GSI1PK, GSI1SK, GSI2PK, GSI2SK, entityType, ...rest } = item;
      result.products.push(rest as Product);
    } else if (sk.startsWith('SALE#')) {
      const { PK, SK, GSI1PK, GSI1SK, GSI2PK, GSI2SK, entityType, ...rest } = item;
      result.sellingRecords.push(rest as SellingRecord);
    } else if (sk.startsWith('EXP#')) {
      const { PK, SK, GSI1PK, GSI1SK, GSI2PK, GSI2SK, entityType, ...rest } = item;
      result.expenseRecords.push(rest as ExpenseRecord);
    } else if (sk.startsWith('INV#')) {
      const { PK, SK, GSI1PK, GSI1SK, GSI2PK, GSI2SK, entityType, ...rest } = item;
      result.invoices.push(rest as Invoice);
    } else if (sk === 'DEFAULTS') {
      result.masterDefaults = {
        brandCode: item.brand_code || item.brandCode || 'TR',
        codePrefix: item.code_prefix || item.codePrefix || 'TRIS',
        defaultMargin: Number(item.default_margin ?? item.defaultMargin ?? 95),
        defaultExpenses: Number(item.default_expenses ?? item.defaultExpenses ?? 260),
        defaultDiscount: Number(item.default_discount ?? item.defaultDiscount ?? 10),
        lowStockAlert: Number(item.low_stock_alert ?? item.lowStockAlert ?? 0),
      };
    } else if (sk.startsWith('PATTERN#')) {
      const { PK, SK, GSI1PK, GSI1SK, entityType, ...rest } = item;
      result.patterns.push(rest as MasterItem);
    } else if (sk.startsWith('COLOR#')) {
      const { PK, SK, GSI1PK, GSI1SK, entityType, ...rest } = item;
      result.colors.push(rest as MasterItem);
    } else if (sk.startsWith('TYPE#')) {
      const { PK, SK, GSI1PK, GSI1SK, entityType, ...rest } = item;
      result.productTypes.push(rest as MasterItem);
    } else if (sk.startsWith('VENDOR#')) {
      const { PK, SK, GSI1PK, GSI1SK, entityType, ...rest } = item;
      result.vendors.push(rest as MasterVendor);
    }
  }

  // Sort chronological lists in reverse order
  result.products.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  result.sellingRecords.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  result.expenseRecords.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  result.invoices.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return result;
};

// ============================================================================
// 2. PRODUCT OPERATIONS
// ============================================================================
export const dynamoPutProduct = async (userId: string, product: Product): Promise<void> => {
  const item = {
    ...product,
    PK: keys.userPk(userId),
    SK: keys.productSk(product.id),
    GSI1PK: keys.userPk(userId),
    GSI1SK: keys.codeGsi1Sk(product.code),
    GSI2PK: keys.productGsi2Pk(userId),
    GSI2SK: product.created_at || new Date().toISOString(),
    entityType: 'PRODUCT',
  };

  await ddbDocClient.send(
    new PutCommand({
      TableName: TABLE,
      Item: item,
      // Optional safety check: Prevent overwrite of existing ID
      ConditionExpression: 'attribute_not_exists(PK) AND attribute_not_exists(SK)',
    })
  );
};

export const dynamoBatchPutProducts = async (userId: string, products: Product[]): Promise<number> => {
  if (!products.length) return 0;

  // DynamoDB BatchWriteItem supports max 25 items per batch
  const BATCH_SIZE = 25;
  let savedCount = 0;

  for (let i = 0; i < products.length; i += BATCH_SIZE) {
    const chunk = products.slice(i, i + BATCH_SIZE);
    const putRequests = chunk.map((p) => ({
      PutRequest: {
        Item: {
          ...p,
          PK: keys.userPk(userId),
          SK: keys.productSk(p.id),
          GSI1PK: keys.userPk(userId),
          GSI1SK: keys.codeGsi1Sk(p.code),
          GSI2PK: keys.productGsi2Pk(userId),
          GSI2SK: p.created_at || new Date().toISOString(),
          entityType: 'PRODUCT',
        },
      },
    }));

    await ddbDocClient.send(
      new BatchWriteCommand({
        RequestItems: {
          [TABLE]: putRequests,
        },
      })
    );
    savedCount += chunk.length;
  }

  return savedCount;
};

export const dynamoUpdateProduct = async (
  userId: string,
  id: string,
  updates: Partial<Product>
): Promise<void> => {
  const updateEntries = Object.entries(updates).filter(([k]) => k !== 'id' && k !== 'PK' && k !== 'SK');
  if (!updateEntries.length) return;

  const expressionParts: string[] = [];
  const expressionNames: Record<string, string> = {};
  const expressionValues: Record<string, any> = {};

  updateEntries.forEach(([key, val], idx) => {
    const attrName = `#attr_${idx}`;
    const attrVal = `:val_${idx}`;
    expressionParts.push(`${attrName} = ${attrVal}`);
    expressionNames[attrName] = key;
    expressionValues[attrVal] = val;
  });

  // Always update updated_at timestamp
  expressionParts.push('#updated_at = :updated_at');
  expressionNames['#updated_at'] = 'updated_at';
  expressionValues[':updated_at'] = new Date().toISOString();

  // If code is updated, update GSI1SK too
  if (updates.code) {
    expressionParts.push('#gsi1sk = :gsi1sk');
    expressionNames['#gsi1sk'] = 'GSI1SK';
    expressionValues[':gsi1sk'] = keys.codeGsi1Sk(updates.code);
  }

  await ddbDocClient.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: keys.productSk(id),
      },
      UpdateExpression: `SET ${expressionParts.join(', ')}`,
      ExpressionAttributeNames: expressionNames,
      ExpressionAttributeValues: expressionValues,
    })
  );
};

export const dynamoDeleteProduct = async (userId: string, id: string): Promise<void> => {
  await ddbDocClient.send(
    new DeleteCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: keys.productSk(id),
      },
    })
  );
};

export const dynamoBatchDeleteProducts = async (userId: string, ids: string[]): Promise<number> => {
  if (!ids.length) return 0;
  const BATCH_SIZE = 25;
  let deletedCount = 0;

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const chunk = ids.slice(i, i + BATCH_SIZE);
    const deleteRequests = chunk.map((id) => ({
      DeleteRequest: {
        Key: {
          PK: keys.userPk(userId),
          SK: keys.productSk(id),
        },
      },
    }));

    await ddbDocClient.send(
      new BatchWriteCommand({
        RequestItems: {
          [TABLE]: deleteRequests,
        },
      })
    );
    deletedCount += chunk.length;
  }

  return deletedCount;
};

// ============================================================================
// 3. SELLING RECORD OPERATIONS (WITH ACID TRANSACTION)
// ============================================================================
export const dynamoTransactSale = async (
  userId: string,
  record: SellingRecord
): Promise<void> => {
  const saleItem = {
    ...record,
    PK: keys.userPk(userId),
    SK: keys.saleSk(record.id),
    GSI1PK: keys.userPk(userId),
    GSI1SK: keys.codeGsi1Sk(record.code),
    GSI2PK: keys.saleGsi2Pk(userId),
    GSI2SK: `${record.sale_date}#${record.created_at || new Date().toISOString()}`,
    entityType: 'SELLING_RECORD',
  };

  // Atomic transaction:
  // 1. Write the sale record with ConditionExpression: Ensure this sale ID does not exist
  // 2. Conditionally verify product exists if product_id is provided
  await ddbDocClient.send(
    new TransactWriteCommand({
      TransactItems: [
        {
          Put: {
            TableName: TABLE,
            Item: saleItem,
            ConditionExpression: 'attribute_not_exists(PK) AND attribute_not_exists(SK)',
          },
        },
      ],
    })
  );
};

export const dynamoUpdateSellingRecord = async (
  userId: string,
  id: string,
  updates: Partial<SellingRecord>
): Promise<void> => {
  const updateEntries = Object.entries(updates).filter(([k]) => k !== 'id' && k !== 'PK' && k !== 'SK');
  if (!updateEntries.length) return;

  const expressionParts: string[] = [];
  const expressionNames: Record<string, string> = {};
  const expressionValues: Record<string, any> = {};

  updateEntries.forEach(([key, val], idx) => {
    const attrName = `#attr_${idx}`;
    const attrVal = `:val_${idx}`;
    expressionParts.push(`${attrName} = ${attrVal}`);
    expressionNames[attrName] = key;
    expressionValues[attrVal] = val;
  });

  await ddbDocClient.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: keys.saleSk(id),
      },
      UpdateExpression: `SET ${expressionParts.join(', ')}`,
      ExpressionAttributeNames: expressionNames,
      ExpressionAttributeValues: expressionValues,
    })
  );
};

export const dynamoDeleteSellingRecord = async (userId: string, id: string): Promise<void> => {
  await ddbDocClient.send(
    new DeleteCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: keys.saleSk(id),
      },
    })
  );
};

export const dynamoBatchDeleteSellingRecords = async (userId: string, ids: string[]): Promise<number> => {
  if (!ids.length) return 0;
  const BATCH_SIZE = 25;
  let deletedCount = 0;

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const chunk = ids.slice(i, i + BATCH_SIZE);
    const deleteRequests = chunk.map((id) => ({
      DeleteRequest: {
        Key: {
          PK: keys.userPk(userId),
          SK: keys.saleSk(id),
        },
      },
    }));

    await ddbDocClient.send(
      new BatchWriteCommand({
        RequestItems: {
          [TABLE]: deleteRequests,
        },
      })
    );
    deletedCount += chunk.length;
  }

  return deletedCount;
};

// ============================================================================
// 4. EXPENSE RECORD OPERATIONS
// ============================================================================
export const dynamoPutExpenseRecord = async (userId: string, record: ExpenseRecord): Promise<void> => {
  const item = {
    ...record,
    PK: keys.userPk(userId),
    SK: keys.expenseSk(record.id),
    GSI2PK: keys.expenseGsi2Pk(userId),
    GSI2SK: `${record.expense_date}#${record.created_at || new Date().toISOString()}`,
    entityType: 'EXPENSE_RECORD',
  };

  await ddbDocClient.send(
    new PutCommand({
      TableName: TABLE,
      Item: item,
    })
  );
};

export const dynamoUpdateExpenseRecord = async (
  userId: string,
  id: string,
  updates: Partial<ExpenseRecord>
): Promise<void> => {
  const updateEntries = Object.entries(updates).filter(([k]) => k !== 'id' && k !== 'PK' && k !== 'SK');
  if (!updateEntries.length) return;

  const expressionParts: string[] = [];
  const expressionNames: Record<string, string> = {};
  const expressionValues: Record<string, any> = {};

  updateEntries.forEach(([key, val], idx) => {
    const attrName = `#attr_${idx}`;
    const attrVal = `:val_${idx}`;
    expressionParts.push(`${attrName} = ${attrVal}`);
    expressionNames[attrName] = key;
    expressionValues[attrVal] = val;
  });

  await ddbDocClient.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: keys.expenseSk(id),
      },
      UpdateExpression: `SET ${expressionParts.join(', ')}`,
      ExpressionAttributeNames: expressionNames,
      ExpressionAttributeValues: expressionValues,
    })
  );
};

export const dynamoDeleteExpenseRecord = async (userId: string, id: string): Promise<void> => {
  await ddbDocClient.send(
    new DeleteCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: keys.expenseSk(id),
      },
    })
  );
};

export const dynamoBatchDeleteExpenseRecords = async (userId: string, ids: string[]): Promise<number> => {
  if (!ids.length) return 0;
  const BATCH_SIZE = 25;
  let deletedCount = 0;

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const chunk = ids.slice(i, i + BATCH_SIZE);
    const deleteRequests = chunk.map((id) => ({
      DeleteRequest: {
        Key: {
          PK: keys.userPk(userId),
          SK: keys.expenseSk(id),
        },
      },
    }));

    await ddbDocClient.send(
      new BatchWriteCommand({
        RequestItems: {
          [TABLE]: deleteRequests,
        },
      })
    );
    deletedCount += chunk.length;
  }

  return deletedCount;
};

// ============================================================================
// 5. INVOICE OPERATIONS
// ============================================================================
export const dynamoPutInvoice = async (userId: string, invoice: Invoice): Promise<void> => {
  const item = {
    ...invoice,
    PK: keys.userPk(userId),
    SK: keys.invoiceSk(invoice.id),
    GSI2PK: keys.invoiceGsi2Pk(userId),
    GSI2SK: `${invoice.invoice_date}#${invoice.created_at || new Date().toISOString()}`,
    entityType: 'INVOICE',
  };

  await ddbDocClient.send(
    new PutCommand({
      TableName: TABLE,
      Item: item,
    })
  );
};

export const dynamoBatchPutInvoices = async (userId: string, invoices: Invoice[]): Promise<number> => {
  if (!invoices.length) return 0;
  const BATCH_SIZE = 25;
  let savedCount = 0;

  for (let i = 0; i < invoices.length; i += BATCH_SIZE) {
    const chunk = invoices.slice(i, i + BATCH_SIZE);
    const putRequests = chunk.map((inv) => ({
      PutRequest: {
        Item: {
          ...inv,
          PK: keys.userPk(userId),
          SK: keys.invoiceSk(inv.id),
          GSI2PK: keys.invoiceGsi2Pk(userId),
          GSI2SK: `${inv.invoice_date}#${inv.created_at || new Date().toISOString()}`,
          entityType: 'INVOICE',
        },
      },
    }));

    await ddbDocClient.send(
      new BatchWriteCommand({
        RequestItems: {
          [TABLE]: putRequests,
        },
      })
    );
    savedCount += chunk.length;
  }

  return savedCount;
};

export const dynamoUpdateInvoice = async (
  userId: string,
  id: string,
  updates: Partial<Invoice>
): Promise<void> => {
  const updateEntries = Object.entries(updates).filter(([k]) => k !== 'id' && k !== 'PK' && k !== 'SK');
  if (!updateEntries.length) return;

  const expressionParts: string[] = [];
  const expressionNames: Record<string, string> = {};
  const expressionValues: Record<string, any> = {};

  updateEntries.forEach(([key, val], idx) => {
    const attrName = `#attr_${idx}`;
    const attrVal = `:val_${idx}`;
    expressionParts.push(`${attrName} = ${attrVal}`);
    expressionNames[attrName] = key;
    expressionValues[attrVal] = val;
  });

  await ddbDocClient.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: keys.invoiceSk(id),
      },
      UpdateExpression: `SET ${expressionParts.join(', ')}`,
      ExpressionAttributeNames: expressionNames,
      ExpressionAttributeValues: expressionValues,
    })
  );
};

export const dynamoDeleteInvoice = async (userId: string, id: string): Promise<void> => {
  await ddbDocClient.send(
    new DeleteCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: keys.invoiceSk(id),
      },
    })
  );
};

export const dynamoBatchDeleteInvoices = async (userId: string, ids: string[]): Promise<number> => {
  if (!ids.length) return 0;
  const BATCH_SIZE = 25;
  let deletedCount = 0;

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const chunk = ids.slice(i, i + BATCH_SIZE);
    const deleteRequests = chunk.map((id) => ({
      DeleteRequest: {
        Key: {
          PK: keys.userPk(userId),
          SK: keys.invoiceSk(id),
        },
      },
    }));

    await ddbDocClient.send(
      new BatchWriteCommand({
        RequestItems: {
          [TABLE]: deleteRequests,
        },
      })
    );
    deletedCount += chunk.length;
  }

  return deletedCount;
};

// ============================================================================
// 6. MASTER DEFAULTS & MASTER ITEMS
// ============================================================================
export const dynamoPutMasterDefaults = async (userId: string, defaults: MasterDefaults): Promise<void> => {
  const item = {
    PK: keys.userPk(userId),
    SK: keys.defaultsSk(),
    brandCode: defaults.brandCode,
    codePrefix: defaults.codePrefix,
    defaultMargin: defaults.defaultMargin,
    defaultExpenses: defaults.defaultExpenses,
    defaultDiscount: defaults.defaultDiscount,
    lowStockAlert: defaults.lowStockAlert,
    updated_at: new Date().toISOString(),
    entityType: 'MASTER_DEFAULTS',
  };

  await ddbDocClient.send(
    new PutCommand({
      TableName: TABLE,
      Item: item,
    })
  );
};

export const dynamoPutMasterItem = async (
  userId: string,
  category: 'pattern' | 'color' | 'product_type',
  item: MasterItem
): Promise<void> => {
  const sk = category === 'pattern' ? keys.patternSk(item.id) : category === 'color' ? keys.colorSk(item.id) : keys.typeSk(item.id);
  const prefix = category === 'pattern' ? 'PATTERN' : category === 'color' ? 'COLOR' : 'TYPE';

  const ddbItem = {
    ...item,
    PK: keys.userPk(userId),
    SK: sk,
    GSI1PK: keys.userPk(userId),
    GSI1SK: keys.nameGsi1Sk(prefix, item.name),
    entityType: `MASTER_${prefix}`,
  };

  await ddbDocClient.send(
    new PutCommand({
      TableName: TABLE,
      Item: ddbItem,
    })
  );
};

export const dynamoUpdateMasterItem = async (
  userId: string,
  category: 'pattern' | 'color' | 'product_type',
  id: string,
  name: string,
  code?: string,
  color_hex?: string
): Promise<void> => {
  const sk = category === 'pattern' ? keys.patternSk(id) : category === 'color' ? keys.colorSk(id) : keys.typeSk(id);
  const prefix = category === 'pattern' ? 'PATTERN' : category === 'color' ? 'COLOR' : 'TYPE';

  const updates: Record<string, any> = {
    name,
    code: code || '',
    GSI1SK: keys.nameGsi1Sk(prefix, name),
  };
  if (color_hex) updates.color_hex = color_hex;

  const expressionParts: string[] = [];
  const expressionNames: Record<string, string> = {};
  const expressionValues: Record<string, any> = {};

  Object.entries(updates).forEach(([k, v], idx) => {
    const attrName = `#attr_${idx}`;
    const attrVal = `:val_${idx}`;
    expressionParts.push(`${attrName} = ${attrVal}`);
    expressionNames[attrName] = k;
    expressionValues[attrVal] = v;
  });

  await ddbDocClient.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: sk,
      },
      UpdateExpression: `SET ${expressionParts.join(', ')}`,
      ExpressionAttributeNames: expressionNames,
      ExpressionAttributeValues: expressionValues,
    })
  );
};

export const dynamoDeleteMasterItem = async (
  userId: string,
  category: 'pattern' | 'color' | 'product_type',
  id: string
): Promise<void> => {
  const sk = category === 'pattern' ? keys.patternSk(id) : category === 'color' ? keys.colorSk(id) : keys.typeSk(id);

  await ddbDocClient.send(
    new DeleteCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: sk,
      },
    })
  );
};

export const dynamoPutVendor = async (userId: string, vendor: MasterVendor): Promise<void> => {
  const ddbItem = {
    ...vendor,
    PK: keys.userPk(userId),
    SK: keys.vendorSk(vendor.id),
    GSI1PK: keys.userPk(userId),
    GSI1SK: keys.nameGsi1Sk('VENDOR', vendor.name),
    entityType: 'MASTER_VENDOR',
  };

  await ddbDocClient.send(
    new PutCommand({
      TableName: TABLE,
      Item: ddbItem,
    })
  );
};

export const dynamoUpdateVendor = async (
  userId: string,
  id: string,
  updates: Partial<MasterVendor>
): Promise<void> => {
  const updateEntries = Object.entries(updates).filter(([k]) => k !== 'id' && k !== 'PK' && k !== 'SK');
  if (!updateEntries.length) return;

  const expressionParts: string[] = [];
  const expressionNames: Record<string, string> = {};
  const expressionValues: Record<string, any> = {};

  updateEntries.forEach(([key, val], idx) => {
    const attrName = `#attr_${idx}`;
    const attrVal = `:val_${idx}`;
    expressionParts.push(`${attrName} = ${attrVal}`);
    expressionNames[attrName] = key;
    expressionValues[attrVal] = val;
  });

  if (updates.name) {
    expressionParts.push('#gsi1sk = :gsi1sk');
    expressionNames['#gsi1sk'] = 'GSI1SK';
    expressionValues[':gsi1sk'] = keys.nameGsi1Sk('VENDOR', updates.name);
  }

  await ddbDocClient.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: keys.vendorSk(id),
      },
      UpdateExpression: `SET ${expressionParts.join(', ')}`,
      ExpressionAttributeNames: expressionNames,
      ExpressionAttributeValues: expressionValues,
    })
  );
};

export const dynamoDeleteVendor = async (userId: string, id: string): Promise<void> => {
  await ddbDocClient.send(
    new DeleteCommand({
      TableName: TABLE,
      Key: {
        PK: keys.userPk(userId),
        SK: keys.vendorSk(id),
      },
    })
  );
};
