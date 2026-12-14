import { Check, ChevronLeft, LayoutGrid, Pencil, Pill, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { ConfirmDeleteDrawer } from '../components/shared/ConfirmDeleteDrawer';
import { EmptyStateCard } from '../components/shared/EmptyStateCard';
import { SlideOverDrawer } from '../components/shared/SlideOverDrawer';
import { StatCard } from '../components/shared/StatCard';
import { StateView } from '../components/shared/StateView';
import { useWarehouseContext } from '../context/warehouseContext';
import {
  countDistinctProductsInSection,
  countDistinctProductsInSections,
  formatMedicineCount,
} from '../lib/inventory';
import { COLOR_OPTIONS, resolveSectionColor } from '../lib/sectionColors';
import { supabase } from '../lib/supabase';
import type { Section } from '../types/types';

export default function Sections() {
  const { selectedWarehouse, loading, error, refresh } = useWarehouseContext();

  const [addVisible, setAddVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<string>(COLOR_OPTIONS[0].value);
  const [addError, setAddError] = useState<string | null>(null);

  const [editVisible, setEditVisible] = useState(false);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState<string>(COLOR_OPTIONS[0].value);
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Section | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const addInputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  if (loading) {
    return (
      <AppShell title="الأقسام" breadcrumb="الأقسام" activeTab="sections" onRefresh={onRefresh}>
        <StateView kind="loading" />
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell title="الأقسام" breadcrumb="الأقسام" activeTab="sections" onRefresh={onRefresh}>
        <StateView kind="error" onRetry={onRefresh} />
      </AppShell>
    );
  }

  const sections = selectedWarehouse?.sections ?? [];
  const totalProducts = countDistinctProductsInSections(sections);

  const openAddModal = () => {
    setNewName('');
    setNewColor(COLOR_OPTIONS[0].value);
    setAddError(null);
    setAddVisible(true);
    setTimeout(() => addInputRef.current?.focus(), 0);
  };

  const handleAddSection = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newName.trim()) {
      setAddError('يرجى إدخال اسم القسم.');
      return;
    }
    if (!selectedWarehouse) return;

    setAddError(null);
    setSubmitting(true);
    const { error: insertError } = await supabase.from('sections').insert({
      warehouse_id: selectedWarehouse.id,
      name: newName.trim(),
      color: newColor,
    });
    setSubmitting(false);

    if (insertError) {
      setAddError(insertError.message);
      return;
    }

    setAddVisible(false);
    refresh();
  };

  const openEditModal = (item: Section) => {
    setEditingSectionId(item.id);
    setEditName(item.name);
    setEditColor(item.color ?? COLOR_OPTIONS[0].value);
    setEditError(null);
    setEditVisible(true);
    setTimeout(() => editInputRef.current?.focus(), 0);
  };

  const handleSaveEdit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!editName.trim() || !editingSectionId) {
      setEditError('يرجى إدخال اسم القسم.');
      return;
    }

    setEditError(null);
    setSubmitting(true);
    const { error: updateError } = await supabase
      .from('sections')
      .update({ name: editName.trim(), color: editColor })
      .eq('id', editingSectionId);
    setSubmitting(false);

    if (updateError) {
      setEditError(updateError.message);
      return;
    }

    setEditVisible(false);
    refresh();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    setSubmitting(true);
    const { error: delError } = await supabase.from('sections').delete().eq('id', deleteTarget.id);
    setSubmitting(false);

    if (delError) {
      setDeleteError(delError.message);
      return;
    }

    setDeleteTarget(null);
    refresh();
  };

  const deleteFloorCount = deleteTarget?.floors?.length ?? 0;
  const deleteMedCount = deleteTarget ? countDistinctProductsInSection(deleteTarget) : 0;

  return (
    <AppShell
      title="الأقسام"
      breadcrumb="الأقسام"
      activeTab="sections"
      onRefresh={onRefresh}
      refreshing={refreshing}
    >
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          value={sections.length}
          label="أقسام المستودع"
          icon={<LayoutGrid size={22} />}
        />
        <StatCard
          value={totalProducts}
          label="إجمالي الأدوية"
          icon={<Pill size={22} />}
          variant="accent"
        />
      </div>

      {sections.length === 0 ? (
        <EmptyStateCard
          icon={<LayoutGrid size={32} />}
          title="لا توجد أقسام بعد"
          actionLabel="إضافة قسم"
          actionIcon={<Plus size={18} />}
          onAction={openAddModal}
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[22px] font-bold text-[#142c38]">أقسام المستودع</h2>
            <button
              type="button"
              onClick={openAddModal}
              className="h-[48px] px-5 rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] text-white font-semibold text-[16px] flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Plus size={18} />
              <span>إضافة قسم</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sections.map((item) => {
              const distinctCount = countDistinctProductsInSection(item);
              return (
                <div
                  key={item.id}
                  style={{ backgroundColor: resolveSectionColor(item.color) }}
                  className="rounded-[16px] p-5 min-h-[156px] flex flex-col justify-between gap-4 border border-[#dce5e9]/80 transition-all duration-150 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <LayoutGrid size={26} className="text-[#0f665f]" />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        aria-label="تعديل القسم"
                        className="w-10 h-10 rounded-[8px] bg-white border border-[#788992] hover:bg-[#f4f7f8] flex items-center justify-center text-[#142c38] cursor-pointer transition-colors"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteTarget(item);
                        }}
                        aria-label="حذف القسم"
                        className="w-10 h-10 rounded-[8px] bg-[#fceeef] border border-[#ce8a8f] hover:bg-[#fadadd] flex items-center justify-center text-[#9e2a2b] cursor-pointer transition-colors"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>

                  <Link
                    to={`/sections/${item.id}`}
                    className="flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <h3 className="text-[20px] font-bold text-[#142c38] group-hover:text-[#0f665f] transition-colors truncate">
                        {item.name}
                      </h3>
                      <p className="text-[15px] text-[#41545f] mt-0.5">
                        {formatMedicineCount(distinctCount)}
                      </p>
                    </div>
                    <ChevronLeft
                      size={20}
                      className="text-[#41545f] group-hover:text-[#0f665f] shrink-0 transition-colors"
                    />
                  </Link>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Add Section Drawer */}
      <SlideOverDrawer
        open={addVisible}
        title="إضافة قسم"
        onClose={() => setAddVisible(false)}
      >
        <form onSubmit={handleAddSection} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[16px] font-medium text-[#142c38]">اسم القسم *</label>
            <div
              className={`flex items-center bg-white border rounded-[10px] px-3.5 h-[50px] ${
                addError
                  ? 'border-[#9e2a2b] ring-1 ring-[#9e2a2b]'
                  : 'border-[#788992] focus-within:border-[#0f665f] focus-within:ring-1 focus-within:ring-[#0f665f]'
              }`}
            >
              <input
                ref={addInputRef}
                className="flex-1 h-full text-[16px] text-[#142c38] placeholder:text-[#788992] bg-transparent outline-none text-right"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (addError) setAddError(null);
                }}
                placeholder="أدخل اسم القسم"
              />
              {newName.length > 0 && (
                <button
                  type="button"
                  onClick={() => setNewName('')}
                  className="p-1 text-[#41545f] hover:bg-[#f1f5f6] rounded-full cursor-pointer"
                >
                  <X size={18} />
                </button>
              )}
            </div>
            {addError && <p className="text-[14px] text-[#9e2a2b]">{addError}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[16px] font-medium text-[#142c38]">لون القسم (اختياري)</label>
            <div className="flex flex-wrap gap-2.5">
              {COLOR_OPTIONS.map((c) => {
                const selected = newColor === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    onClick={() => setNewColor(c.value)}
                    style={{ backgroundColor: resolveSectionColor(c.value) }}
                    className={`w-[40px] h-[40px] rounded-full flex items-center justify-center border-2 cursor-pointer transition-all ${
                      selected ? 'border-[#0f665f] scale-105' : 'border-[#dce5e9] hover:border-[#788992]'
                    }`}
                  >
                    {selected && <Check size={17} className="text-[#0f665f]" />}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-[50px] rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] disabled:opacity-60 text-white font-semibold text-[16px] cursor-pointer transition-colors mt-1"
          >
            {submitting ? 'جارٍ الإضافة...' : 'إضافة القسم'}
          </button>
        </form>
      </SlideOverDrawer>

      {/* Edit Section Drawer */}
      <SlideOverDrawer
        open={editVisible}
        title="تعديل القسم"
        onClose={() => setEditVisible(false)}
      >
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[16px] font-medium text-[#142c38]">اسم القسم *</label>
            <div
              className={`flex items-center bg-white border rounded-[10px] px-3.5 h-[50px] ${
                editError
                  ? 'border-[#9e2a2b] ring-1 ring-[#9e2a2b]'
                  : 'border-[#788992] focus-within:border-[#0f665f] focus-within:ring-1 focus-within:ring-[#0f665f]'
              }`}
            >
              <input
                ref={editInputRef}
                className="flex-1 h-full text-[16px] text-[#142c38] placeholder:text-[#788992] bg-transparent outline-none text-right"
                value={editName}
                onChange={(e) => {
                  setEditName(e.target.value);
                  if (editError) setEditError(null);
                }}
                placeholder="أدخل اسم القسم"
              />
              {editName.length > 0 && (
                <button
                  type="button"
                  onClick={() => setEditName('')}
                  className="p-1 text-[#41545f] hover:bg-[#f1f5f6] rounded-full cursor-pointer"
                >
                  <X size={18} />
                </button>
              )}
            </div>
            {editError && <p className="text-[14px] text-[#9e2a2b]">{editError}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[16px] font-medium text-[#142c38]">لون القسم (اختياري)</label>
            <div className="flex flex-wrap gap-2.5">
              {COLOR_OPTIONS.map((c) => {
                const selected = editColor === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    onClick={() => setEditColor(c.value)}
                    style={{ backgroundColor: resolveSectionColor(c.value) }}
                    className={`w-[40px] h-[40px] rounded-full flex items-center justify-center border-2 cursor-pointer transition-all ${
                      selected ? 'border-[#0f665f] scale-105' : 'border-[#dce5e9] hover:border-[#788992]'
                    }`}
                  >
                    {selected && <Check size={17} className="text-[#0f665f]" />}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-[50px] rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] disabled:opacity-60 text-white font-semibold text-[16px] cursor-pointer transition-colors mt-1"
          >
            {submitting ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
          </button>
        </form>
      </SlideOverDrawer>

      {/* Delete Section Confirmation */}
      <ConfirmDeleteDrawer
        open={Boolean(deleteTarget)}
        title="حذف القسم؟"
        message={
          deleteError
            ? deleteError
            : `سيُحذف قسم "${deleteTarget?.name ?? ''}" (${deleteFloorCount} رفوف و ${deleteMedCount} أدوية) نهائياً.`
        }
        confirmLabel="حذف القسم ومحتوياته"
        loading={submitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
