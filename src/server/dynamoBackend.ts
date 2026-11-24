/**
 * Secure Backend API Router for AWS DynamoDB Operations
 * 
 * Executes strictly on the backend/server side (Vite dev middleware or Node HTTP server).
 * Receives requests from the authenticated frontend and executes DynamoDB SDK operations
 * with least-privilege IAM permissions.
 * Never exposes AWS credentials to the frontend browser bundle.
 */

import {
  fetchAllTenantData,
  dynamoPutProduct,
  dynamoBatchPutProducts,
  dynamoUpdateProduct,
  dynamoDeleteProduct,
  dynamoBatchDeleteProducts,
  dynamoTransactSale,
  dynamoUpdateSellingRecord,
  dynamoDeleteSellingRecord,
  dynamoBatchDeleteSellingRecords,
  dynamoPutExpenseRecord,
  dynamoUpdateExpenseRecord,
  dynamoDeleteExpenseRecord,
  dynamoBatchDeleteExpenseRecords,
  dynamoPutInvoice,
  dynamoBatchPutInvoices,
  dynamoUpdateInvoice,
  dynamoDeleteInvoice,
  dynamoBatchDeleteInvoices,
  dynamoPutMasterDefaults,
  dynamoPutMasterItem,
  dynamoUpdateMasterItem,
  dynamoDeleteMasterItem,
  dynamoPutVendor,
  dynamoUpdateVendor,
  dynamoDeleteVendor,
} from '../services/dynamoService';
import { isDynamoConfigured, dynamoConfig } from '../config/dynamodb';

const readJsonBody = async (req: any): Promise<any> => {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: any) => {
      body += chunk;
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
};

const sendJson = (res: any, statusCode: number, data: any) => {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
};

