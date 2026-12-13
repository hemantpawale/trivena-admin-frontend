import React, { useState } from 'react';
import {
  SlidersHorizontal,
  Palette,
  Sparkles,
  Layers,
  Building2,
  Database,
  Plus,
  Trash2,
  Download,
  Upload,
  AlertTriangle,
  Save,
  Check,
  Package,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { MasterItem, MasterVendor, MasterDefaults } from '../types';
import { SkuGenerator } from '../components/SkuGenerator';

type MasterTab = 'rates' | 'patterns' | 'colors' | 'types' | 'vendors' | 'products' | 'data';

export const Master: React.FC = () => {
  const {
    masterDefaults,
    updateMasterDefaults,
    patterns,
    colors,
    productTypes,
    vendors,
    addMasterItem,
    deleteMasterItem,
    addVendor,
    deleteVendor,
    checkMasterUsage,
    exportBackupData,
    restoreBackupData,
  } = useData();

  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<MasterTab>('rates');
  const [defaultsForm, setDefaultsForm] = useState<MasterDefaults>(masterDefaults);
  const [savedIndicator, setSavedIndicator] = useState(false);

  // Add Item Modals State
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [itemCategory, setItemCategory] = useState<'pattern' | 'color' | 'product_type'>('pattern');
  const [itemName, setItemName] = useState('');
  const [itemCode, setItemCode] = useState('');
  const [itemHexColor, setItemHexColor] = useState('#F5B895');

  // Add Vendor Modal State
  const [isAddVendorModalOpen, setIsAddVendorModalOpen] = useState(false);
  const [vendorForm, setVendorForm] = useState({
    name: '',
    contact_number: '',
    address: '',
    city: 'Pune',
    gst_number: '',
  });

  // Deletion Target State
  const [deleteTarget, setDeleteTarget] = useState<{
    category: 'pattern' | 'color' | 'product_type' | 'vendor';
    id: string;
    name: string;
  } | null>(null);

  const [blockedDeleteMsg, setBlockedDeleteMsg] = useState<string | null>(null);

  // Save Defaults on blur
  const handleAutoSaveDefaults = async () => {
    await updateMasterDefaults(defaultsForm);
    setSavedIndicator(true);
    setTimeout(() => setSavedIndicator(false), 2000);
  };

  // Add Master Item
  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) {
      error('Name cannot be empty.');
      return;
    }
    const ok = await addMasterItem(itemCategory, itemName, itemCode);
    if (ok) {
      setIsAddItemModalOpen(false);
      setItemName('');
      setItemCode('');
    }
  };

  // Add Vendor
  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorForm.name.trim()) {
      error('Vendor Name is required.');
      return;
    }
    const ok = await addVendor(vendorForm);
    if (ok) {
      setIsAddVendorModalOpen(false);
      setVendorForm({
        name: '',
        contact_number: '',
        address: '',
        city: 'Pune',
        gst_number: '',
      });
    }
  };

  const handleAttemptDelete = (
    category: 'pattern' | 'color' | 'product_type' | 'vendor',
    id: string,
    name: string
  ) => {
    const usage = checkMasterUsage(category, name);
    const totalUsage = usage.inProducts + usage.inSales;
    if (totalUsage > 0) {
      setBlockedDeleteMsg(
        `"${name}" is currently used in ${totalUsage} product record(s). Change those records first before deleting.`
      );
      return;
    }
    setDeleteTarget({ category, id, name });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.category === 'vendor') {
      await deleteVendor(deleteTarget.id);
    } else {
      await deleteMasterItem(deleteTarget.category, deleteTarget.id);
    }
    setDeleteTarget(null);
  };

  const handleDownloadBackup = () => {
    const json = exportBackupData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trivena-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    success('Backup downloaded.');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      restoreBackupData(text);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <PageHeader
        eyebrow="Sales and finance"
        title="Master"
        description="The lists, formulas, and defaults the platform uses when adding inventory and calculating prices."
      />

      {/* 2-Column Responsive Layout: Left Tabs Sidebar, Right Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-4 items-start">
        {/* Left Tabs Bar */}
        <div className="bg-white border border-[#ede4db] rounded-2xl p-2 flex lg:flex-col gap-1 overflow-x-auto shadow-2xs">
          <button
            onClick={() => setActiveTab('rates')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer text-left ${
              activeTab === 'rates'
                ? 'bg-[var(--trivena-burgundy)] text-white shadow-xs'
                : 'text-[#8a7376] hover:bg-[#faf4f2] hover:text-[var(--trivena-burgundy)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" />
              <span>SKU Generator</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('patterns')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer text-left ${
              activeTab === 'patterns'
                ? 'bg-[var(--trivena-burgundy)] text-white shadow-xs'
                : 'text-[#8a7376] hover:bg-[#faf4f2] hover:text-[var(--trivena-burgundy)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>Patterns</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-black/10">
              {patterns.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('colors')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer text-left ${
              activeTab === 'colors'
                ? 'bg-[var(--trivena-burgundy)] text-white shadow-xs'
                : 'text-[#8a7376] hover:bg-[#faf4f2] hover:text-[var(--trivena-burgundy)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4" />
              <span>Colors</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-black/10">
              {colors.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('types')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer text-left ${
              activeTab === 'types'
                ? 'bg-[var(--trivena-burgundy)] text-white shadow-xs'
                : 'text-[#8a7376] hover:bg-[#faf4f2] hover:text-[var(--trivena-burgundy)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4" />
              <span>Product Types</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-black/10">
              {productTypes.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('vendors')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer text-left ${
              activeTab === 'vendors'
                ? 'bg-[var(--trivena-burgundy)] text-white shadow-xs'
                : 'text-[#8a7376] hover:bg-[#faf4f2] hover:text-[var(--trivena-burgundy)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              <span>Vendors</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-black/10">
              {vendors.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('data')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer text-left ${
              activeTab === 'data'
                ? 'bg-[var(--trivena-burgundy)] text-white shadow-xs'
                : 'text-[#8a7376] hover:bg-[#faf4f2] hover:text-[var(--trivena-burgundy)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4" />
              <span>Backup & Data</span>
            </div>
          </button>
        </div>

        {/* Right Tab Panel */}
        <div className="min-w-0">
          {/* TAB 1: SKU Generator */}
          {activeTab === 'rates' && <SkuGenerator />}

          {/* TAB 2, 3, 4: Patterns, Colors, Product Types */}
          {(activeTab === 'patterns' || activeTab === 'colors' || activeTab === 'types') && (
            <div className="bg-white border border-[#ede4db] rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-lg text-[var(--trivena-burgundy)] capitalize">
                    Master {activeTab === 'types' ? 'Product Types' : activeTab}
                  </h3>
                  <p className="text-xs text-[#8a7376]">
                    Options used in saree dropdowns and SKU generation.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setItemCategory(
                      activeTab === 'patterns'
                        ? 'pattern'
                        : activeTab === 'colors'
                        ? 'color'
                        : 'product_type'
                    );
                    setItemName('');
                    setItemCode('');
                    setIsAddItemModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-xs font-bold text-white rounded-xl shadow-xs transition"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--trivena-gold-light)]" />
                  <span>Add New</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ede4db] bg-[#faf4f2] text-[var(--trivena-burgundy)] font-bold uppercase text-[11px]">
                      <th className="py-2.5 px-3 w-12 text-center">No.</th>
                      <th className="py-2.5 px-3">Name</th>
                      <th className="py-2.5 px-3">SKU Code</th>
                      <th className="py-2.5 px-3 text-center">Used in</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#faf4f2]">
                    {(() => {
                      const items =
                        activeTab === 'patterns'
                          ? patterns
                          : activeTab === 'colors'
                          ? colors
                          : productTypes;
                      const cat =
                        activeTab === 'patterns'
                          ? 'pattern'
                          : activeTab === 'colors'
                          ? 'color'
                          : 'product_type';

                      if (items.length === 0) {
                        return (
                          <tr>
                            <td colSpan={5} className="p-0">
                              <EmptyState
                                title={`No ${cat.replace('_', ' ')}s added yet`}
                                description="Add master attributes here so they appear in saree purchase and SKU builders."
                                actionLabel="Add new"
                                onAction={() => {
                                  setItemCategory(cat);
                                  setItemName('');
                                  setItemCode('');
                                  setIsAddItemModalOpen(true);
                                }}
                                compact
                              />
                            </td>
                          </tr>
                        );
                      }

                      return items.map((item, idx) => {
                        const usage = checkMasterUsage(cat, item.name);
                        const totalUsage = usage.inProducts + usage.inSales;

                        return (
                          <tr key={item.id} className="hover:bg-[#faf4f2]/70">
                            <td className="py-2.5 px-3 text-center font-semibold text-[#8a7376]">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-[#2a1519]">
                              {cat === 'color' && (
                                <span className="inline-block w-3 h-3 rounded-full mr-2 border border-[#ede4db] align-middle bg-[#f5b895]" />
                              )}
                              {item.name}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-[var(--trivena-burgundy)]">
                              {item.code || '—'}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  totalUsage > 0
                                    ? 'bg-[#eaf4ed] text-[#287447]'
                                    : 'bg-[#faf4f2] text-[#8a7376]'
                                }`}
                              >
                                {totalUsage > 0 ? `${totalUsage} products` : 'Not used yet'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                onClick={() => handleAttemptDelete(cat, item.id, item.name)}
                                className="p-1 rounded text-[#8a7376] hover:text-[#9b1c1c] hover:bg-[#fdf2f2]"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: Vendors */}
          {activeTab === 'vendors' && (
            <div className="bg-white border border-[#ede4db] rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif font-bold text-lg text-[var(--trivena-burgundy)]">Vendor Registry</h3>
                  <p className="text-xs text-[#8a7376]">
                    Suppliers and weaving partners with location and GST records.
                  </p>
                </div>
                <button
                  onClick={() => setIsAddVendorModalOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-xs font-bold text-white rounded-xl shadow-xs transition"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--trivena-gold-light)]" />
                  <span>Add Vendor</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ede4db] bg-[#faf4f2] text-[var(--trivena-burgundy)] font-bold uppercase text-[11px]">
                      <th className="py-2.5 px-3 w-12 text-center">No.</th>
                      <th className="py-2.5 px-3">Vendor Name</th>
                      <th className="py-2.5 px-3">City</th>
                      <th className="py-2.5 px-3">Contact</th>
                      <th className="py-2.5 px-3">GSTIN</th>
                      <th className="py-2.5 px-3 text-center">Usage</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#faf4f2]">
                    {vendors.map((v, idx) => {
                      const usage = checkMasterUsage('vendor', v.name);
                      const totalUsage = usage.inProducts + usage.inSales;

                      return (
                        <tr key={v.id} className="hover:bg-[#faf4f2]/70">
                          <td className="py-2.5 px-3 text-center font-semibold text-[#8a7376]">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#2a1519]">{v.name}</td>
                          <td className="py-2.5 px-3 text-[#8a7376]">{v.city || '—'}</td>
                          <td className="py-2.5 px-3 text-[#8a7376]">{v.contact_number || '—'}</td>
                          <td className="py-2.5 px-3 font-mono text-[var(--trivena-burgundy)]">{v.gst_number || '—'}</td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                totalUsage > 0
                                  ? 'bg-[#eaf4ed] text-[#287447]'
                                  : 'bg-[#faf4f2] text-[#8a7376]'
                              }`}
                            >
                              {totalUsage > 0 ? `${totalUsage} items` : 'Not used'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={() => handleAttemptDelete('vendor', v.id, v.name)}
                              className="p-1 rounded text-[#8a7376] hover:text-[#9b1c1c] hover:bg-[#fdf2f2]"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {vendors.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-0">
                          <EmptyState
                            icon={<Building2 className="w-5 h-5" strokeWidth={1.75} />}
                            title="No vendors registered yet"
                            description="Add weaving partners and textile suppliers to track purchase spend by vendor."
                            actionLabel="Add vendor"
                            onAction={() => setIsAddVendorModalOpen(true)}
                            compact
                          />
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: Backup & Data */}
          {activeTab === 'data' && (
            <div className="bg-white border border-[#ede4db] rounded-2xl p-5 shadow-xs space-y-4">
              <h3 className="font-serif font-bold text-lg text-[var(--trivena-burgundy)]">Data Backup & Migration</h3>
              <p className="text-xs text-[#8a7376]">
                Save or migrate complete JSON archives of products, sales, expenses, invoices, and settings.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="bg-[#faf4f2] border border-[#ede4db] rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <Download className="w-5 h-5 text-[var(--trivena-burgundy)] mb-2" />
                    <h4 className="font-serif font-bold text-base text-[var(--trivena-burgundy)] mb-1">
                      Download Backup
                    </h4>
                    <p className="text-xs text-[#8a7376] mb-4">
                      Saves every product, sale, invoice, expense, and master list to a single JSON archive.
                    </p>
                  </div>
                  <button
                    onClick={handleDownloadBackup}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] text-xs font-bold text-white rounded-xl shadow-xs transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download JSON Backup</span>
                  </button>
                </div>

                <div className="bg-[#faf4f2] border border-[#ede4db] rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <Upload className="w-5 h-5 text-[var(--trivena-rose)] mb-2" />
                    <h4 className="font-serif font-bold text-base text-[var(--trivena-burgundy)] mb-1">
                      Restore / Migrate Archive
                    </h4>
                    <p className="text-xs text-[#8a7376] mb-4">
                      Upload a previously saved TRIVENA backup file to restore records. Only non-duplicate items are added.
                    </p>
                  </div>
                  <label className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white border border-[#ede4db] hover:border-[var(--trivena-burgundy)] text-xs font-bold text-[var(--trivena-burgundy)] rounded-xl shadow-2xs transition cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Choose Backup File</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleRestoreFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Blocked Deletion Notice Modal */}
      <Modal
        isOpen={Boolean(blockedDeleteMsg)}
        onClose={() => setBlockedDeleteMsg(null)}
        title="Cannot Delete Master Item"
        subtitle="This master entry is currently locked by inventory items."
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-start gap-3 bg-[#fdf2f2] border border-[#fbd5d5] p-3 rounded-xl text-[#9b1c1c]">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{blockedDeleteMsg}</p>
          </div>
          <div className="flex justify-end pt-2">
            <button
              onClick={() => setBlockedDeleteMsg(null)}
              className="px-4 py-1.5 bg-[var(--trivena-burgundy)] text-white text-xs font-bold rounded-xl"
            >
              OK
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL: Add Master Item */}
      <Modal
        isOpen={isAddItemModalOpen}
        onClose={() => setIsAddItemModalOpen(false)}
        title={`Add Master ${itemCategory.replace('_', ' ')}`}
        subtitle="This item will automatically appear in dropdowns across the application."
        maxWidth="sm"
      >
        <form onSubmit={handleAddItem} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-[#8a7376] mb-1">
              Name <span className="text-[#9b1c1c]">*</span>
            </label>
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Maheshwari / Pista"
              className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-hidden focus:border-[var(--trivena-burgundy)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#8a7376] mb-1">Code (2-letter SKU tag)</label>
            <input
              type="text"
              maxLength={3}
              value={itemCode}
              onChange={(e) => setItemCode(e.target.value.toUpperCase())}
              placeholder="e.g. PE"
              className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-[var(--trivena-burgundy)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#ede4db]">
            <button
              type="button"
              onClick={() => setIsAddItemModalOpen(false)}
              className="px-3.5 py-1.5 text-xs font-semibold text-[#2a1519] bg-[#f7f4ef] rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-bold text-white bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] rounded-xl"
            >
              Save Item
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Add Vendor */}
      <Modal
        isOpen={isAddVendorModalOpen}
        onClose={() => setIsAddVendorModalOpen(false)}
        title="Add Master Vendor"
        subtitle="Register vendor for purchase imports and billing."
        maxWidth="md"
      >
        <form onSubmit={handleAddVendor} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-[#8a7376] mb-1">
              Vendor Name <span className="text-[#9b1c1c]">*</span>
            </label>
            <input
              type="text"
              required
              value={vendorForm.name}
              onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
              placeholder="e.g. Bharat Synthetics"
              className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-hidden focus:border-[var(--trivena-burgundy)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">Contact Phone</label>
              <input
                type="text"
                value={vendorForm.contact_number}
                onChange={(e) => setVendorForm({ ...vendorForm, contact_number: e.target.value })}
                placeholder="Phone number"
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#8a7376] mb-1">City</label>
              <input
                type="text"
                value={vendorForm.city}
                onChange={(e) => setVendorForm({ ...vendorForm, city: e.target.value })}
                placeholder="City"
                className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#8a7376] mb-1">GSTIN</label>
            <input
              type="text"
              value={vendorForm.gst_number}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, gst_number: e.target.value.toUpperCase() })
              }
              placeholder="GST Number"
              className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-1.5 text-xs font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#ede4db]">
            <button
              type="button"
              onClick={() => setIsAddVendorModalOpen(false)}
              className="px-3.5 py-1.5 text-xs font-semibold text-[#2a1519] bg-[#f7f4ef] rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-bold text-white bg-[var(--trivena-burgundy)] hover:bg-[var(--trivena-burgundy-dark)] rounded-xl"
            >
              Save Vendor
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Confirm Deletion"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete Item"
      />
    </div>
  );
};
