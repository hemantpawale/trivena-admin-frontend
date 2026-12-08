import React, { useState, useEffect, useMemo } from 'react';
import { Store, Plus, Edit2, Trash2, Calendar, MapPin, Wallet } from 'lucide-react';
import { ExhibitionRecord } from '../types';
import { useToast } from '../contexts/ToastContext';
import { formatMoney, formatDate } from '../lib/formatters';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { DataTable, Column } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { Pill, PillVariant } from '../components/ui/Pill';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

const STORAGE_KEY = 'trivena_exhibitions';

function getExhibitionStatus(ex: ExhibitionRecord): {
  label: 'Upcoming' | 'Live now' | 'Completed';
  variant: PillVariant;
} {
  const today = new Date().toISOString().slice(0, 10);
  const from = ex.fromDate || '';
  const to = ex.toDate || from;
  if (from && today < from) return { label: 'Upcoming', variant: 'gold' };
  if (to && today > to) return { label: 'Completed', variant: 'neutral' };
  return { label: 'Live now', variant: 'success' };
}

export const Exhibition: React.FC = () => {
  const { success, error } = useToast();

  const [exhibitions, setExhibitions] = useState<ExhibitionRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore invalid storage
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(exhibitions));
    } catch {
      // ignore storage errors
    }
  }, [exhibitions]);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    area: '',
    city: 'Pune',
    fromDate: new Date().toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10),
    charges: '',
    contactPerson: '',
    contactNumber: '',
    notes: '',
  });

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      name: '',
      area: '',
      city: 'Pune',
      fromDate: new Date().toISOString().slice(0, 10),
      toDate: new Date().toISOString().slice(0, 10),
      charges: '',
      contactPerson: '',
      contactNumber: '',
      notes: '',
    });
    setIsFormOpen(true);
  };

  const openEditModal = (ex: ExhibitionRecord) => {
    setEditingId(ex.id);
    setFormData({
      name: ex.name,
      area: ex.area || '',
      city: ex.city || '',
      fromDate: ex.fromDate,
      toDate: ex.toDate,
      charges: String(ex.charges || ''),
      contactPerson: ex.contactPerson || '',
      contactNumber: ex.contactNumber || '',
      notes: ex.notes || '',
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      error('Exhibition name is required.');
      return;
    }

    const payload: ExhibitionRecord = {
      id: editingId || crypto.randomUUID(),
      name: formData.name.trim(),
      area: formData.area.trim(),
      city: formData.city.trim(),
      fromDate: formData.fromDate,
      toDate: formData.toDate || formData.fromDate,
      charges: parseFloat(formData.charges) || 0,
      contactPerson: formData.contactPerson.trim(),
      contactNumber: formData.contactNumber.trim(),
      notes: formData.notes.trim(),
      created_at: new Date().toISOString(),
    };

    if (editingId) {
      setExhibitions((prev) => prev.map((ex) => (ex.id === editingId ? payload : ex)));
      success('Exhibition updated.');
    } else {
      setExhibitions((prev) => [payload, ...prev]);
      success('Exhibition added.');
    }
    setIsFormOpen(false);
  };

  const stats = useMemo(() => {
    const totalCharges = exhibitions.reduce((s, e) => s + (Number(e.charges) || 0), 0);
    const liveCount = exhibitions.filter((e) => getExhibitionStatus(e).label === 'Live now').length;
    const upcomingCount = exhibitions.filter((e) => getExhibitionStatus(e).label === 'Upcoming').length;
    const uniqueCities = new Set(exhibitions.map((e) => e.city?.trim()).filter(Boolean)).size;
    return { totalCharges, liveCount, upcomingCount, uniqueCities };
  }, [exhibitions]);

  const columns: Column<ExhibitionRecord>[] = [
    {
      key: 'name',
      header: 'Exhibition',
      sortable: true,
      render: (item) => (
        <div className="flex flex-col py-0.5">
          <span className="font-medium text-[var(--trivena-text-primary)]">{item.name}</span>
          <span className="text-[11px] text-[var(--trivena-text-muted-aa)]">
            {[item.area, item.city].filter(Boolean).join(', ') || 'Venue TBD'}
          </span>
        </div>
      ),
    },
    {
      key: 'fromDate',
      header: 'Dates',
      sortable: true,
      render: (item) => (
        <span className="text-[12px]">
          {formatDate(item.fromDate)} – {formatDate(item.toDate)}
        </span>
      ),
    },
    {
      key: 'charges',
      header: 'Venue charges',
      sortable: true,
      className: 'tabular-nums',
      render: (item) => formatMoney(item.charges),
    },
    {
      key: 'contactPerson',
      header: 'Coordinator',
      hideOnTablet: true,
      render: (item) => item.contactPerson || '—',
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => {
        const st = getExhibitionStatus(item);
        return (
          <Pill variant={st.variant} dot>
            {st.label}
          </Pill>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (item) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => openEditModal(item)}
            aria-label={`Edit ${item.name}`}
            className="w-9 h-9 rounded-[8px] border border-[var(--trivena-border)] bg-white hover:border-[var(--trivena-gold)] flex items-center justify-center text-[var(--trivena-text-primary)] cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteId(item.id)}
            aria-label={`Delete ${item.name}`}
            className="w-9 h-9 rounded-[8px] border border-[var(--trivena-border)] bg-white hover:bg-[#fbeaea] hover:border-[#efcaca] flex items-center justify-center text-[var(--trivena-danger)] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Sales and finance"
        title="Exhibition management"
        subtitle="Manage boutique exhibition stalls, venues, event dates, and coordinator contacts"
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-[8px] bg-[var(--trivena-maroon)] hover:bg-[var(--trivena-maroon-hover)] text-white text-[13px] font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[var(--trivena-gold-light)]" aria-hidden="true" />
            <span>Add exhibition</span>
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <StatCard
          label="Total exhibitions"
          value={exhibitions.length}
          icon={<Store className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel={`${stats.liveCount} live`}
          deltaVariant="success"
          accent="maroon"
        />
        <StatCard
          label="Upcoming events"
          value={stats.upcomingCount}
          icon={<Calendar className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel="Scheduled"
          deltaVariant="gold"
          accent="gold"
        />
        <StatCard
          label="Venue cities"
          value={stats.uniqueCities}
          icon={<MapPin className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel="Locations"
          deltaVariant="neutral"
          accent="success"
        />
        <StatCard
          label="Total stall charges"
          value={formatMoney(stats.totalCharges)}
          icon={<Wallet className="w-[18px] h-[18px]" strokeWidth={1.75} />}
          deltaLabel="Cumulative"
          deltaVariant="gold"
          accent="warning"
        />
      </div>

      <DataTable
        data={exhibitions}
        columns={columns}
        keyExtractor={(item) => item.id}
        hideSelection
        searchPlaceholder="Search exhibition name, area, city or coordinator..."
        emptyState={
          <EmptyState
            icon={<Store className="w-5 h-5" strokeWidth={1.75} />}
            title="No exhibitions scheduled yet"
            description="Add your upcoming pop-up stalls and trunk shows to keep venues and stall charges organized."
            actionLabel="Add exhibition"
            onAction={openAddModal}
          />
        }
      />

      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingId ? 'Edit exhibition' : 'Add exhibition'}
        subtitle="Record venue details, event dates, and coordinator contacts"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-[12px] font-medium text-[var(--trivena-text-muted-aa)] mb-1">
                Exhibition name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Festive Trunk Show"
                className="w-full h-10 px-3 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] text-[var(--trivena-text-primary)]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--trivena-text-muted-aa)] mb-1">
                Venue / area
              </label>
              <input
                type="text"
                value={formData.area}
                onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                placeholder="Koregaon Park"
                className="w-full h-10 px-3 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] text-[var(--trivena-text-primary)]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--trivena-text-muted-aa)] mb-1">
                City
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="Pune"
                className="w-full h-10 px-3 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] text-[var(--trivena-text-primary)]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--trivena-text-muted-aa)] mb-1">
                From date
              </label>
              <input
                type="date"
                value={formData.fromDate}
                onChange={(e) => setFormData({ ...formData, fromDate: e.target.value })}
                className="w-full h-10 px-3 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] text-[var(--trivena-text-primary)]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--trivena-text-muted-aa)] mb-1">
                To date
              </label>
              <input
                type="date"
                value={formData.toDate}
                onChange={(e) => setFormData({ ...formData, toDate: e.target.value })}
                className="w-full h-10 px-3 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] text-[var(--trivena-text-primary)]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--trivena-text-muted-aa)] mb-1">
                Stall charges (₹)
              </label>
              <input
                type="number"
                min="0"
                value={formData.charges}
                onChange={(e) => setFormData({ ...formData, charges: e.target.value })}
                placeholder="25000"
                className="w-full h-10 px-3 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] text-[var(--trivena-text-primary)]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--trivena-text-muted-aa)] mb-1">
                Coordinator name
              </label>
              <input
                type="text"
                value={formData.contactPerson}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                placeholder="Contact person"
                className="w-full h-10 px-3 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] text-[var(--trivena-text-primary)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="min-h-[40px] px-4 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[13px] font-medium text-[var(--trivena-text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-[8px] bg-[var(--trivena-maroon)] hover:bg-[var(--trivena-maroon-hover)] text-[13px] font-medium text-white cursor-pointer"
            >
              {editingId ? 'Save changes' : 'Save exhibition'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            setExhibitions((prev) => prev.filter((e) => e.id !== deleteId));
            success('Exhibition removed.');
            setDeleteId(null);
          }
        }}
        title="Delete exhibition"
        message="Are you sure you want to remove this exhibition record?"
        confirmLabel="Delete"
      />
    </div>
  );
};
