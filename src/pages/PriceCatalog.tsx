import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Tag,
  Eye,
  ShoppingBag,
  PackageCheck,
  CheckCircle,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { PageHeader } from '../components/ui/PageHeader';
import { DataTable, Column } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { NavigationPage, Product } from '../types';
import { calculatePricing } from '../lib/calculations';
import { formatMoney, formatTagPrice, formatDate } from '../lib/formatters';
import { exportProductsToExcel } from '../lib/excel';

interface PriceCatalogProps {
  onNavigate?: (page: NavigationPage) => void;
}

export const PriceCatalog: React.FC<PriceCatalogProps> = ({ onNavigate }) => {
  const { products, sellingRecords, masterDefaults } = useData();

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const soldCodeSet = useMemo(
    () => new Set(sellingRecords.map((s) => s.code.toUpperCase())),
    [sellingRecords]
  );

  // Compute catalog items with calculated tag prices
  const catalogItems = useMemo(() => {
    return products.map((p) => {
      const calc = calculatePricing(
        {
          purchase_price: p.purchase_price,
          expense_snapshot: p.expense_snapshot,
          margin_percent: masterDefaults.defaultMargin,
        },
        masterDefaults.defaultMargin,
        masterDefaults.defaultExpenses
      );

      const isSold = soldCodeSet.has(p.code.toUpperCase());
      const saleRecord = isSold
        ? sellingRecords.find((s) => s.code.toUpperCase() === p.code.toUpperCase())
        : undefined;

      return {
        ...p,
        calculatedPrice: calc.calculated_price,
        suggestedTagPrice: calc.tag_price,
        isSold,
        actualSoldPrice: saleRecord?.selling_price,
        saleDate: saleRecord?.sale_date,
      };
    });
  }, [products, sellingRecords, masterDefaults, soldCodeSet]);

  const columns: Column<any>[] = [
    {
      key: 'code',
      header: 'Code',
      sortable: true,
      render: (p) => <span className="font-bold text-[var(--trivena-burgundy)]">{p.code}</span>,
    },
    { key: 'sku', header: 'SKU', sortable: true },
    { key: 'product_type', header: 'Saree Type', sortable: true },
    { key: 'pattern', header: 'Pattern', sortable: true },
    { key: 'color', header: 'Color', sortable: true },
    { key: 'vendor', header: 'Vendor', sortable: true },
    {
      key: 'landing_cost',
      header: 'Landing Cost',
      render: (p) => formatMoney(p.purchase_price + p.expense_snapshot),
    },
    {
      key: 'suggestedTagPrice',
      header: 'Catalog Tag Price',
      sortable: true,
      render: (p) => (
        <strong className="font-serif font-bold text-sm text-[var(--trivena-burgundy)]">
          {formatTagPrice(p.suggestedTagPrice)}
        </strong>
      ),
    },
    {
      key: 'status',
      header: 'Availability',
      sortable: true,
      render: (p) => (
        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
            p.isSold
              ? 'bg-[#f5ead7] text-[#8b622a]'
              : 'bg-[#eaf4ed] text-[#287447]'
          }`}
        >
          {p.isSold ? 'Sold' : 'Available'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (p) => (
        <button
          onClick={() => setSelectedProduct(p)}
          className="p-1 rounded text-[#8b8176] hover:text-[var(--trivena-burgundy)] hover:bg-[#faf6ee]"
          title="View Catalog Card"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <PageHeader
        eyebrow="Sales and finance"
        title="Price catalog"
        description="Comprehensive price list of all inventory sarees with suggested retail tag prices, margin metrics, and stock availability."
      />

      {/* Catalog Table */}
      <DataTable
        data={catalogItems}
        columns={columns}
        keyExtractor={(p) => p.id}
        onExportExcel={() => exportProductsToExcel(products)}
        searchPlaceholder="Search by Code, Type, Color, Pattern, Vendor..."
        emptyMessage="No sarees in catalog. Upload purchases to generate catalog items."
        emptyState={
          <EmptyState
            icon={<BookOpen className="w-5 h-5" strokeWidth={1.75} />}
            title="No stock recorded yet"
            description="Register saree purchases to automatically populate your wholesale and retail price catalog."
            actionLabel="Register sarees"
            onAction={onNavigate ? () => onNavigate('Purchase Details') : undefined}
          />
        }
      />

      {/* MODAL: Catalog Product Card */}
      <Modal
        isOpen={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title="Catalog Saree Specifications"
        subtitle={`Product Code: ${selectedProduct?.code}`}
        maxWidth="md"
      >
        {selectedProduct && (
          <div className="space-y-4 text-xs">
            {/* Header Card */}
            <div className="bg-[#faf6ee] p-4 rounded-xl border border-[#e9e1d5] flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#8b8176] font-bold">
                  Saree Product
                </span>
                <h4 className="font-serif font-bold text-xl text-[var(--trivena-burgundy)]">
                  {selectedProduct.product_type} · {selectedProduct.color}
                </h4>
                <p className="text-xs text-[#8b8176] mt-0.5">Pattern: {selectedProduct.pattern}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#8b8176] block">Tag Price</span>
                <strong className="font-serif text-2xl text-[var(--trivena-burgundy)]">
                  {formatTagPrice((selectedProduct as any).suggestedTagPrice)}
                </strong>
              </div>
            </div>

            {/* Specifications Grid */}
            <div className="grid grid-cols-2 gap-3 bg-white p-4 rounded-xl border border-[#e9e1d5]">
              <div>
                <span className="text-[#8b8176] block">Code:</span>
                <strong className="text-[var(--trivena-burgundy)] font-bold">{selectedProduct.code}</strong>
              </div>
              <div>
                <span className="text-[#8b8176] block">SKU:</span>
                <span className="text-[#30271f] font-medium">{selectedProduct.sku || '—'}</span>
              </div>
              <div>
                <span className="text-[#8b8176] block">Vendor:</span>
                <span className="text-[#30271f] font-medium">{selectedProduct.vendor || '—'}</span>
              </div>
              <div>
                <span className="text-[#8b8176] block">City:</span>
                <span className="text-[#30271f] font-medium">{selectedProduct.city || '—'}</span>
              </div>
              <div>
                <span className="text-[#8b8176] block">Date Added:</span>
                <span className="text-[#30271f]">{formatDate(selectedProduct.created_at)}</span>
              </div>
              <div>
                <span className="text-[#8b8176] block">Availability:</span>
                <span
                  className={`font-bold ${
                    (selectedProduct as any).isSold ? 'text-[#8b622a]' : 'text-[#287447]'
                  }`}
                >
                  {(selectedProduct as any).isSold ? 'Sold' : 'In Stock'}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedProduct(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--trivena-burgundy)] bg-[#faf6ee] hover:bg-[#ebdcc4]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