export const handleDynamoApiRequest = async (
  req: any,
  res: any
): Promise<boolean> => {
  const url = req.url || '';
  if (!url.startsWith('/api/dynamo')) {
    return false; // Not a DynamoDB API request
  }

  const pathname = url.split('?')[0];
  const searchParams = new URLSearchParams(url.includes('?') ? url.split('?')[1] : '');

  // 1. Health & Config Status Check
  if (pathname === '/api/dynamo/status') {
    sendJson(res, 200, {
      configured: isDynamoConfigured(),
      region: dynamoConfig.region,
      tableName: dynamoConfig.tableName,
      endpoint: dynamoConfig.endpoint || 'AWS Cloud Native',
      status: 'ONLINE',
    });
    return true;
  }

  if (!isDynamoConfigured()) {
    sendJson(res, 503, {
      error: 'AWS DynamoDB is not configured in this environment. Falling back to local offline storage.',
    });
    return true;
  }

  try {
    // 2. Initial Tenant Data Fetch
    if (pathname === '/api/dynamo/init-data' && req.method === 'GET') {
      const userId = searchParams.get('userId') || '00000000-0000-0000-0000-000000000001';
      const data = await fetchAllTenantData(userId);
      sendJson(res, 200, data);
      return true;
    }

    // Read payload for POST / PUT / DELETE
    const body = await readJsonBody(req);
    const userId = body.userId || searchParams.get('userId') || '00000000-0000-0000-0000-000000000001';

    // 3. Product Operations
    if (pathname === '/api/dynamo/product') {
      if (req.method === 'POST') {
        await dynamoPutProduct(userId, body.product);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'PUT') {
        await dynamoUpdateProduct(userId, body.id, body.updates);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'DELETE') {
        await dynamoDeleteProduct(userId, body.id);
        sendJson(res, 200, { success: true });
        return true;
      }
    }

    if (pathname === '/api/dynamo/products-batch' && req.method === 'POST') {
      const count = await dynamoBatchPutProducts(userId, body.products);
      sendJson(res, 200, { success: true, count });
      return true;
    }

    if (pathname === '/api/dynamo/products-bulk-delete' && req.method === 'POST') {
      const count = await dynamoBatchDeleteProducts(userId, body.ids);
      sendJson(res, 200, { success: true, count });
      return true;
    }

    // 4. Selling Operations (with ACID transaction)
    if (pathname === '/api/dynamo/sale') {
      if (req.method === 'POST') {
        await dynamoTransactSale(userId, body.record);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'PUT') {
        await dynamoUpdateSellingRecord(userId, body.id, body.updates);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'DELETE') {
        await dynamoDeleteSellingRecord(userId, body.id);
        sendJson(res, 200, { success: true });
        return true;
      }
    }

    if (pathname === '/api/dynamo/sales-bulk-delete' && req.method === 'POST') {
      const count = await dynamoBatchDeleteSellingRecords(userId, body.ids);
      sendJson(res, 200, { success: true, count });
      return true;
    }

    // 5. Expense Operations
    if (pathname === '/api/dynamo/expense') {
      if (req.method === 'POST') {
        await dynamoPutExpenseRecord(userId, body.record);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'PUT') {
        await dynamoUpdateExpenseRecord(userId, body.id, body.updates);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'DELETE') {
        await dynamoDeleteExpenseRecord(userId, body.id);
        sendJson(res, 200, { success: true });
        return true;
      }
    }

    if (pathname === '/api/dynamo/expenses-bulk-delete' && req.method === 'POST') {
      const count = await dynamoBatchDeleteExpenseRecords(userId, body.ids);
      sendJson(res, 200, { success: true, count });
      return true;
    }

    // 6. Invoice Operations
    if (pathname === '/api/dynamo/invoice') {
      if (req.method === 'POST') {
        await dynamoPutInvoice(userId, body.invoice);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'PUT') {
        await dynamoUpdateInvoice(userId, body.id, body.updates);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'DELETE') {
        await dynamoDeleteInvoice(userId, body.id);
        sendJson(res, 200, { success: true });
        return true;
      }
    }

    if (pathname === '/api/dynamo/invoices-batch' && req.method === 'POST') {
      const count = await dynamoBatchPutInvoices(userId, body.invoices);
      sendJson(res, 200, { success: true, count });
      return true;
    }

    if (pathname === '/api/dynamo/invoices-bulk-delete' && req.method === 'POST') {
      const count = await dynamoBatchDeleteInvoices(userId, body.ids);
      sendJson(res, 200, { success: true, count });
      return true;
    }

    // 7. Master Operations
    if (pathname === '/api/dynamo/master-defaults' && req.method === 'POST') {
      await dynamoPutMasterDefaults(userId, body.defaults);
      sendJson(res, 200, { success: true });
      return true;
    }

    if (pathname === '/api/dynamo/master-item') {
      if (req.method === 'POST') {
        await dynamoPutMasterItem(userId, body.category, body.item);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'PUT') {
        await dynamoUpdateMasterItem(userId, body.category, body.id, body.name, body.code, body.color_hex);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'DELETE') {
        await dynamoDeleteMasterItem(userId, body.category, body.id);
        sendJson(res, 200, { success: true });
        return true;
      }
    }

    if (pathname === '/api/dynamo/vendor') {
      if (req.method === 'POST') {
        await dynamoPutVendor(userId, body.vendor);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'PUT') {
        await dynamoUpdateVendor(userId, body.id, body.updates);
        sendJson(res, 200, { success: true });
        return true;
      }
      if (req.method === 'DELETE') {
        await dynamoDeleteVendor(userId, body.id);
        sendJson(res, 200, { success: true });
        return true;
      }
    }

    sendJson(res, 404, { error: `Endpoint not found: ${req.method} ${pathname}` });
    return true;
  } catch (error: any) {
    console.error('DynamoDB API Route Error:', error);
    sendJson(res, 500, {
      error: error.message || 'Internal DynamoDB Error',
      name: error.name || 'DynamoDBException',
    });
    return true;
  }
};
