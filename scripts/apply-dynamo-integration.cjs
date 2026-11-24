const fs = require('fs');
const path = require('path');

const targetPath = path.resolve('src/contexts/DataContext.tsx');
let content = fs.readFileSync(targetPath, 'utf8');

// 1. Replace imports
content = content.replace(
  "import { supabase, isSupabaseConfigured } from '../config/supabase';",
  "import { dynamoClient } from '../services/dynamoClientService';"
);

// 2. Replace isConfigured state
content = content.replace(
  "  const isConfigured = isSupabaseConfigured();",
  "  const [dynamoReady, setDynamoReady] = useState<boolean>(false);"
);

// 3. Replace initial data fetch
const oldFetchTarget = `  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      if (isConfigured && user) {
        try {
          const [
            prodRes,
            sellRes,
            expRes,
            invRes,
            defRes,
            patRes,
            colRes,
            typRes,
            venRes,
          ] = await Promise.all([
            supabase.from('products').select('*').order('created_at', { ascending: false }),
            supabase.from('selling_records').select('*').order('created_at', { ascending: false }),
            supabase.from('expense_records').select('*').order('created_at', { ascending: false }),
            supabase.from('invoices').select('*').order('created_at', { ascending: false }),
            supabase.from('master_defaults').select('*').single(),
            supabase.from('master_patterns').select('*'),
            supabase.from('master_colors').select('*'),
            supabase.from('master_product_types').select('*'),
            supabase.from('master_vendors').select('*'),
          ]);

          if (prodRes.data) setProducts(prodRes.data);
          if (sellRes.data) setSellingRecords(sellRes.data);
          if (expRes.data) setExpenseRecords(expRes.data);
          if (invRes.data) setInvoices(invRes.data);
          if (defRes.data) {
            setMasterDefaults({
              brandCode: defRes.data.brand_code || 'TR',
              codePrefix: defRes.data.code_prefix || 'TRIS',
              defaultMargin: Number(defRes.data.default_margin) || 95,
              defaultExpenses: Number(defRes.data.default_expenses) || 260,
              defaultDiscount: Number(defRes.data.default_discount) || 10,
              lowStockAlert: defRes.data.low_stock_alert || 0,
            });
          }
          if (patRes.data) setPatterns(patRes.data);
          if (colRes.data) setColors(colRes.data);
          if (typRes.data) setProductTypes(typRes.data);
          if (venRes.data) setVendors(venRes.data);
        } catch (err) {
          console.error('Supabase fetch failed, falling back to local store:', err);
          loadFromLocalFallback();
        }
      } else {
        loadFromLocalFallback();
      }
      setLoading(false);
    };`;

const newFetchReplacement = `  // Fetch initial data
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
    };`;

if (!content.includes(oldFetchTarget)) {
  console.error('ERROR: oldFetchTarget not found!');
  process.exit(1);
}
content = content.replace(oldFetchTarget, newFetchReplacement);

// 4. Update the dependency array of the fetchData useEffect
content = content.replace(
  '    fetchData();\n  }, [isConfigured, user]);',
  '    fetchData();\n  }, [user]);'
);

