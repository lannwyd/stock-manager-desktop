import { Box, ChevronLeft, Layers, LayoutGrid, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { ConfirmDeleteDrawer } from '../components/shared/ConfirmDeleteDrawer';
import { EmptyStateCard } from '../components/shared/EmptyStateCard';
import { SlideOverDrawer } from '../components/shared/SlideOverDrawer';
import { StatCard } from '../components/shared/StatCard';
import { StateView } from '../components/shared/StateView';
import { useWarehouseContext } from '../context/warehouseContext';
import { formatMedicineCount } from '../lib/inventory';
import { supabase } from '../lib/supabase';
import type { Floor } from '../types/types';

export default function SectionDetail() {
  const { sectionId } = useParams<{ sectionId: string }>();
  const { selectedWarehouse, loading, error, refresh } = useWarehouseContext();
  const navigate = useNavigate();

  const [addVisible, setAddVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const [editVisible, setEditVisible] = useState(false);
  const [editingFloorId, setEditingFloorId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Floor | null>(null);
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
      <AppShell title="تفاصيل القسم" breadcrumb="الأقسام" activeTab="sections" onRefresh={onRefresh}>
        <StateView kind="loading" />
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell title="تفاصيل القسم" breadcrumb="الأقسام" activeTab="sections" onRefresh={onRefresh}>
        <StateView kind="error" onRetry={onRefresh} />
      </AppShell>
    );
  }

  const section = selectedWarehouse?.sections.find((s) => s.id === sectionId);

  if (!section) {
    return (
      <AppShell title="القسم غير موجود" breadcrumb="الأقسام" activeTab="sections" onRefresh={onRefresh}>
        <EmptyStateCard
          icon={<Layers size={32} />}
          title="القسم غير موجود"
          actionLabel="العودة للأقسام"
          onAction={() => navigate('/sections')}
        />
      </AppShell>
    );
  }

  const floors = section.floors ?? [];
  const totalUnits = floors.reduce(
    (sum, floor) =>
      sum + (floor.stock_batches ?? []).reduce((bSum, batch) => bSum + (batch.quantity ?? 0), 0),
    0
  );

  const openAddModal = () => {
    setNewName('');
    setAddError(null);
    setAddVisible(true);
    setTimeout(() => addInputRef.current?.focus(), 0);
  };

  const handleAddFloor = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newName.trim()) {
      setAddError('يرجى إدخال اسم الرف.');
      return;
    }

    setAddError(null);
    setSubmitting(true);
    const { error: insertError } = await supabase.from('floors').insert({
      section_id: sectionId,
      name: newName.trim(),
    });
    setSubmitting(false);

    if (insertError) {
      setAddError(insertError.message);
      return;
    }

    setAddVisible(false);
    refresh();
  };

  const openEditModal = (floor: Floor) => {
    setEditingFloorId(floor.id);
    setEditName(floor.name);
    setEditError(null);
    setEditVisible(true);
    setTimeout(() => editInputRef.current?.focus(), 0);
  };

  const handleSaveEdit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!editName.trim() || !editingFloorId) {
      setEditError('يرجى إدخال اسم الرف.');
      return;
    }

    setEditError(null);
    setSubmitting(true);
    const { error: updateError } = await supabase
      .from('floors')
      .update({ name: editName.trim() })
      .eq('id', editingFloorId);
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
    const { error: delError } = await supabase.from('floors').delete().eq('id', deleteTarget.id);
    setSubmitting(false);

    if (delError) {
      setDeleteError(delError.message);
      return;
    }

    setDeleteTarget(null);
    refresh();
  };

  return (
    <AppShell
      title={section.name}
      breadcrumb={section.name}
      activeTab="sections"
      onRefresh={onRefresh}
      refreshing={refreshing}
    >
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          value={floors.length}
          label="عدد الرفوف"
          icon={<LayoutGrid size={22} />}
        />
        <StatCard
          value={totalUnits}
          label="إجمالي الوحدات"
          icon={<Box size={22} />}
          variant="accent"
        />
      </div>

      {floors.length === 0 ? (
        <EmptyStateCard
          icon={<Layers size={32} />}
          title="لا توجد رفوف بعد"
          actionLabel="إضافة رف"
          actionIcon={<Plus size={18} />}
          onAction={openAddModal}
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[22px] font-bold text-[#142c38]">رفوف القسم</h2>
            <button
              type="button"
              onClick={openAddModal}
              className="h-[48px] px-5 rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] text-white font-semibold text-[16px] flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Plus size={18} />
              <span>إضافة رف</span>
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {floors.map((item) => {
              const batches = item.stock_batches ?? [];
              const distinctCount = new Set(batches.map((b) => b.products?.name).filter(Boolean)).size;
              const floorUnits = batches.reduce((sum, b) => sum + (b.quantity ?? 0), 0);

              return (
                <div
                  key={item.id}
                  className="bg-white border border-[#dce5e9] rounded-[16px] px-6 py-4 flex items-center justify-between gap-4 hover:border-[#788992] transition-all duration-150"
                >
                  <Link
                    to={`/sections/${sectionId}/${item.id}`}
                    className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0">
                      <h3 className="text-[19px] font-bold text-[#142c38] group-hover:text-[#0f665f] transition-colors truncate">
                        {item.name}
                      </h3>
                      <p className="text-[14.5px] text-[#41545f] mt-0.5">
                        {floorUnits > 0 ? `${floorUnits} وحدة متوفرة` : 'فارغ'}
                      </p>
                    </div>
                    <span className="text-[16px] font-bold text-[#0f665f] shrink-0">
                      {formatMedicineCount(distinctCount)}
                    </span>
                  </Link>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label="تعديل الرف"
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
                      aria-label="حذف الرف"
                      className="w-10 h-10 rounded-[8px] bg-[#fceeef] border border-[#ce8a8f] hover:bg-[#fadadd] flex items-center justify-center text-[#9e2a2b] cursor-pointer transition-colors"
                    >
                      <Trash2 size={17} />
                    </button>
                    <Link
                      to={`/sections/${sectionId}/${item.id}`}
                      className="p-2 text-[#41545f] hover:text-[#0f665f]"
                    >
                      <ChevronLeft size={20} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Add Floor Drawer */}
      <SlideOverDrawer
        open={addVisible}
        title="إضافة رف"
        onClose={() => setAddVisible(false)}
      >
        <form onSubmit={handleAddFloor} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[16px] font-medium text-[#142c38]">اسم الرف *</label>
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
                placeholder="الرف الرابع"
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

          <button
            type="submit"
            disabled={submitting}
            className="h-[50px] rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] disabled:opacity-60 text-white font-semibold text-[16px] cursor-pointer transition-colors mt-1"
          >
            {submitting ? 'جارٍ الإضافة...' : 'إضافة الرف'}
          </button>
        </form>
      </SlideOverDrawer>

      {/* Edit Floor Drawer */}
      <SlideOverDrawer
        open={editVisible}
        title="تعديل الرف"
        onClose={() => setEditVisible(false)}
      >
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[16px] font-medium text-[#142c38]">اسم الرف *</label>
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
                placeholder="أدخل اسم الرف"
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

          <button
            type="submit"
            disabled={submitting}
            className="h-[50px] rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] disabled:opacity-60 text-white font-semibold text-[16px] cursor-pointer transition-colors mt-1"
          >
            {submitting ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
          </button>
        </form>
      </SlideOverDrawer>

      {/* Delete Floor Confirmation */}
      <ConfirmDeleteDrawer
        open={Boolean(deleteTarget)}
        title="حذف الرف؟"
        message={
          deleteError
            ? deleteError
            : `سيُحذف "${deleteTarget?.name ?? ''}" وجميع دفعاته نهائياً.`
        }
        confirmLabel="حذف الرف ومحتوياته"
        loading={submitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
