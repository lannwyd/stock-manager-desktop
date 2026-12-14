import { History, Search, SearchX, Trash2, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { ConfirmDeleteDrawer } from '../components/shared/ConfirmDeleteDrawer';
import { EmptyStateCard } from '../components/shared/EmptyStateCard';
import { StateView } from '../components/shared/StateView';
import { useHistory } from '../hooks/useHistory';
import { formatMovementDate, getHistoryProductName } from '../lib/inventory';
import { supabase } from '../lib/supabase';

export default function HistoryScreen() {
  const { historyItems, loading, error, refetch } = useHistory();
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const filteredHistory = useMemo(() => {
    if (!search.trim()) return historyItems;
    const query = search.trim().toLowerCase();
    return historyItems.filter((item) =>
      getHistoryProductName(item).toLowerCase().includes(query)
    );
  }, [historyItems, search]);

  if (loading) {
    return (
      <AppShell title="سجل التحويلات" breadcrumb="سجل التحويلات" activeTab="history" onRefresh={onRefresh}>
        <StateView kind="loading" />
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell title="سجل التحويلات" breadcrumb="سجل التحويلات" activeTab="history" onRefresh={onRefresh}>
        <StateView kind="error" onRetry={onRefresh} />
      </AppShell>
    );
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    setSubmitting(true);
    const { error: delError } = await supabase
      .from('stock_movements')
      .delete()
      .eq('id', deleteTarget.id);
    setSubmitting(false);

    if (delError) {
      setDeleteError(delError.message);
      return;
    }

    setDeleteTarget(null);
    refetch();
  };

  const isSearching = search.trim().length > 0;

  return (
    <AppShell
      title="سجل التحويلات"
      breadcrumb="سجل التحويلات"
      activeTab="history"
      onRefresh={onRefresh}
      refreshing={refreshing}
    >
      {/* Search + Count Pill */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex-1 flex items-center bg-white h-[50px] rounded-[12px] border border-[#788992] px-4 gap-3 focus-within:border-[#0f665f] focus-within:ring-1 focus-within:ring-[#0f665f]">
          <Search size={20} className="text-[#41545f] shrink-0" />
          <input
            className="flex-1 h-full text-[16px] text-[#142c38] placeholder:text-[#788992] bg-transparent outline-none text-right"
            placeholder="ابحث باسم الدواء..."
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

        <div className="h-[50px] px-5 rounded-[12px] bg-[#e6f4f0] flex items-center justify-center text-[15px] font-semibold text-[#0f665f] shrink-0">
          {historyItems.length} تحويلات
        </div>
      </div>

      {historyItems.length > 0 && (
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-[#142c38]">
            جميع التحويلات ({filteredHistory.length})
          </h2>
        </div>
      )}

      {filteredHistory.length === 0 ? (
        isSearching ? (
          <EmptyStateCard
            icon={<SearchX size={32} />}
            title="لا توجد نتائج مطابقة"
            actionLabel="مسح البحث"
            onAction={() => setSearch('')}
          />
        ) : (
          <EmptyStateCard icon={<History size={32} />} title="لا توجد تحويلات مسجّلة" />
        )
      ) : (
        <div className="bg-white border border-[#dce5e9] rounded-[16px] divide-y divide-[#dce5e9] px-5">
          {filteredHistory.map((item) => (
            <div key={item.id} className="py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="w-[52px] h-[52px] rounded-[10px] bg-[#e6f4f0] flex flex-col items-center justify-center text-[#0f665f] shrink-0">
                  <span className="text-[18px] leading-[22px] font-bold">{item.quantity}</span>
                  <span className="text-[12px] leading-[15px]">وحدة</span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-[16.5px] font-bold text-[#142c38] truncate">
                    {getHistoryProductName(item)}
                  </div>
                  <div className="text-[14.5px] text-[#41545f] mt-0.5 truncate">
                    {item.from_warehouse?.name ?? 'N/A'} ← {item.to_warehouse?.name ?? 'N/A'} ·{' '}
                    {formatMovementDate(item.created_at)}
                  </div>
                  {item.note && (
                    <div className="text-[13.5px] text-[#41545f] mt-0.5">{item.note}</div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setDeleteTarget(item);
                }}
                aria-label="حذف السجل"
                className="w-10 h-10 rounded-[8px] bg-[#fceeef] border border-[#ce8a8f] hover:bg-[#fadadd] flex items-center justify-center text-[#9e2a2b] cursor-pointer transition-colors shrink-0"
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Delete History Confirmation */}
      <ConfirmDeleteDrawer
        open={Boolean(deleteTarget)}
        title="حذف السجل؟"
        message={
          deleteError
            ? deleteError
            : `سيُحذف سجل نقل "${getHistoryProductName(deleteTarget)}" نهائياً.`
        }
        confirmLabel="حذف السجل"
        loading={submitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
