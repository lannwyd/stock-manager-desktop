import { ArrowLeftRight, MapPin, Pencil, Pill, Trash2 } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { ConfirmDeleteDrawer } from '../components/shared/ConfirmDeleteDrawer';
import { EmptyStateCard } from '../components/shared/EmptyStateCard';
import { SlideOverDrawer } from '../components/shared/SlideOverDrawer';
import { StateView } from '../components/shared/StateView';
import { useWarehouseContext } from '../context/warehouseContext';
import { useProduct } from '../hooks/useProduct';
import { formatMonthYear } from '../lib/inventory';
import { supabase } from '../lib/supabase';

export default function ProductDetail() {
  const navigate = useNavigate();
  const { productId } = useParams<{ productId: string }>();
  const { product: batch, loading, error, refetch } = useProduct(productId ?? null);
  const { warehouses, selectedWarehouse, refresh } = useWarehouseContext();

  const [editVisible, setEditVisible] = useState(false);
  const [transferVisible, setTransferVisible] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);

  const [editName, setEditName] = useState('');
  const [editDci, setEditDci] = useState('');
  const [editQuantity, setEditQuantity] = useState('');
  const [editLot, setEditLot] = useState('');
  const [editExpiryMonth, setEditExpiryMonth] = useState('');
  const [editExpiryYear, setEditExpiryYear] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const [transferQuantity, setTransferQuantity] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [transferTargetWarehouseId, setTransferTargetWarehouseId] = useState<string | null>(null);
  const [transferSubmitError, setTransferSubmitError] = useState<string | null>(null);

  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const editNameRef = useRef<HTMLInputElement>(null);
  const editDciRef = useRef<HTMLInputElement>(null);
  const editQuantityRef = useRef<HTMLInputElement>(null);
  const editLotRef = useRef<HTMLInputElement>(null);
  const editMonthRef = useRef<HTMLInputElement>(null);
  const editYearRef = useRef<HTMLInputElement>(null);
  const transferQuantityRef = useRef<HTMLInputElement>(null);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refresh()]);
    setRefreshing(false);
  }, [refetch, refresh]);

  if (loading) {
    return (
      <AppShell title="تفاصيل الدواء" breadcrumb="تفاصيل الدواء" activeTab="meds" onRefresh={onRefresh}>
        <StateView kind="loading" />
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell title="تفاصيل الدواء" breadcrumb="تفاصيل الدواء" activeTab="meds" onRefresh={onRefresh}>
        <StateView kind="error" onRetry={onRefresh} />
      </AppShell>
    );
  }

  if (!batch) {
    return (
      <AppShell title="الدواء غير موجود" breadcrumb="تفاصيل الدواء" activeTab="meds" onRefresh={onRefresh}>
        <EmptyStateCard
          icon={<Pill size={32} />}
          title="الدواء غير موجود"
          actionLabel="العودة لقائمة الأدوية"
          onAction={() => navigate('/meds')}
        />
      </AppShell>
    );
  }

  let location: { warehouseName: string; sectionName: string; floorName: string } | null = null;
  for (const warehouse of warehouses) {
    for (const section of warehouse.sections ?? []) {
      for (const floor of section.floors ?? []) {
        if ((floor.stock_batches ?? []).some((b) => b.id === batch.id)) {
          location = {
            warehouseName: warehouse.name,
            sectionName: section.name,
            floorName: floor.name,
          };
        }
      }
    }
  }

  const otherWarehouses = warehouses.filter((w) => w.id !== selectedWarehouse?.id);

  const parsedTransferQty = parseInt(transferQuantity, 10);
  const isTransferQtyEmpty = transferQuantity.trim() === '';
  const isTransferQtyValid =
    !isTransferQtyEmpty &&
    !Number.isNaN(parsedTransferQty) &&
    parsedTransferQty > 0 &&
    parsedTransferQty <= batch.quantity;

  const transferQtyError = !isTransferQtyEmpty
    ? Number.isNaN(parsedTransferQty) || parsedTransferQty <= 0
      ? 'أدخل كمية أكبر من 0.'
      : parsedTransferQty > batch.quantity
        ? `الكمية تتجاوز المتاح (${batch.quantity}).`
        : null
    : null;

  const remainingAfterTransfer = isTransferQtyValid ? batch.quantity - parsedTransferQty : null;

  const openEditModal = () => {
    setEditName(batch.products?.name ?? '');
    setEditDci(batch.products?.dci ?? '');
    setEditQuantity(String(batch.quantity));
    setEditLot(batch.lot);
    const [year, month] = (batch.expiry_date ?? '').split('-');
    setEditExpiryMonth(month ?? '');
    setEditExpiryYear(year ?? '');
    setEditError(null);
    setEditVisible(true);
    setTimeout(() => editNameRef.current?.focus(), 0);
  };

  const handleSaveEdit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!editName.trim() || !editDci.trim() || !editLot.trim()) {
      setEditError('يرجى إدخال اسم الدواء، المادة الفعالة (DCI)، ورقم التشغيلة (LOT).');
      return;
    }

    const month = editExpiryMonth.trim().padStart(2, '0');
    const year = editExpiryYear.trim();
    const monthNum = parseInt(month, 10);
    if (!/^\d{2}$/.test(month) || monthNum < 1 || monthNum > 12 || !/^\d{4}$/.test(year)) {
      setEditError('يرجى إدخال شهر (01–12) وسنة (4 أرقام) صحيحين.');
      return;
    }
    const reconstructedExpiry = `${year}-${month}-01`;

    const qty = parseInt(editQuantity, 10);
    if (Number.isNaN(qty) || qty < 0) {
      setEditError('أدخل كمية صحيحة.');
      return;
    }

    setEditError(null);
    setSubmitting(true);

    if (batch.products?.id) {
      const { error: productError } = await supabase
        .from('products')
        .update({ name: editName.trim(), dci: editDci.trim() })
        .eq('id', batch.products.id);

      if (productError) {
        setSubmitting(false);
        setEditError(productError.message);
        return;
      }
    }

    const { error: updateError } = await supabase
      .from('stock_batches')
      .update({
        quantity: qty,
        lot: editLot.trim(),
        expiry_date: reconstructedExpiry,
      })
      .eq('id', batch.id);

    setSubmitting(false);

    if (updateError) {
      setEditError(updateError.message);
      return;
    }

    setEditVisible(false);
    refetch();
    refresh();
  };

  const openTransferModal = () => {
    setTransferQuantity(String(batch.quantity));
    setTransferNote('');
    setTransferTargetWarehouseId(otherWarehouses[0]?.id ?? null);
    setTransferSubmitError(null);
    setTransferVisible(true);
    setTimeout(() => transferQuantityRef.current?.focus(), 0);
  };

  const handleConfirmTransfer = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!transferTargetWarehouseId || !selectedWarehouse || !isTransferQtyValid) return;

    setTransferSubmitError(null);
    setSubmitting(true);

    const { error: movementError } = await supabase.from('stock_movements').insert({
      batch_id: batch.id,
      quantity: parsedTransferQty,
      movement_type: 'transfer',
      from_warehouse_id: selectedWarehouse.id,
      to_warehouse_id: transferTargetWarehouseId,
      note: transferNote.trim() || null,
      product_name: batch.products?.name ?? null,
      product_dci: batch.products?.dci ?? null,
    });

    if (movementError) {
      setSubmitting(false);
      setTransferSubmitError(movementError.message);
      return;
    }

    const remaining = batch.quantity - parsedTransferQty;
    if (remaining <= 0) {
      const { error: delError } = await supabase.from('stock_batches').delete().eq('id', batch.id);
      if (delError) {
        setSubmitting(false);
        setTransferSubmitError(delError.message);
        return;
      }
    } else {
      const { error: updateBatchError } = await supabase
        .from('stock_batches')
        .update({ quantity: remaining })
        .eq('id', batch.id);
      if (updateBatchError) {
        setSubmitting(false);
        setTransferSubmitError(updateBatchError.message);
        return;
      }
    }

    await refresh();
    setSubmitting(false);
    setTransferVisible(false);
    navigate(-1);
  };

  const handleConfirmDelete = async () => {
    setDeleteError(null);
    setSubmitting(true);
    const { error: delError } = await supabase.from('stock_batches').delete().eq('id', batch.id);
    setSubmitting(false);

    if (delError) {
      setDeleteError(delError.message);
      return;
    }

    await refresh();
    setDeleteVisible(false);
    navigate(-1);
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

  return (
    <AppShell
      title={batch.products?.name ?? 'تفاصيل الدواء'}
      breadcrumb="تفاصيل الدواء"
      activeTab="meds"
      onRefresh={onRefresh}
      refreshing={refreshing}
    >
      {/* Location + Expiry Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {location && (
          <div className="bg-white border border-[#dce5e9] rounded-[12px] px-4 py-2.5 flex items-center gap-2 text-[#0f665f]">
            <MapPin size={18} className="shrink-0" />
            <span className="text-[15px] font-medium">
              {location.warehouseName} · {location.sectionName} · {location.floorName}
            </span>
          </div>
        )}

        <span className="px-4 py-2 rounded-full bg-[#e6f4f0] text-[#0f665f] font-semibold text-[14.5px]">
          الصلاحية {formatMonthYear(batch.expiry_date)}
        </span>
      </div>

      {/* Split Details Card */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-7 bg-white border border-[#dce5e9] rounded-[16px] p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="text-[13.5px] text-[#41545f]">DCI</div>
            <div className="text-[19px] font-bold text-[#142c38] mt-0.5">
              {batch.products?.dci}
            </div>
          </div>

          <div>
            <div className="text-[13.5px] text-[#41545f]">LOT</div>
            <div className="text-[19px] font-bold text-[#142c38] mt-0.5">{batch.lot}</div>
          </div>

          <div>
            <div className="text-[13.5px] text-[#41545f]">تاريخ الصلاحية</div>
            <div className="text-[19px] font-bold text-[#142c38] mt-0.5">
              {formatMonthYear(batch.expiry_date)}
            </div>
          </div>
        </div>

        <div className="md:col-span-5 bg-[#e6f4f0] rounded-[16px] p-6 flex flex-col items-center justify-center text-center gap-1 min-h-[200px]">
          <Pill size={24} className="text-[#0f665f]" />
          <div className="text-[48px] leading-[58px] font-bold text-[#0f665f] mt-1">
            {batch.quantity}
          </div>
          <div className="text-[17px] font-semibold text-[#0f665f]">وحدة متوفرة</div>
        </div>
      </div>

      {/* Stacked Action Buttons */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={openEditModal}
          className="h-[50px] rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] text-white font-semibold text-[16px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Pencil size={18} />
          <span>تعديل</span>
        </button>

        <button
          type="button"
          onClick={openTransferModal}
          disabled={otherWarehouses.length === 0}
          className="h-[50px] rounded-[10px] bg-white border border-[#788992] hover:border-[#0f665f] hover:bg-[#f4f7f8] disabled:opacity-50 text-[#0f665f] font-semibold text-[16px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeftRight size={18} />
          <span>نقل إلى مستودع آخر</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setDeleteError(null);
            setDeleteVisible(true);
          }}
          className="h-[50px] rounded-[10px] bg-[#f8cdd2] hover:bg-[#f3b5bd] border border-[#e3939d] text-[#841f27] font-semibold text-[16px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Trash2 size={18} />
          <span>حذف الدفعة</span>
        </button>
      </div>

      {/* Edit Medicine Drawer */}
      <SlideOverDrawer
        open={editVisible}
        title="تعديل بيانات الدواء"
        onClose={() => setEditVisible(false)}
      >
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">اسم الدواء *</label>
            <input
              ref={editNameRef}
              className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3.5 text-[16px] text-[#142c38] focus:border-[#0f665f] focus:outline-none text-right"
              value={editName}
              onChange={(e) => {
                setEditName(e.target.value);
                if (editError) setEditError(null);
              }}
              onKeyDown={(e) => handleEnterNext(e, editDciRef)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">المادة الفعالة (DCI) *</label>
            <input
              ref={editDciRef}
              className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3.5 text-[16px] text-[#142c38] focus:border-[#0f665f] focus:outline-none text-right"
              value={editDci}
              onChange={(e) => {
                setEditDci(e.target.value);
                if (editError) setEditError(null);
              }}
              onKeyDown={(e) => handleEnterNext(e, editQuantityRef)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">الكمية *</label>
            <input
              ref={editQuantityRef}
              type="number"
              className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3.5 text-[16px] text-[#142c38] focus:border-[#0f665f] focus:outline-none text-right"
              value={editQuantity}
              onChange={(e) => {
                setEditQuantity(e.target.value);
                if (editError) setEditError(null);
              }}
              onKeyDown={(e) => handleEnterNext(e, editLotRef)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">رقم التشغيلة (LOT) *</label>
            <input
              ref={editLotRef}
              className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3.5 text-[16px] text-[#142c38] focus:border-[#0f665f] focus:outline-none text-right"
              value={editLot}
              onChange={(e) => {
                setEditLot(e.target.value);
                if (editError) setEditError(null);
              }}
              onKeyDown={(e) => handleEnterNext(e, editMonthRef)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">تاريخ الصلاحية (شهر / سنة) *</label>
            <div className="grid grid-cols-2 gap-3">
              <input
                ref={editMonthRef}
                type="number"
                maxLength={2}
                placeholder="شهر"
                className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3 text-[16px] text-center text-[#142c38] focus:border-[#0f665f] focus:outline-none"
                value={editExpiryMonth}
                onChange={(e) => {
                  setEditExpiryMonth(e.target.value);
                  if (editError) setEditError(null);
                }}
                onKeyDown={(e) => handleEnterNext(e, editYearRef)}
              />
              <input
                ref={editYearRef}
                type="number"
                maxLength={4}
                placeholder="سنة"
                className="h-[48px] bg-white border border-[#788992] rounded-[9px] px-3 text-[16px] text-center text-[#142c38] focus:border-[#0f665f] focus:outline-none"
                value={editExpiryYear}
                onChange={(e) => {
                  setEditExpiryYear(e.target.value);
                  if (editError) setEditError(null);
                }}
              />
            </div>
          </div>

          {editError && (
            <div className="bg-[#fceeef] border border-[#ce8a8f] rounded-[9px] p-3 text-[14px] text-[#9e2a2b]">
              {editError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-[50px] rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] disabled:opacity-60 text-white font-semibold text-[16px] cursor-pointer transition-colors mt-1"
          >
            {submitting ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
          </button>
        </form>
      </SlideOverDrawer>

      {/* Transfer Drawer */}
      <SlideOverDrawer
        open={transferVisible}
        title="نقل مخزون"
        onClose={() => setTransferVisible(false)}
      >
        <form onSubmit={handleConfirmTransfer} className="flex flex-col gap-3.5">
          <div className="bg-[#e6f4f0] rounded-[12px] p-3.5">
            <div className="text-[17px] font-bold text-[#142c38]">{batch.products?.name}</div>
            <div className="text-[14px] font-medium text-[#0f665f] mt-0.5">
              المتاح: {batch.quantity} وحدة • LOT {batch.lot}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">الكمية المراد تحويلها *</label>
            <input
              ref={transferQuantityRef}
              type="number"
              className={`h-[48px] bg-white border rounded-[9px] px-3.5 text-[16px] focus:outline-none text-right ${
                transferQtyError
                  ? 'border-[#9e2a2b] text-[#9e2a2b] ring-1 ring-[#9e2a2b]'
                  : 'border-[#788992] text-[#142c38] focus:border-[#0f665f]'
              }`}
              value={transferQuantity}
              onChange={(e) => {
                setTransferQuantity(e.target.value);
                if (transferSubmitError) setTransferSubmitError(null);
              }}
            />
            {transferQtyError ? (
              <p className="text-[14px] text-[#9e2a2b]">{transferQtyError}</p>
            ) : remainingAfterTransfer !== null ? (
              <p className="text-[14px] text-[#0f665f]">
                المتبقي بعد التحويل: {remainingAfterTransfer} وحدة
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[15px] font-medium text-[#142c38]">المستودع الوجهة *</label>
            {otherWarehouses.map((w) => {
              const selected = transferTargetWarehouseId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setTransferTargetWarehouseId(w.id)}
                  className={`h-[50px] px-4 rounded-[10px] border flex items-center justify-between cursor-pointer transition-colors ${
                    selected
                      ? 'border-[#0f665f] bg-white'
                      : 'border-[#788992] bg-white hover:bg-[#f4f7f8]'
                  }`}
                >
                  <span className="text-[16px] font-medium text-[#142c38]">{w.name}</span>
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      selected ? 'border-[#0f665f] bg-[#e6f4f0]' : 'border-[#788992]'
                    }`}
                  >
                    {selected && <span className="w-2.5 h-2.5 rounded-full bg-[#0f665f]" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[15px] font-medium text-[#142c38]">ملاحظة (اختياري)</label>
            <textarea
              className="min-h-[76px] bg-white border border-[#788992] rounded-[9px] p-3 text-[15px] text-[#142c38] focus:border-[#0f665f] focus:outline-none resize-none text-right"
              value={transferNote}
              onChange={(e) => setTransferNote(e.target.value)}
            />
          </div>

          {transferSubmitError && (
            <div className="bg-[#fceeef] border border-[#ce8a8f] rounded-[9px] p-3 text-[14px] text-[#9e2a2b]">
              {transferSubmitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !transferTargetWarehouseId || !isTransferQtyValid}
            className="h-[50px] rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] disabled:bg-[#cfd8dc] disabled:text-[#41545f] text-white font-semibold text-[16px] cursor-pointer transition-colors mt-1"
          >
            {submitting ? 'جارٍ النقل...' : 'تأكيد التحويل'}
          </button>
        </form>
      </SlideOverDrawer>

      {/* Delete Batch Confirmation */}
      <ConfirmDeleteDrawer
        open={deleteVisible}
        title="حذف الدفعة؟"
        message={
          deleteError
            ? deleteError
            : `سيُحذف ${batch.products?.name} (${batch.lot}) بكمية ${batch.quantity} وحدة نهائياً.`
        }
        confirmLabel="حذف الدفعة"
        loading={submitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteVisible(false)}
      />
    </AppShell>
  );
}
