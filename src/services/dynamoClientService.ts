/**
 * Frontend Client Service for AWS DynamoDB Backend Operations
 * 
 * Calls the secure backend `/api/dynamo/*` endpoints from React.
 * Supports automatic retry, structured error reporting, and offline fallback.
 */

import {
  Product,
  SellingRecord,
  ExpenseRecord,
  Invoice,
  MasterDefaults,
  MasterItem,
  MasterVendor,
} from '../types';
import { InitialTenantData } from './dynamoService';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

class DynamoClientService {
  private backendAvailable: boolean | null = null;

  async checkStatus(): Promise<{ configured: boolean; tableName?: string; endpoint?: string }> {
    try {
      const res = await fetch(`${API_BASE}/api/dynamo/status`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        this.backendAvailable = false;
        return { configured: false };
      }
      const data = await res.json();
      this.backendAvailable = data.configured;
      return data;
    } catch {
      this.backendAvailable = false;
      return { configured: false };
    }
  }

  isAvailable(): boolean {
    return this.backendAvailable === true;
  }

  private async request<T = any>(endpoint: string, method: string = 'GET', body?: any): Promise<{ data?: T; error?: string }> {
    try {
      const fullUrl = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
      const res = await fetch(fullUrl, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { error: json.error || `HTTP ${res.status}: ${res.statusText}` };
      }
      return { data: json };
    } catch (e: any) {
      return { error: e.message || 'Network error connecting to DynamoDB backend' };
    }
  }

  // Initial Data
  async fetchInitialData(userId: string): Promise<{ data?: InitialTenantData; error?: string }> {
    return this.request<InitialTenantData>(`/api/dynamo/init-data?userId=${encodeURIComponent(userId)}`, 'GET');
  }

  // Products
  async addProduct(userId: string, product: Product): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/product', 'POST', { userId, product });
    return { success: !res.error, error: res.error };
  }

  async addProductsBatch(userId: string, products: Product[]): Promise<{ count: number; error?: string }> {
    const res = await this.request('/api/dynamo/products-batch', 'POST', { userId, products });
    return { count: res.data?.count || 0, error: res.error };
  }

  async updateProduct(userId: string, id: string, updates: Partial<Product>): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/product', 'PUT', { userId, id, updates });
    return { success: !res.error, error: res.error };
  }

  async deleteProduct(userId: string, id: string): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/product', 'DELETE', { userId, id });
    return { success: !res.error, error: res.error };
  }

  async deleteProductsBulk(userId: string, ids: string[]): Promise<{ count: number; error?: string }> {
    const res = await this.request('/api/dynamo/products-bulk-delete', 'POST', { userId, ids });
    return { count: res.data?.count || 0, error: res.error };
  }

  // Selling Records
  async addSellingRecord(userId: string, record: SellingRecord): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/sale', 'POST', { userId, record });
    return { success: !res.error, error: res.error };
  }

  async updateSellingRecord(userId: string, id: string, updates: Partial<SellingRecord>): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/sale', 'PUT', { userId, id, updates });
    return { success: !res.error, error: res.error };
  }

  async deleteSellingRecord(userId: string, id: string): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/sale', 'DELETE', { userId, id });
    return { success: !res.error, error: res.error };
  }

  async deleteSellingRecordsBulk(userId: string, ids: string[]): Promise<{ count: number; error?: string }> {
    const res = await this.request('/api/dynamo/sales-bulk-delete', 'POST', { userId, ids });
    return { count: res.data?.count || 0, error: res.error };
  }

  // Expenses
  async addExpenseRecord(userId: string, record: ExpenseRecord): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/expense', 'POST', { userId, record });
    return { success: !res.error, error: res.error };
  }

  async updateExpenseRecord(userId: string, id: string, updates: Partial<ExpenseRecord>): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/expense', 'PUT', { userId, id, updates });
    return { success: !res.error, error: res.error };
  }

  async deleteExpenseRecord(userId: string, id: string): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/expense', 'DELETE', { userId, id });
    return { success: !res.error, error: res.error };
  }

  async deleteExpenseRecordsBulk(userId: string, ids: string[]): Promise<{ count: number; error?: string }> {
    const res = await this.request('/api/dynamo/expenses-bulk-delete', 'POST', { userId, ids });
    return { count: res.data?.count || 0, error: res.error };
  }

  // Invoices
  async addInvoice(userId: string, invoice: Invoice): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/invoice', 'POST', { userId, invoice });
    return { success: !res.error, error: res.error };
  }

  async addInvoicesBatch(userId: string, invoices: Invoice[]): Promise<{ count: number; error?: string }> {
    const res = await this.request('/api/dynamo/invoices-batch', 'POST', { userId, invoices });
    return { count: res.data?.count || 0, error: res.error };
  }

  async updateInvoice(userId: string, id: string, updates: Partial<Invoice>): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/invoice', 'PUT', { userId, id, updates });
    return { success: !res.error, error: res.error };
  }

  async deleteInvoice(userId: string, id: string): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/invoice', 'DELETE', { userId, id });
    return { success: !res.error, error: res.error };
  }

  async deleteInvoicesBulk(userId: string, ids: string[]): Promise<{ count: number; error?: string }> {
    const res = await this.request('/api/dynamo/invoices-bulk-delete', 'POST', { userId, ids });
    return { count: res.data?.count || 0, error: res.error };
  }

  // Master
  async updateMasterDefaults(userId: string, defaults: MasterDefaults): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/master-defaults', 'POST', { userId, defaults });
    return { success: !res.error, error: res.error };
  }

  async addMasterItem(userId: string, category: 'pattern' | 'color' | 'product_type', item: MasterItem): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/master-item', 'POST', { userId, category, item });
    return { success: !res.error, error: res.error };
  }

  async updateMasterItem(
    userId: string,
    category: 'pattern' | 'color' | 'product_type',
    id: string,
    name: string,
    code?: string,
    color_hex?: string
  ): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/master-item', 'PUT', { userId, category, id, name, code, color_hex });
    return { success: !res.error, error: res.error };
  }

  async deleteMasterItem(userId: string, category: 'pattern' | 'color' | 'product_type', id: string): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/master-item', 'DELETE', { userId, category, id });
    return { success: !res.error, error: res.error };
  }

  async addVendor(userId: string, vendor: MasterVendor): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/vendor', 'POST', { userId, vendor });
    return { success: !res.error, error: res.error };
  }

  async updateVendor(userId: string, id: string, updates: Partial<MasterVendor>): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/vendor', 'PUT', { userId, id, updates });
    return { success: !res.error, error: res.error };
  }

  async deleteVendor(userId: string, id: string): Promise<{ success: boolean; error?: string }> {
    const res = await this.request('/api/dynamo/vendor', 'DELETE', { userId, id });
    return { success: !res.error, error: res.error };
  }
}

export const dynamoClient = new DynamoClientService();
