import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  Product,
  SellingRecord,
  ExpenseRecord,
  Invoice,
  MasterDefaults,
  MasterItem,
  MasterVendor,
  ExpenseItem,
  PriceTagBatchItem,
} from '../types';
import { dynamoClient } from '../services/dynamoClientService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface DataContextValue {
  // State
  products: Product[];
  sellingRecords: SellingRecord[];
  expenseRecords: ExpenseRecord[];
  invoices: Invoice[];
  masterDefaults: MasterDefaults;
  patterns: MasterItem[];
  colors: MasterItem[];
  productTypes: MasterItem[];
  vendors: MasterVendor[];
  defaultExpenseHeads: ExpenseItem[];
  priceTagBatch: PriceTagBatchItem[];
  loading: boolean;

  // Product Actions
  addProduct: (product: Omit<Product, 'id' | 'created_at'>) => Promise<boolean>;
  addProductsBatch: (products: Omit<Product, 'id' | 'created_at'>[]) => Promise<number>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;
  deleteProductsBulk: (ids: string[]) => Promise<number>;

  // Selling Actions
  addSellingRecord: (record: Omit<SellingRecord, 'id' | 'created_at'>) => Promise<boolean>;
  updateSellingRecord: (id: string, updates: Partial<SellingRecord>) => Promise<boolean>;
  deleteSellingRecord: (id: string) => Promise<boolean>;
  deleteSellingRecordsBulk: (ids: string[]) => Promise<number>;

  // Expense Actions
  addExpenseRecord: (record: Omit<ExpenseRecord, 'id' | 'created_at'>) => Promise<boolean>;
  updateExpenseRecord: (id: string, updates: Partial<ExpenseRecord>) => Promise<boolean>;
  deleteExpenseRecord: (id: string) => Promise<boolean>;
  deleteExpenseRecordsBulk: (ids: string[]) => Promise<number>;

  // Invoice Actions
  addInvoice: (invoice: Omit<Invoice, 'id' | 'created_at'>) => Promise<boolean>;
  addInvoicesBatch: (invoices: Omit<Invoice, 'id' | 'created_at'>[]) => Promise<number>;
  updateInvoice: (id: string, updates: Partial<Invoice>) => Promise<boolean>;
  deleteInvoice: (id: string) => Promise<boolean>;
  deleteInvoicesBulk: (ids: string[]) => Promise<number>;

  // Master Actions
  updateMasterDefaults: (defaults: MasterDefaults) => Promise<boolean>;
  addMasterItem: (category: 'pattern' | 'color' | 'product_type', name: string, code?: string, color_hex?: string) => Promise<boolean>;
  updateMasterItem: (category: 'pattern' | 'color' | 'product_type', id: string, name: string, code?: string, color_hex?: string) => Promise<boolean>;
  deleteMasterItem: (category: 'pattern' | 'color' | 'product_type', id: string, forceClearUsage?: boolean) => Promise<boolean>;
  addVendor: (vendor: Omit<MasterVendor, 'id' | 'created_at'>) => Promise<boolean>;
  updateVendor: (id: string, vendor: Partial<MasterVendor>) => Promise<boolean>;
  deleteVendor: (id: string, forceClearUsage?: boolean) => Promise<boolean>;
  checkMasterUsage: (category: string, value: string) => { inProducts: number; inSales: number };

  // Expense Defaults Action
  updateDefaultExpenseHeads: (heads: ExpenseItem[]) => Promise<boolean>;

  // Price Tag Batch Actions
  setPriceTagBatch: React.Dispatch<React.SetStateAction<PriceTagBatchItem[]>>;
  addPriceTagBatchItem: (code: string, price: number | '') => void;
  updatePriceTagBatchItem: (id: string, updates: Partial<PriceTagBatchItem>) => void;
  removePriceTagBatchItem: (id: string) => void;
  clearPriceTagBatch: () => void;

  // Backup & Restore
  exportBackupData: () => string;
  restoreBackupData: (jsonData: string) => boolean;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

const DEFAULT_MASTER: MasterDefaults = {
  brandCode: 'TR',
  codePrefix: 'TRIS',
  defaultMargin: 95,
  defaultExpenses: 260,
  defaultDiscount: 10,
  lowStockAlert: 0,
};