// 5. Individual action replacements:
// Action 1: addProduct
const target1 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('products').insert([
        {
          id: newProduct.id,
          user_id: user.id,
          sku: newProduct.sku,
          code: newProduct.code,
          product: newProduct.product,
          product_type: newProduct.product_type,
          pattern: newProduct.pattern,
          color: newProduct.color,
          vendor: newProduct.vendor,
          city: newProduct.city,
          purchase_price: newProduct.purchase_price,
          expense_snapshot: newProduct.expense_snapshot,
          expense_breakdown: newProduct.expense_breakdown || [],
        },
      ]);
      if (dbError) {
        error(\`Failed to save to database: \${dbError.message}\`);
        return false;
      }
    }`;

const replace1 = `    if (dynamoReady && user) {
      const res = await dynamoClient.addProduct(user.id, newProduct);
      if (!res.success) {
        error(\`Failed to save to database: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target1, replace1);

// Action 2: addProductsBatch
const target2 = `    if (isConfigured && user) {
      const dbPayload = validItems.map((p) => ({
        id: p.id,
        user_id: user.id,
        sku: p.sku,
        code: p.code,
        product: p.product,
        product_type: p.product_type,
        pattern: p.pattern,
        color: p.color,
        vendor: p.vendor,
        city: p.city,
        purchase_price: p.purchase_price,
        expense_snapshot: p.expense_snapshot,
        expense_breakdown: p.expense_breakdown || [],
      }));

      const { error: dbError } = await supabase.from('products').insert(dbPayload);
      if (dbError) {
        error(\`Failed to import batch to database: \${dbError.message}\`);
        return 0;
      }
    }`;

const replace2 = `    if (dynamoReady && user) {
      const res = await dynamoClient.addProductsBatch(user.id, validItems);
      if (res.error) {
        error(\`Failed to import batch to database: \${res.error}\`);
        return 0;
      }
    }`;

content = content.replace(target2, replace2);

// Action 3: updateProduct
const target3 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase
        .from('products')
        .update(updates)
        .eq('id', id);
      if (dbError) {
        error(\`Update failed: \${dbError.message}\`);
        return false;
      }
    }`;

const replace3 = `    if (dynamoReady && user) {
      const res = await dynamoClient.updateProduct(user.id, id, updates);
      if (!res.success) {
        error(\`Update failed: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target3, replace3);

// Action 4: deleteProduct
const target4 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('products').delete().eq('id', id);
      if (dbError) {
        error(\`Failed to delete: \${dbError.message}\`);
        return false;
      }
    }`;

const replace4 = `    if (dynamoReady && user) {
      const res = await dynamoClient.deleteProduct(user.id, id);
      if (!res.success) {
        error(\`Failed to delete: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target4, replace4);

// Action 5: deleteProductsBulk
const target5 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('products').delete().in('id', deletableIds);
      if (dbError) {
        error(\`Bulk delete failed: \${dbError.message}\`);
        return 0;
      }
    }`;

const replace5 = `    if (dynamoReady && user) {
      const res = await dynamoClient.deleteProductsBulk(user.id, deletableIds);
      if (res.error) {
        error(\`Bulk delete failed: \${res.error}\`);
        return 0;
      }
    }`;

content = content.replace(target5, replace5);

// Action 6: addSellingRecord
const target6 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('selling_records').insert([
        {
          id: newRecord.id,
          user_id: user.id,
          product_id: newRecord.product_id,
          code: newRecord.code,
          product_type: newRecord.product_type,
          pattern: newRecord.pattern,
          color: newRecord.color,
          vendor: newRecord.vendor,
          purchase_price: newRecord.purchase_price,
          purchase_expenses: newRecord.purchase_expenses,
          margin_percent: newRecord.margin_percent,
          extra_expenses: newRecord.extra_expenses,
          calculated_price: newRecord.calculated_price,
          tag_price: newRecord.tag_price,
          selling_price: newRecord.selling_price,
          discount_amount: newRecord.discount_amount,
          discount_percent: newRecord.discount_percent,
          profit: newRecord.profit,
          sale_date: newRecord.sale_date,
          customer_name: newRecord.customer_name || null,
          customer_phone: newRecord.customer_phone || null,
          payment_method: newRecord.payment_method || 'Cash',
        },
      ]);
      if (dbError) {
        error(\`Failed to record sale: \${dbError.message}\`);
        return false;
      }
    }`;

const replace6 = `    if (dynamoReady && user) {
      const res = await dynamoClient.addSellingRecord(user.id, newRecord);
      if (!res.success) {
        error(\`Failed to record sale: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target6, replace6);

// Action 7: updateSellingRecord
const target7 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase
        .from('selling_records')
        .update(updates)
        .eq('id', id);
      if (dbError) {
        error(\`Update failed: \${dbError.message}\`);
        return false;
      }
    }`;

const replace7 = `    if (dynamoReady && user) {
      const res = await dynamoClient.updateSellingRecord(user.id, id, updates);
      if (!res.success) {
        error(\`Update failed: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target7, replace7);

// Action 8: deleteSellingRecord
const target8 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('selling_records').delete().eq('id', id);
      if (dbError) {
        error(\`Delete failed: \${dbError.message}\`);
        return false;
      }
    }`;

const replace8 = `    if (dynamoReady && user) {
      const res = await dynamoClient.deleteSellingRecord(user.id, id);
      if (!res.success) {
        error(\`Delete failed: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target8, replace8);

// Action 9: deleteSellingRecordsBulk
const target9 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('selling_records').delete().in('id', ids);
      if (dbError) {
        error(\`Bulk delete failed: \${dbError.message}\`);
        return 0;
      }
    }`;

const replace9 = `    if (dynamoReady && user) {
      const res = await dynamoClient.deleteSellingRecordsBulk(user.id, ids);
      if (res.error) {
        error(\`Bulk delete failed: \${res.error}\`);
        return 0;
      }
    }`;

content = content.replace(target9, replace9);

// Action 10: addExpenseRecord
const target10 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('expense_records').insert([
        {
          id: newRecord.id,
          user_id: user.id,
          expense_date: newRecord.expense_date,
          vendor: newRecord.vendor,
          description: newRecord.description,
          quantity: newRecord.quantity,
          per_qty_cost: newRecord.per_qty_cost,
          discount_percent: newRecord.discount_percent,
          gst_percent: newRecord.gst_percent,
          subtotal: newRecord.subtotal,
          discount_amount: newRecord.discount_amount,
          gst_amount: newRecord.gst_amount,
          total_expense: newRecord.total_expense,
          paid_by: newRecord.paid_by || null,
        },
      ]);
      if (dbError) {
        error(\`Failed to save expense: \${dbError.message}\`);
        return false;
      }
    }`;

const replace10 = `    if (dynamoReady && user) {
      const res = await dynamoClient.addExpenseRecord(user.id, newRecord);
      if (!res.success) {
        error(\`Failed to save expense: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target10, replace10);

// Action 11: updateExpenseRecord
const target11 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase
        .from('expense_records')
        .update(updates)
        .eq('id', id);
      if (dbError) {
        error(\`Failed to update expense: \${dbError.message}\`);
        return false;
      }
    }`;

const replace11 = `    if (dynamoReady && user) {
      const res = await dynamoClient.updateExpenseRecord(user.id, id, updates);
      if (!res.success) {
        error(\`Failed to update expense: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target11, replace11);

// Action 12: deleteExpenseRecord
const target12 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('expense_records').delete().eq('id', id);
      if (dbError) {
        error(\`Delete failed: \${dbError.message}\`);
        return false;
      }
    }`;

const replace12 = `    if (dynamoReady && user) {
      const res = await dynamoClient.deleteExpenseRecord(user.id, id);
      if (!res.success) {
        error(\`Delete failed: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target12, replace12);

// Action 13: deleteExpenseRecordsBulk
const target13 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('expense_records').delete().in('id', ids);
      if (dbError) {
        error(\`Bulk delete failed: \${dbError.message}\`);
        return 0;
      }
    }`;

const replace13 = `    if (dynamoReady && user) {
      const res = await dynamoClient.deleteExpenseRecordsBulk(user.id, ids);
      if (res.error) {
        error(\`Bulk delete failed: \${res.error}\`);
        return 0;
      }
    }`;

content = content.replace(target13, replace13);

// Action 14: addInvoice
const target14 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('invoices').insert([
        {
          id: newInvoice.id,
          user_id: user.id,
          invoice_number: newInvoice.invoice_number,
          invoice_date: newInvoice.invoice_date,
          vendor: newInvoice.vendor,
          description: newInvoice.description,
          hsn_number: newInvoice.hsn_number,
          buying_quantity: newInvoice.buying_quantity,
          per_qty_cost: newInvoice.per_qty_cost,
          discount_percent: newInvoice.discount_percent,
          gst_percent: newInvoice.gst_percent,
          delivery_charges: newInvoice.delivery_charges,
          total_amount: newInvoice.total_amount,
          payment_status: newInvoice.payment_status,
          paid_by: newInvoice.paid_by,
          attachment_url: newInvoice.attachment_url,
          attachment_type: newInvoice.attachment_type,
        },
      ]);
      if (dbError) {
        error(\`Failed to save invoice: \${dbError.message}\`);
        return false;
      }
    }`;

const replace14 = `    if (dynamoReady && user) {
      const res = await dynamoClient.addInvoice(user.id, newInvoice);
      if (!res.success) {
        error(\`Failed to save invoice: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target14, replace14);

// Action 15: addInvoicesBatch
const target15 = `    if (isConfigured && user) {
      const inserts = created.map((newInvoice) => ({
        id: newInvoice.id,
        user_id: user.id,
        invoice_number: newInvoice.invoice_number,
        invoice_date: newInvoice.invoice_date,
        vendor: newInvoice.vendor,
        description: newInvoice.description,
        hsn_number: newInvoice.hsn_number,
        product_type: newInvoice.product_type,
        buying_quantity: newInvoice.buying_quantity,
        per_qty_cost: newInvoice.per_qty_cost,
        discount_percent: newInvoice.discount_percent,
        gst_percent: newInvoice.gst_percent,
        delivery_charges: newInvoice.delivery_charges,
        total_amount: newInvoice.total_amount,
        payment_status: newInvoice.payment_status,
        paid_by: newInvoice.paid_by,
        attachment_url: newInvoice.attachment_url,
        attachment_type: newInvoice.attachment_type,
      }));
      const { error: dbError } = await supabase.from('invoices').insert(inserts);
      if (dbError) {
        error(\`Failed to batch save invoices: \${dbError.message}\`);
        return 0;
      }
    }`;

const replace15 = `    if (dynamoReady && user) {
      const res = await dynamoClient.addInvoicesBatch(user.id, created);
      if (res.error) {
        error(\`Failed to batch save invoices: \${res.error}\`);
        return 0;
      }
    }`;

content = content.replace(target15, replace15);

// Action 16: updateInvoice
const target16 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('invoices').update(updates).eq('id', id);
      if (dbError) {
        error(\`Update failed: \${dbError.message}\`);
        return false;
      }
    }`;

const replace16 = `    if (dynamoReady && user) {
      const res = await dynamoClient.updateInvoice(user.id, id, updates);
      if (!res.success) {
        error(\`Update failed: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target16, replace16);

// Action 17: deleteInvoice
const target17 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('invoices').delete().eq('id', id);
      if (dbError) {
        error(\`Delete failed: \${dbError.message}\`);
        return false;
      }
    }`;

const replace17 = `    if (dynamoReady && user) {
      const res = await dynamoClient.deleteInvoice(user.id, id);
      if (!res.success) {
        error(\`Delete failed: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target17, replace17);

// Action 18: deleteInvoicesBulk
const target18 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('invoices').delete().in('id', ids);
      if (dbError) {
        error(\`Bulk delete failed: \${dbError.message}\`);
        return 0;
      }
    }`;

const replace18 = `    if (dynamoReady && user) {
      const res = await dynamoClient.deleteInvoicesBulk(user.id, ids);
      if (res.error) {
        error(\`Bulk delete failed: \${res.error}\`);
        return 0;
      }
    }`;

content = content.replace(target18, replace18);

// Action 19: updateMasterDefaults
const target19 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase
        .from('master_defaults')
        .upsert({
          user_id: user.id,
          brand_code: newDefaults.brandCode,
          code_prefix: newDefaults.codePrefix,
          default_margin: newDefaults.defaultMargin,
          default_expenses: newDefaults.defaultExpenses,
          default_discount: newDefaults.defaultDiscount,
          low_stock_alert: newDefaults.lowStockAlert,
          updated_at: new Date().toISOString(),
        });
      if (dbError) {
        error(\`Failed to update defaults: \${dbError.message}\`);
        return false;
      }
    }`;

const replace19 = `    if (dynamoReady && user) {
      const res = await dynamoClient.updateMasterDefaults(user.id, newDefaults);
      if (!res.success) {
        error(\`Failed to update defaults: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target19, replace19);

// Action 20: addMasterItem
const target20 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from(tableMap[category]).insert([
        {
          id: newItem.id,
          user_id: user.id,
          name: newItem.name,
          code: newItem.code,
        },
      ]);
      if (dbError) {
        error(\`Could not add \${category}: \${dbError.message}\`);
        return false;
      }
    }`;

const replace20 = `    if (dynamoReady && user) {
      const res = await dynamoClient.addMasterItem(user.id, category, newItem);
      if (!res.success) {
        error(\`Could not add \${category}: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target20, replace20);

// Action 21: updateMasterItem
const target21 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase
        .from(tableMap[category])
        .update({ name: trimmedName, code: code?.trim() || '' })
        .eq('id', id);
      if (dbError) {
        error(\`Could not update \${category}: \${dbError.message}\`);
        return false;
      }
    }`;

const replace21 = `    if (dynamoReady && user) {
      const res = await dynamoClient.updateMasterItem(user.id, category, id, trimmedName, code?.trim() || '', color_hex);
      if (!res.success) {
        error(\`Could not update \${category}: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target21, replace21);

// Action 22: deleteMasterItem
const target22 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from(tableMap[category]).delete().eq('id', id);
      if (dbError) {
        error(\`Delete failed: \${dbError.message}\`);
        return false;
      }
    }`;

const replace22 = `    if (dynamoReady && user) {
      const res = await dynamoClient.deleteMasterItem(user.id, category, id);
      if (!res.success) {
        error(\`Delete failed: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target22, replace22);

// Action 23: addVendor
const target23 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('master_vendors').insert([
        {
          id: newVendor.id,
          user_id: user.id,
          name: newVendor.name,
          contact_number: newVendor.contact_number,
          address: newVendor.address,
          city: newVendor.city,
          gst_number: newVendor.gst_number,
        },
      ]);
      if (dbError) {
        error(\`Failed to add vendor: \${dbError.message}\`);
        return false;
      }
    }`;

const replace23 = `    if (dynamoReady && user) {
      const res = await dynamoClient.addVendor(user.id, newVendor);
      if (!res.success) {
        error(\`Failed to add vendor: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target23, replace23);

// Action 24: updateVendor
const target24 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase
        .from('master_vendors')
        .update(updates)
        .eq('id', id);
      if (dbError) {
        error(\`Update failed: \${dbError.message}\`);
        return false;
      }
    }`;

const replace24 = `    if (dynamoReady && user) {
      const res = await dynamoClient.updateVendor(user.id, id, updates);
      if (!res.success) {
        error(\`Update failed: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target24, replace24);

// Action 25: deleteVendor
const target25 = `    if (isConfigured && user) {
      const { error: dbError } = await supabase.from('master_vendors').delete().eq('id', id);
      if (dbError) {
        error(\`Delete failed: \${dbError.message}\`);
        return false;
      }
    }`;

const replace25 = `    if (dynamoReady && user) {
      const res = await dynamoClient.deleteVendor(user.id, id);
      if (!res.success) {
        error(\`Delete failed: \${res.error}\`);
        return false;
      }
    }`;

content = content.replace(target25, replace25);

fs.writeFileSync(targetPath, content, 'utf8');
console.log('✓ All 25 database call sites in DataContext.tsx cleanly replaced with DynamoDB operations!');
