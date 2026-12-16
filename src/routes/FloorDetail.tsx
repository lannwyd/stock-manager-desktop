import { Box, Layers, Pill, Plus, Search, SearchX, X } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { BatchesTable } from '../components/shared/BatchesTable';
import { EmptyStateCard } from '../components/shared/EmptyStateCard';
import { SlideOverDrawer } from '../components/shared/SlideOverDrawer';
import { StatCard } from '../components/shared/StatCard';
import { StateView } from '../components/shared/StateView';
import { useWarehouseContext } from '../context/warehouseContext';
import type { BatchWithLocation } from '../lib/inventory';
import { supabase } from '../lib/supabase';

export default function FloorDetail() {
  const navigate = useNavigate();
  const { sectionId, floorId } = useParams<{ sectionId: string; floorId: string }>();
  const { selectedWarehouse, loading, error, refresh } = useWarehouseContext();

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [addVisible, setAddVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDci, setNewDci] = useState('');
  const [newLot, setNewLot] = useState('');
  const [newExpiryMonth, setNewExpiryMonth] = useState('');
  const [newExpiryYear, setNewExpiryYear] = useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const dciRef = useRef<HTMLInputElement>(null);
  const lotRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
  const quantityRef = useRef<HTMLInputElement>(null);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const section = selectedWarehouse?.sections.find((s) => s.id === sectionId);
  const floor = section?.floors.find((f) => f.id === floorId);

  const filteredBatches = useMemo<BatchWithLocation[]>(() => {
    if (!floor || !section) return [];
    const sorted = [...(floor.stock_batches ?? [])]
      .sort((a, b) => (a.products?.name ?? '').localeCompare(b.products?.name ?? '', 'ar'))
      .map((batch) => ({
        ...batch,
        warehouseId: selectedWarehouse?.id ?? '',
        warehouseName: selectedWarehouse?.name ?? '',
        sectionId: section.id,
        sectionName: section.name,
        floorId: floor.id,
        floorName: floor.name,
      }));

    if (!search.trim()) return sorted;
    const query = search.trim().toLowerCase();
    return sorted.filter(
      (b) =>
        b.products?.name.toLowerCase().includes(query) ||
        b.products?.dci.toLowerCase().includes(query)
    );
  }, [floor, section, selectedWarehouse, search]);

  if (loading) {
    return (
      <AppShell title="تفاصيل الرف" breadcrumb="الأقسام" activeTab="sections" onRefresh={onRefresh}>
        <StateView kind="loading" />
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell title="تفاصيل الرف" breadcrumb="الأقسام" activeTab="sections" onRefresh={onRefresh}>
        <StateView kind="error" onRetry={onRefresh} />
      </AppShell>
    );
  }

  if (!floor || !section) {
    return (
      <AppShell title="الرف غير موجود" breadcrumb="الأقسام" activeTab="sections" onRefresh={onRefresh}>
        <EmptyStateCard
          icon={<Layers size={32} />}
          title="الرف غير موجود"
          actionLabel="العودة للأقسام"
          onAction={() => navigate('/sections')}
        />
      </AppShell>
    );
  }

  const totalUnits = (floor.stock_batches ?? []).reduce((sum, b) => sum + (b.quantity ?? 0), 0);
  const totalBatches = floor.stock_batches?.length ?? 0;

  const resetForm = () => {
    setNewName('');
    setNewDci('');
    setNewLot('');
    setNewExpiryMonth('');
    setNewExpiryYear('');
    setNewQuantity('');
    setFormError(null);
  };

  const openAddModal = () => {
    resetForm();
    setAddVisible(true);
    setTimeout(() => nameRef.current?.focus(), 0);
  };

  const handleAddition = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newName.trim() || !newDci.trim() || !newLot.trim()) {
      setFormError('يرجى إدخال اسم الدواء، المادة الفعالة (DCI)، ورقم التشغيلة (LOT).');
      return;
    }

    const month = newExpiryMonth.trim().padStart(2, '0');
    const year = newExpiryYear.trim();
    const monthNum = parseInt(month, 10);
    if (!/^\d{2}$/.test(month) || monthNum < 1 || monthNum > 12 || !/^\d{4}$/.test(year)) {
      setFormError('يرجى إدخال شهر (01–12) وسنة (4 أرقام) صحيحين.');
      return;
    }
    const expiryDate = `${year}-${month}-01`;

    const qty = parseInt(newQuantity, 10);
    if (Number.isNaN(qty) || qty <= 0) {
      setFormError('أدخل كمية صحيحة أكبر من 0.');
      return;
    }

    setFormError(null);
    setSubmitting(true);

    let productId: string;
    const { data: existingProduct } = await supabase
      .from('products')
      .select('id')
      .eq('name', newName.trim())
      .eq('dci', newDci.trim())
      .maybeSingle();

    if (existingProduct) {
      productId = existingProduct.id;
    } else {
      const { data: createdProduct, error: productError } = await supabase
        .from('products')
        .insert({ name: newName.trim(), dci: newDci.trim() })
        .select('id')
        .single();

      if (productError || !createdProduct) {
        setSubmitting(false);
        setFormError(productError?.message ?? 'تعذر إنشاء الدواء.');
        return;
      }
      productId = createdProduct.id;
    }

    const { error: batchError } = await supabase.from('stock_batches').insert({
      product_id: productId,
      floor_id: floorId,
      lot: newLot.trim(),
      expiry_date: expiryDate,
      quantity: qty,
    });

    setSubmitting(false);

    if (batchError) {
      setFormError(batchError.message);
      return;
    }

    setAddVisible(false);
    resetForm();
    refresh();
  };

  const handleEnterNext = (
    e: React.KeyboardEvent<HTMLInputElement>,
    next?: React.RefObject<HTMLInputElement | null>
  ) => {
    if (e.key !== 'Enter') return;
    if (next) {
      e.preventDefault();
      next.current?.focus();
    }
  };

  const isSearching = search.trim().length > 0;

  return (
    <AppShell
      title={floor.name}
      breadcrumb={`${section.name}  /  ${floor.name}`}
      activeTab="sections"
      onRefresh={onRefresh}
      refreshing={refreshing}
    >
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          value={totalBatches}
          label="منتجات مختلفة"
          icon={<Pill size={22} />}
        />
        <StatCard
          value={totalUnits}
          label="إجمالي الوحدات"
          icon={<Box size={22} />}
          variant="accent"
        />
      </div>

      {/* Search + Add Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex-1 flex items-center bg-white h-[50px] rounded-[12px] border border-[#788992] px-4 gap-3 focus-within:border-[#0f665f] focus-within:ring-1 focus-within:ring-[#0f665f]">
          <Search size={20} className="text-[#41545f] shrink-0" />
          <input
            className="flex-1 h-full text-[16px] text-[#142c38] placeholder:text-[#788992] bg-transparent outline-none text-right"
            placeholder="ابحث باسم الدواء أو DCI..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoCorrect="off"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="p-1 rounded-full hover:bg-[#f1f5f6] text-[#41545f] cursor-pointer"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="h-[50px] px-5 rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] text-white font-semibold text-[16px] flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0"
        >
          <Plus size={18} />
          <span>إضافة دواء</span>
        </button>
      </div>

      {totalBatches > 0 && (
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-[#142c38]">
            أدوية الرف ({filteredBatches.length})
          </h2>
        </div>
      )}

      {filteredBatches.length === 0 ? (
        isSearching ? (
          <EmptyStateCard
            icon={<SearchX size={32} />}
            title="لا توجد نتائج مطابقة"
            actionLabel="مسح البحث"
            onAction={() => setSearch('')}
          />
        ) : (
          <EmptyStateCard
            icon={<Pill size={32} />}
            title="الرف فارغ حالياً"
            actionLabel="إضافة دواء"
            actionIcon={<Plus size={18} />}
            onAction={openAddModal}
          />
        )
      ) : (
        <BatchesTable
          batches={filteredBatches}
          warehouseName={selectedWarehouse?.name}
        />
      )}

      {/* Add Medicine Drawer */}
      <SlideOverDrawer
        open={addVisible}
        title={`إضافة دواء إلى ${floor.name}`}
        onClose={() => setAddVisible(false)}
      >
        <form onSubmit={handleAddition} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">اسم الدواء *</label>
            <input
              ref={nameRef}
              className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3.5 text-[16px] text-[#142c38] focus:border-[#0f665f] focus:outline-none text-right"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (formError) setFormError(null);
              }}
              onKeyDown={(e) => handleEnterNext(e, dciRef)}
              placeholder="مثال: باراسيتامول 500 ملغ"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">المادة الفعالة (DCI) *</label>
            <input
              ref={dciRef}
              className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3.5 text-[16px] text-[#142c38] focus:border-[#0f665f] focus:outline-none text-right"
              value={newDci}
              onChange={(e) => {
                setNewDci(e.target.value);
                if (formError) setFormError(null);
              }}
              onKeyDown={(e) => handleEnterNext(e, lotRef)}
              placeholder="مثال: Paracetamol"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">رقم التشغيلة (LOT) *</label>
            <input
              ref={lotRef}
              className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3.5 text-[16px] text-[#142c38] focus:border-[#0f665f] focus:outline-none text-right"
              value={newLot}
              onChange={(e) => {
                setNewLot(e.target.value);
                if (formError) setFormError(null);
              }}
              onKeyDown={(e) => handleEnterNext(e, monthRef)}
              placeholder="مثال: 24-P081"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">تاريخ الصلاحية (شهر / سنة) *</label>
            <div className="grid grid-cols-2 gap-3">
              <input
                ref={monthRef}
                type="number"
                maxLength={2}
                placeholder="شهر"
                className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3 text-[16px] text-center text-[#142c38] focus:border-[#0f665f] focus:outline-none"
                value={newExpiryMonth}
                onChange={(e) => {
                  setNewExpiryMonth(e.target.value);
                  if (formError) setFormError(null);
                }}
                onKeyDown={(e) => handleEnterNext(e, yearRef)}
              />
              <input
                ref={yearRef}
                type="number"
                maxLength={4}
                placeholder="سنة"
                className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3 text-[16px] text-center text-[#142c38] focus:border-[#0f665f] focus:outline-none"
                value={newExpiryYear}
                onChange={(e) => {
                  setNewExpiryYear(e.target.value);
                  if (formError) setFormError(null);
                }}
                onKeyDown={(e) => handleEnterNext(e, quantityRef)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">الكمية *</label>
            <input
              ref={quantityRef}
              type="number"
              className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3.5 text-[16px] text-[#142c38] focus:border-[#0f665f] focus:outline-none text-right"
              value={newQuantity}
              onChange={(e) => {
                setNewQuantity(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="0"
            />
          </div>

          {formError && (
            <div className="bg-[#fceeef] border border-[#ce8a8f] rounded-[9px] p-3 text-[14px] text-[#9e2a2b]">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-[50px] rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] disabled:opacity-60 text-white font-semibold text-[16px] cursor-pointer transition-colors mt-1"
          >
            {submitting ? 'جارٍ الإضافة...' : 'إضافة دواء'}
          </button>
        </form>
      </SlideOverDrawer>
    </AppShell>
  );
}