const INITIAL_EXPENSE_HEADS: ExpenseItem[] = [
  { id: 'tag', name: 'Tag Price', value: 1 },
  { id: 'bag', name: 'Delivery Bag', value: 9 },
  { id: 'shipping', name: 'Shipping', value: 50 },
];

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [dynamoReady, setDynamoReady] = useState<boolean>(false);

  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [sellingRecords, setSellingRecords] = useState<SellingRecord[]>([]);
  const [expenseRecords, setExpenseRecords] = useState<ExpenseRecord[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [masterDefaults, setMasterDefaults] = useState<MasterDefaults>(DEFAULT_MASTER);
  const [patterns, setPatterns] = useState<MasterItem[]>([]);
  const [colors, setColors] = useState<MasterItem[]>([]);
  const [productTypes, setProductTypes] = useState<MasterItem[]>([]);
  const [vendors, setVendors] = useState<MasterVendor[]>([]);
  const [defaultExpenseHeads, setDefaultExpenseHeads] = useState<ExpenseItem[]>(INITIAL_EXPENSE_HEADS);
  const [priceTagBatch, setPriceTagBatch] = useState<PriceTagBatchItem[]>([]);

  // Local storage persistence helper
  const loadLocal = <T,>(key: string, fallback: T): T => {
    try {
      const data = localStorage.getItem(`trivena_${key}`);
      return data ? JSON.parse(data) : fallback;
    } catch {
      return fallback;
    }
  };

  const saveLocal = (key: string, data: unknown) => {
    try {
      localStorage.setItem(`trivena_${key}`, JSON.stringify(data));
    } catch (e) {
      console.warn(`LocalStorage write error for ${key}:`, e);
    }
  };

  // Fetch initial data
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

  // Sync to local storage on state change for offline resilience
  useEffect(() => {
    if (!loading) {
      saveLocal('products', products);
      saveLocal('selling', sellingRecords);
      saveLocal('expenses', expenseRecords);
      saveLocal('invoices', invoices);
      saveLocal('master_defaults', masterDefaults);
      saveLocal('patterns', patterns);
      saveLocal('colors', colors);
      saveLocal('product_types', productTypes);
      saveLocal('vendors', vendors);
      saveLocal('expense_heads', defaultExpenseHeads);
    }
  }, [
    products,
    sellingRecords,
    expenseRecords,
    invoices,
    masterDefaults,
    patterns,
    colors,
    productTypes,
    vendors,
    defaultExpenseHeads,
    loading,
  ]);

  // Compute usage counts for master items
  const checkMasterUsage = useCallback(
    (category: string, value: string) => {
      const normVal = value.trim().toLowerCase();
      let field: keyof Product = 'pattern';
      if (category === 'color') field = 'color';
      else if (category === 'product_type' || category === 'type') field = 'product_type';
      else if (category === 'vendor') field = 'vendor';

      const inProducts = products.filter(
        (p) => String(p[field] || '').trim().toLowerCase() === normVal
      ).length;

      const inSales = sellingRecords.filter((s) => {
        let sField: keyof SellingRecord = 'pattern';
        if (category === 'color') sField = 'color';
        else if (category === 'product_type' || category === 'type') sField = 'product_type';
        else if (category === 'vendor') sField = 'vendor';
        return String(s[sField] || '').trim().toLowerCase() === normVal;
      }).length;

      return { inProducts, inSales };
    },
    [products, sellingRecords]
  );

  // PRODUCT ACTIONS
  const addProduct = async (prodData: Omit<Product, 'id' | 'created_at'>): Promise<boolean> => {
    const code = prodData.code.trim().toUpperCase();
    if (!code) {
      error('Product Code is required.');
      return false;
    }

    // Check duplicate code
    const isDuplicate = products.some((p) => p.code.toUpperCase() === code);
    if (isDuplicate) {
      error(`Product Code "${code}" already exists in inventory. Code must be unique.`);
      return false;
    }

    const newProduct: Product = {
      ...prodData,
      id: crypto.randomUUID(),
      code,
      created_at: new Date().toISOString(),
    };

    if (dynamoReady && user) {
      const res = await dynamoClient.addProduct(user.id, newProduct);
      if (!res.success) {
        error(`Failed to save to database: ${res.error}`);
        return false;
      }
    }

    setProducts((prev) => [newProduct, ...prev]);
    success(`Product ${newProduct.code} added to inventory.`);
    return true;
  };

  const addProductsBatch = async (
    items: Omit<Product, 'id' | 'created_at'>[]
  ): Promise<number> => {
    const existingCodes = new Set(products.map((p) => p.code.toUpperCase()));
    const validItems: Product[] = [];

    for (const item of items) {
      const code = item.code.trim().toUpperCase();
      if (code && !existingCodes.has(code)) {
        existingCodes.add(code);
        validItems.push({
          ...item,
          id: crypto.randomUUID(),
          code,
          created_at: new Date().toISOString(),
        });
      }
    }

    if (!validItems.length) {
      error('No new non-duplicate records to import.');
      return 0;
    }

    if (dynamoReady && user) {
      const res = await dynamoClient.addProductsBatch(user.id, validItems);
      if (res.error) {
        error(`Failed to import batch to database: ${res.error}`);
        return 0;
      }
    }

    setProducts((prev) => [...validItems, ...prev]);
    success(`Successfully imported ${validItems.length} saree records.`);
    return validItems.length;
  };

  const updateProduct = async (id: string, updates: Partial<Product>): Promise<boolean> => {
    if (updates.code) {
      const codeUpper = updates.code.trim().toUpperCase();
      const duplicate = products.some((p) => p.id !== id && p.code.toUpperCase() === codeUpper);
      if (duplicate) {
        error(`Another product already uses Code "${codeUpper}".`);
        return false;
      }
      updates.code = codeUpper;
    }

    if (dynamoReady && user) {
      const res = await dynamoClient.updateProduct(user.id, id, updates);
      if (!res.success) {
        error(`Update failed: ${res.error}`);
        return false;
      }
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates, updated_at: new Date().toISOString() } : p))
    );
    success('Product updated successfully.');
    return true;
  };

  const deleteProduct = async (id: string): Promise<boolean> => {
    const product = products.find((p) => p.id === id);
    if (!product) return false;

    // Check if product is already sold
    const isSold = sellingRecords.some((s) => s.code.toUpperCase() === product.code.toUpperCase());
    if (isSold) {
      error(`Cannot delete saree "${product.code}": A sales record already exists for this item.`);
      return false;
    }

    if (dynamoReady && user) {
      const res = await dynamoClient.deleteProduct(user.id, id);
      if (!res.success) {
        error(`Failed to delete: ${res.error}`);
        return false;
      }
    }

    setProducts((prev) => prev.filter((p) => p.id !== id));
    success(`Product ${product.code} deleted.`);
    return true;
  };

  const deleteProductsBulk = async (ids: string[]): Promise<number> => {
    const soldCodes = new Set(sellingRecords.map((s) => s.code.toUpperCase()));
    const deletableIds: string[] = [];
    let skippedCount = 0;

    for (const id of ids) {
      const prod = products.find((p) => p.id === id);
      if (prod && soldCodes.has(prod.code.toUpperCase())) {
        skippedCount++;
      } else {
        deletableIds.push(id);
      }
    }

    if (!deletableIds.length) {
      error('None of the selected products could be deleted because they have sales records.');
      return 0;
    }

    if (dynamoReady && user) {
      const res = await dynamoClient.deleteProductsBulk(user.id, deletableIds);
      if (res.error) {
        error(`Bulk delete failed: ${res.error}`);
        return 0;
      }
    }

    setProducts((prev) => prev.filter((p) => !deletableIds.includes(p.id)));
    if (skippedCount > 0) {
      success(`${deletableIds.length} deleted. ${skippedCount} skipped (already sold).`);
    } else {
      success(`${deletableIds.length} products deleted.`);
    }
    return deletableIds.length;
  };

  // SELLING ACTIONS
  const addSellingRecord = async (
    record: Omit<SellingRecord, 'id' | 'created_at'>
  ): Promise<boolean> => {
    const code = record.code.trim().toUpperCase();

    // 1. Verify product exists in purchases
    const product = products.find((p) => p.code.toUpperCase() === code);
    if (!product) {
      error(`Product Not Found: Saree Code "${code}" does not exist in inventory.`);
      return false;
    }

    // 2. Verify product is not already sold (Strict rule: One code sold once)
    const isAlreadySold = sellingRecords.some((s) => s.code.toUpperCase() === code);
    if (isAlreadySold) {
      error(`Cannot sell saree "${code}": This saree has already been sold!`);
      return false;
    }

    const newRecord: SellingRecord = {
      ...record,
      id: crypto.randomUUID(),
      code,
      product_id: product.id,
      created_at: new Date().toISOString(),
    };

    if (dynamoReady && user) {
      const res = await dynamoClient.addSellingRecord(user.id, newRecord);
      if (!res.success) {
        error(`Failed to record sale: ${res.error}`);
        return false;
      }
    }

    setSellingRecords((prev) => [newRecord, ...prev]);
    success(`Sale recorded for Saree ${newRecord.code}!`);
    return true;
  };

  const updateSellingRecord = async (
    id: string,
    updates: Partial<SellingRecord>
  ): Promise<boolean> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.updateSellingRecord(user.id, id, updates);
      if (!res.success) {
        error(`Update failed: ${res.error}`);
        return false;
      }
    }

    setSellingRecords((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
    success('Sale record updated successfully.');
    return true;
  };

  const deleteSellingRecord = async (id: string): Promise<boolean> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.deleteSellingRecord(user.id, id);
      if (!res.success) {
        error(`Delete failed: ${res.error}`);
        return false;
      }
    }

    setSellingRecords((prev) => prev.filter((s) => s.id !== id));
    success('Sale record deleted. Product is now available in inventory.');
    return true;
  };

  const deleteSellingRecordsBulk = async (ids: string[]): Promise<number> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.deleteSellingRecordsBulk(user.id, ids);
      if (res.error) {
        error(`Bulk delete failed: ${res.error}`);
        return 0;
      }
    }

    setSellingRecords((prev) => prev.filter((s) => !ids.includes(s.id)));
    success(`${ids.length} sale records deleted.`);
    return ids.length;
  };

  // EXPENSE ACTIONS
  const addExpenseRecord = async (
    record: Omit<ExpenseRecord, 'id' | 'created_at'>
  ): Promise<boolean> => {
    const newRecord: ExpenseRecord = {
      ...record,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };

    if (dynamoReady && user) {
      const res = await dynamoClient.addExpenseRecord(user.id, newRecord);
      if (!res.success) {
        error(`Failed to save expense: ${res.error}`);
        return false;
      }
    }

    setExpenseRecords((prev) => [newRecord, ...prev]);
    success('Expense record saved successfully.');
    return true;
  };

  const updateExpenseRecord = async (
    id: string,
    updates: Partial<ExpenseRecord>
  ): Promise<boolean> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.updateExpenseRecord(user.id, id, updates);
      if (!res.success) {
        error(`Failed to update expense: ${res.error}`);
        return false;
      }
    }

    setExpenseRecords((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...updates } : e))
    );
    success('Expense updated.');
    return true;
  };

  const deleteExpenseRecord = async (id: string): Promise<boolean> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.deleteExpenseRecord(user.id, id);
      if (!res.success) {
        error(`Delete failed: ${res.error}`);
        return false;
      }
    }

    setExpenseRecords((prev) => prev.filter((e) => e.id !== id));
    success('Expense deleted.');
    return true;
  };

  const deleteExpenseRecordsBulk = async (ids: string[]): Promise<number> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.deleteExpenseRecordsBulk(user.id, ids);
      if (res.error) {
        error(`Bulk delete failed: ${res.error}`);
        return 0;
      }
    }

    setExpenseRecords((prev) => prev.filter((e) => !ids.includes(e.id)));
    success(`${ids.length} expenses deleted.`);
    return ids.length;
  };

  // INVOICE ACTIONS
  const addInvoice = async (invoice: Omit<Invoice, 'id' | 'created_at'>): Promise<boolean> => {
    const newInvoice: Invoice = {
      ...invoice,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };

    if (dynamoReady && user) {
      const res = await dynamoClient.addInvoice(user.id, newInvoice);
      if (!res.success) {
        error(`Failed to save invoice: ${res.error}`);
        return false;
      }
    }

    setInvoices((prev) => [newInvoice, ...prev]);
    success('Invoice saved successfully.');
    return true;
  };

  const addInvoicesBatch = async (
    newInvoices: Omit<Invoice, 'id' | 'created_at'>[]
  ): Promise<number> => {
    if (!newInvoices.length) return 0;
    const now = new Date().toISOString();
    const created: Invoice[] = newInvoices.map((inv) => ({
      ...inv,
      id: crypto.randomUUID(),
      created_at: now,
    }));

    if (dynamoReady && user) {
      const res = await dynamoClient.addInvoicesBatch(user.id, created);
      if (res.error) {
        error(`Failed to batch save invoices: ${res.error}`);
        return 0;
      }
    }

    setInvoices((prev) => [...created, ...prev]);
    success(`Successfully imported ${created.length} invoice records.`);
    return created.length;
  };

  const updateInvoice = async (id: string, updates: Partial<Invoice>): Promise<boolean> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.updateInvoice(user.id, id, updates);
      if (!res.success) {
        error(`Update failed: ${res.error}`);
        return false;
      }
    }

    setInvoices((prev) => prev.map((inv) => (inv.id === id ? { ...inv, ...updates } : inv)));
    success('Invoice updated.');
    return true;
  };

  const deleteInvoice = async (id: string): Promise<boolean> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.deleteInvoice(user.id, id);
      if (!res.success) {
        error(`Delete failed: ${res.error}`);
        return false;
      }
    }

    setInvoices((prev) => prev.filter((inv) => inv.id !== id));
    success('Invoice deleted.');
    return true;
  };

  const deleteInvoicesBulk = async (ids: string[]): Promise<number> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.deleteInvoicesBulk(user.id, ids);
      if (res.error) {
        error(`Bulk delete failed: ${res.error}`);
        return 0;
      }
    }

    setInvoices((prev) => prev.filter((inv) => !ids.includes(inv.id)));
    success(`${ids.length} invoices deleted.`);
    return ids.length;
  };

  // MASTER ACTIONS
  const updateMasterDefaults = async (newDefaults: MasterDefaults): Promise<boolean> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.updateMasterDefaults(user.id, newDefaults);
      if (!res.success) {
        error(`Failed to update defaults: ${res.error}`);
        return false;
      }
    }

    setMasterDefaults(newDefaults);
    success('Master default settings saved.');
    return true;
  };

  const addMasterItem = async (
    category: 'pattern' | 'color' | 'product_type',
    name: string,
    code?: string,
    color_hex?: string
  ): Promise<boolean> => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      error('Name cannot be empty.');
      return false;
    }

    const tableMap = {
      pattern: 'master_patterns',
      color: 'master_colors',
      product_type: 'master_product_types',
    };

    const newItem: MasterItem = {
      id: crypto.randomUUID(),
      name: trimmedName,
      code: code?.trim() || '',
      color_hex: color_hex || (category === 'color' ? '#D4AF37' : undefined),
      created_at: new Date().toISOString(),
    };

    if (dynamoReady && user) {
      const res = await dynamoClient.addMasterItem(user.id, category, newItem);
      if (!res.success) {
        error(`Could not add ${category}: ${res.error}`);
        return false;
      }
    }

    if (category === 'pattern') setPatterns((prev) => [...prev, newItem]);
    else if (category === 'color') setColors((prev) => [...prev, newItem]);
    else setProductTypes((prev) => [...prev, newItem]);

    success(`${trimmedName} added to Master.`);
    return true;
  };

  const updateMasterItem = async (
    category: 'pattern' | 'color' | 'product_type',
    id: string,
    name: string,
    code?: string,
    color_hex?: string
  ): Promise<boolean> => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      error('Name cannot be empty.');
      return false;
    }

    const tableMap = {
      pattern: 'master_patterns',
      color: 'master_colors',
      product_type: 'master_product_types',
    };

    if (dynamoReady && user) {
      const res = await dynamoClient.updateMasterItem(user.id, category, id, trimmedName, code?.trim() || '', color_hex);
      if (!res.success) {
        error(`Could not update ${category}: ${res.error}`);
        return false;
      }
    }

    const updateInList = (list: MasterItem[]) =>
      list.map((item) =>
        item.id === id
          ? {
              ...item,
              name: trimmedName,
              code: code?.trim() || '',
              ...(color_hex ? { color_hex } : {}),
            }
          : item
      );

    if (category === 'pattern') setPatterns(updateInList);
    else if (category === 'color') setColors(updateInList);
    else setProductTypes(updateInList);

    success(`Updated ${trimmedName}.`);
    return true;
  };

  const deleteMasterItem = async (
    category: 'pattern' | 'color' | 'product_type',
    id: string,
    forceClearUsage?: boolean
  ): Promise<boolean> => {
    const list = category === 'pattern' ? patterns : category === 'color' ? colors : productTypes;
    const target = list.find((x) => x.id === id);
    if (!target) return false;

    // Check usage
    const usage = checkMasterUsage(category, target.name);
    if (usage.inProducts > 0 || usage.inSales > 0) {
      if (!forceClearUsage) {
        error(
          `Cannot delete "${target.name}": Currently used in ${usage.inProducts} inventory item(s) and ${usage.inSales} sale(s). Reassign or clear usage first.`
        );
        return false;
      }
      // If forceClearUsage is true, safely clear the field on products and sales
      setProducts((prev) =>
        prev.map((p) => {
          if (category === 'pattern' && p.pattern === target.name) return { ...p, pattern: '' };
          if (category === 'color' && p.color === target.name) return { ...p, color: '' };
          if (category === 'product_type' && p.product_type === target.name) return { ...p, product_type: '' };
          return p;
        })
      );
      setSellingRecords((prev) =>
        prev.map((s) => {
          if (category === 'pattern' && s.pattern === target.name) return { ...s, pattern: '' };
          if (category === 'color' && s.color === target.name) return { ...s, color: '' };
          if (category === 'product_type' && s.product_type === target.name) return { ...s, product_type: '' };
          return s;
        })
      );
    }

    const tableMap = {
      pattern: 'master_patterns',
      color: 'master_colors',
      product_type: 'master_product_types',
    };

    if (dynamoReady && user) {
      const res = await dynamoClient.deleteMasterItem(user.id, category, id);
      if (!res.success) {
        error(`Delete failed: ${res.error}`);
        return false;
      }
    }

    if (category === 'pattern') setPatterns((prev) => prev.filter((x) => x.id !== id));
    else if (category === 'color') setColors((prev) => prev.filter((x) => x.id !== id));
    else setProductTypes((prev) => prev.filter((x) => x.id !== id));

    success(`Deleted ${target.name}.`);
    return true;
  };

  const addVendor = async (
    vendorData: Omit<MasterVendor, 'id' | 'created_at'>
  ): Promise<boolean> => {
    const name = vendorData.name.trim();
    if (!name) {
      error('Vendor name is required.');
      return false;
    }

    const newVendor: MasterVendor = {
      ...vendorData,
      id: crypto.randomUUID(),
      name,
      created_at: new Date().toISOString(),
    };

    if (dynamoReady && user) {
      const res = await dynamoClient.addVendor(user.id, newVendor);
      if (!res.success) {
        error(`Failed to add vendor: ${res.error}`);
        return false;
      }
    }

    setVendors((prev) => [...prev, newVendor]);
    success(`Vendor "${name}" saved.`);
    return true;
  };

  const updateVendor = async (id: string, updates: Partial<MasterVendor>): Promise<boolean> => {
    if (dynamoReady && user) {
      const res = await dynamoClient.updateVendor(user.id, id, updates);
      if (!res.success) {
        error(`Update failed: ${res.error}`);
        return false;
      }
    }

    setVendors((prev) => prev.map((v) => (v.id === id ? { ...v, ...updates } : v)));
    success('Vendor updated.');
    return true;
  };

  const deleteVendor = async (id: string, forceClearUsage?: boolean): Promise<boolean> => {
    const target = vendors.find((v) => v.id === id);
    if (!target) return false;

    const usage = checkMasterUsage('vendor', target.name);
    if (usage.inProducts > 0 || usage.inSales > 0) {
      if (!forceClearUsage) {
        error(
          `Cannot delete vendor "${target.name}": Used in ${usage.inProducts} inventory item(s) and ${usage.inSales} sale(s).`
        );
        return false;
      }
      setProducts((prev) =>
        prev.map((p) => (p.vendor === target.name ? { ...p, vendor: '' } : p))
      );
      setSellingRecords((prev) =>
        prev.map((s) => (s.vendor === target.name ? { ...s, vendor: '' } : s))
      );
    }

    if (dynamoReady && user) {
      const res = await dynamoClient.deleteVendor(user.id, id);
      if (!res.success) {
        error(`Delete failed: ${res.error}`);
        return false;
      }
    }

    setVendors((prev) => prev.filter((v) => v.id !== id));
    success(`Vendor "${target.name}" deleted.`);
    return true;
  };

  const updateDefaultExpenseHeads = async (heads: ExpenseItem[]): Promise<boolean> => {
    setDefaultExpenseHeads(heads);
    saveLocal('default_expense_heads', heads);
    success('Expense settings saved for future uploads.');
    return true;
  };

  // PRICE TAG BATCH ACTIONS
  const addPriceTagBatchItem = (code: string, price: number | '') => {
    const item: PriceTagBatchItem = {
      id: crypto.randomUUID(),
      code: code.trim().toUpperCase(),
      price,
    };
    setPriceTagBatch((prev) => [...prev, item]);
  };

  const updatePriceTagBatchItem = (id: string, updates: Partial<PriceTagBatchItem>) => {
    setPriceTagBatch((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const removePriceTagBatchItem = (id: string) => {
    setPriceTagBatch((prev) => prev.filter((item) => item.id !== id));
  };

  const clearPriceTagBatch = () => {
    setPriceTagBatch([]);
  };

  // BACKUP & RESTORE
  const exportBackupData = (): string => {
    const payload = {
      version: 'TRIVENA-PROD-V10',
      exportedAt: new Date().toISOString(),
      masterDefaults,
      patterns,
      colors,
      productTypes,
      vendors,
      defaultExpenseHeads,
      productsCount: products.length,
      salesCount: sellingRecords.length,
      expensesCount: expenseRecords.length,
      invoicesCount: invoices.length,
      products,
      sellingRecords,
      expenseRecords,
      invoices,
    };
    return JSON.stringify(payload, null, 2);
  };

  const restoreBackupData = (jsonData: string): boolean => {
    try {
      const parsed = JSON.parse(jsonData);
      if (!parsed.masterDefaults && !parsed.products) {
        error('Invalid TRIVENA backup file.');
        return false;
      }

      if (parsed.masterDefaults) setMasterDefaults(parsed.masterDefaults);
      if (parsed.patterns) setPatterns(parsed.patterns);
      if (parsed.colors) setColors(parsed.colors);
      if (parsed.productTypes) setProductTypes(parsed.productTypes);
      if (parsed.vendors) setVendors(parsed.vendors);
      if (parsed.defaultExpenseHeads) setDefaultExpenseHeads(parsed.defaultExpenseHeads);
      if (Array.isArray(parsed.products)) setProducts(parsed.products);
      if (Array.isArray(parsed.sellingRecords)) setSellingRecords(parsed.sellingRecords);
      if (Array.isArray(parsed.expenseRecords)) setExpenseRecords(parsed.expenseRecords);
      if (Array.isArray(parsed.invoices)) setInvoices(parsed.invoices);

      success('Backup restored successfully!');
      return true;
    } catch {
      error('Failed to parse backup JSON file.');
      return false;
    }
  };

  return (
    <DataContext.Provider
      value={{
        products,
        sellingRecords,
        expenseRecords,
        invoices,
        masterDefaults,
        patterns,
        colors,
        productTypes,
        vendors,
        defaultExpenseHeads,
        priceTagBatch,
        loading,
        addProduct,
        addProductsBatch,
        updateProduct,
        deleteProduct,
        deleteProductsBulk,
        addSellingRecord,
        updateSellingRecord,
        deleteSellingRecord,
        deleteSellingRecordsBulk,
        addExpenseRecord,
        updateExpenseRecord,
        deleteExpenseRecord,
        deleteExpenseRecordsBulk,
        addInvoice,
        addInvoicesBatch,
        updateInvoice,
        deleteInvoice,
        deleteInvoicesBulk,
        updateMasterDefaults,
        addMasterItem,
        updateMasterItem,
        deleteMasterItem,
        addVendor,
        updateVendor,
        deleteVendor,
        checkMasterUsage,
        updateDefaultExpenseHeads,
        setPriceTagBatch,
        addPriceTagBatchItem,
        updatePriceTagBatchItem,
        removePriceTagBatchItem,
        clearPriceTagBatch,
        exportBackupData,
        restoreBackupData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
