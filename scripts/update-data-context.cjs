const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('src/contexts/DataContext.tsx');
let code = fs.readFileSync(targetFile, 'utf8');

// 1. Replace Supabase import with DynamoDB client import
code = code.replace(
  "import { supabase, isSupabaseConfigured } from '../config/supabase';",
  "import { dynamoClient } from '../services/dynamoClientService';"
);

// 2. State & isConfigured
code = code.replace(
  "const isConfigured = isSupabaseConfigured();",
  "const [dynamoReady, setDynamoReady] = useState(false);"
);

// 3. Initial fetch
const oldFetchStart = code.indexOf('// Fetch initial data');
const oldFetchEnd = code.indexOf('// Sync to local storage');
if (oldFetchStart !== -1 && oldFetchEnd !== -1) {
  const oldFetch = code.substring(oldFetchStart, oldFetchEnd);

  const newFetch = `// Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const status = await dynamoClient.checkStatus();
        setDynamoReady(status.configured);
        if (status.configured && user) {
          const init = await dynamoClient.fetchInitialData(user.id);
          if (init.data) {
            if (init.data.products?.length) setProducts(init.data.products);
            if (init.data.sellingRecords?.length) setSellingRecords(init.data.sellingRecords);
            if (init.data.expenseRecords?.length) setExpenseRecords(init.data.expenseRecords);
            if (init.data.invoices?.length) setInvoices(init.data.invoices);
            if (init.data.masterDefaults) setMasterDefaults(init.data.masterDefaults);
            if (init.data.patterns?.length) setPatterns(init.data.patterns);
            if (init.data.colors?.length) setColors(init.data.colors);
            if (init.data.productTypes?.length) setProductTypes(init.data.productTypes);
            if (init.data.vendors?.length) setVendors(init.data.vendors);
            setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn('DynamoDB fetch failed, falling back to local store:', err);
      }
      loadFromLocalFallback();
      setLoading(false);
    };

    const loadFromLocalFallback = () => {
      setProducts(loadLocal<Product[]>('products', []));
      setSellingRecords(loadLocal<SellingRecord[]>('selling', []));
      setExpenseRecords(loadLocal<ExpenseRecord[]>('expenses', []));
      setInvoices(loadLocal<Invoice[]>('invoices', []));
      setMasterDefaults(loadLocal<MasterDefaults>('master_defaults', DEFAULT_MASTER));
      setPatterns(loadLocal<MasterItem[]>('patterns', []));
      setColors(loadLocal<MasterItem[]>('colors', []));
      setProductTypes(loadLocal<MasterItem[]>('product_types', []));
      setVendors(loadLocal<MasterVendor[]>('vendors', []));
      setDefaultExpenseHeads(loadLocal<ExpenseItem[]>('expense_heads', INITIAL_EXPENSE_HEADS));
    };

    fetchData();
  }, [user]);

  `;

  code = code.replace(oldFetch, newFetch);
}

// 4. Product operations
code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('products'\)\.insert\([\s\S]*?\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.addProduct(user.id, newProduct);
      if (!res.success) {
        error(\`Failed to save to database: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('products'\)\.insert\(dbPayload\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.addProductsBatch(user.id, validItems);
      if (res.error) {
        error(\`Failed to import batch to database: \${res.error}\`);
        return 0;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase[\s\S]*?\.from\('products'\)[\s\S]*?\.update\(updates\)[\s\S]*?\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.updateProduct(user.id, id, updates);
      if (!res.success) {
        error(\`Update failed: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('products'\)\.delete\(\)\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.deleteProduct(user.id, id);
      if (!res.success) {
        error(\`Failed to delete: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('products'\)\.delete\(\)\.in\('id', deletableIds\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.deleteProductsBulk(user.id, deletableIds);
      if (res.error) {
        error(\`Bulk delete failed: \${res.error}\`);
        return 0;
      }
    }`
);

// 5. Selling operations
code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('selling_records'\)\.insert\([\s\S]*?\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.addSellingRecord(user.id, newRecord);
      if (!res.success) {
        error(\`Failed to record sale: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase[\s\S]*?\.from\('selling_records'\)[\s\S]*?\.update\(updates\)[\s\S]*?\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.updateSellingRecord(user.id, id, updates);
      if (!res.success) {
        error(\`Update failed: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('selling_records'\)\.delete\(\)\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.deleteSellingRecord(user.id, id);
      if (!res.success) {
        error(\`Delete failed: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('selling_records'\)\.delete\(\)\.in\('id', ids\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.deleteSellingRecordsBulk(user.id, ids);
      if (res.error) {
        error(\`Bulk delete failed: \${res.error}\`);
        return 0;
      }
    }`
);

// 6. Expense operations
code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('expense_records'\)\.insert\([\s\S]*?\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.addExpenseRecord(user.id, newRecord);
      if (!res.success) {
        error(\`Failed to save expense: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase[\s\S]*?\.from\('expense_records'\)[\s\S]*?\.update\(updates\)[\s\S]*?\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.updateExpenseRecord(user.id, id, updates);
      if (!res.success) {
        error(\`Failed to update expense: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('expense_records'\)\.delete\(\)\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.deleteExpenseRecord(user.id, id);
      if (!res.success) {
        error(\`Delete failed: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('expense_records'\)\.delete\(\)\.in\('id', ids\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.deleteExpenseRecordsBulk(user.id, ids);
      if (res.error) {
        error(\`Bulk delete failed: \${res.error}\`);
        return 0;
      }
    }`
);

// 7. Invoice operations
code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('invoices'\)\.insert\([\s\S]*?\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.addInvoice(user.id, newInvoice);
      if (!res.success) {
        error(\`Failed to save invoice: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('invoices'\)\.insert\(inserts\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.addInvoicesBatch(user.id, created);
      if (res.error) {
        error(\`Failed to batch save invoices: \${res.error}\`);
        return 0;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('invoices'\)\.update\(updates\)\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.updateInvoice(user.id, id, updates);
      if (!res.success) {
        error(\`Update failed: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('invoices'\)\.delete\(\)\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.deleteInvoice(user.id, id);
      if (!res.success) {
        error(\`Delete failed: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('invoices'\)\.delete\(\)\.in\('id', ids\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.deleteInvoicesBulk(user.id, ids);
      if (res.error) {
        error(\`Bulk delete failed: \${res.error}\`);
        return 0;
      }
    }`
);

// 8. Master defaults
code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase[\s\S]*?\.from\('master_defaults'\)[\s\S]*?\.upsert\([\s\S]*?\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.updateMasterDefaults(user.id, newDefaults);
      if (!res.success) {
        error(\`Failed to update defaults: \${res.error}\`);
        return false;
      }
    }`
);

// 9. Master item
code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\(tableMap\[category\]\)\.insert\([\s\S]*?\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.addMasterItem(user.id, category, newItem);
      if (!res.success) {
        error(\`Could not add \${category}: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase[\s\S]*?\.from\(tableMap\[category\]\)[\s\S]*?\.update\(\{ name: trimmedName, code: code\?\.trim\(\) \|\| '' \}\)[\s\S]*?\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.updateMasterItem(user.id, category, id, trimmedName, code?.trim() || '', color_hex);
      if (!res.success) {
        error(\`Could not update \${category}: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\(tableMap\[category\]\)\.delete\(\)\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.deleteMasterItem(user.id, category, id);
      if (!res.success) {
        error(\`Delete failed: \${res.error}\`);
        return false;
      }
    }`
);

// 10. Vendor
code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('master_vendors'\)\.insert\([\s\S]*?\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.addVendor(user.id, newVendor);
      if (!res.success) {
        error(\`Failed to add vendor: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase[\s\S]*?\.from\('master_vendors'\)[\s\S]*?\.update\(updates\)[\s\S]*?\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.updateVendor(user.id, id, updates);
      if (!res.success) {
        error(\`Update failed: \${res.error}\`);
        return false;
      }
    }`
);

code = code.replace(
  /if \(isConfigured && user\) \{[\s\S]*?const \{ error: dbError \} = await supabase\.from\('master_vendors'\)\.delete\(\)\.eq\('id', id\);[\s\S]*?if \(dbError\) \{[\s\S]*?\}[\s\S]*?\}/,
  `if (dynamoReady && user) {
      const res = await dynamoClient.deleteVendor(user.id, id);
      if (!res.success) {
        error(\`Delete failed: \${res.error}\`);
        return false;
      }
    }`
);

fs.writeFileSync(targetFile, code, 'utf8');
console.log('Successfully updated src/contexts/DataContext.tsx to AWS DynamoDB!');
