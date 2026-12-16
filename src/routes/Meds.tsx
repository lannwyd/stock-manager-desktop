import { ArrowUpDown, Building2, Pill, Search, SearchX, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { BatchesTable } from '../components/shared/BatchesTable';
import { EmptyStateCard } from '../components/shared/EmptyStateCard';
import { StateView } from '../components/shared/StateView';
import { useWarehouseContext } from '../context/warehouseContext';
import { getAllWarehousesBatches } from '../lib/inventory';

type SortMode = 'name' | 'expiry_asc' | 'expiry_desc';

const SORT_LABELS: Record<SortMode, string> = {
  name: 'الاسم',
  expiry_asc: 'الأقرب انتهاءً',
  expiry_desc: 'الأبعد انتهاءً',
};

export default function Meds() {
  const { warehouses, loading, error, refresh } = useWarehouseContext();
  const [search, setSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('name');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const allBatches = useMemo(() => getAllWarehousesBatches(warehouses), [warehouses]);

  const filteredBatches = useMemo(() => {
    let list = allBatches;
    if (warehouseFilter !== 'all') {
      list = list.filter((b) => b.warehouseId === warehouseFilter);
    }
    if (search.trim()) {
      const query = search.trim().toLowerCase();
      list = list.filter(
        (b) =>
          b.products?.name?.toLowerCase().includes(query) ||
          b.products?.dci?.toLowerCase().includes(query) ||
          b.lot?.toLowerCase().includes(query)
      );
    }

    const sorted = [...list];
    if (sortMode === 'name') {
      sorted.sort((a, b) => (a.products?.name ?? '').localeCompare(b.products?.name ?? '', 'ar'));
    } else if (sortMode === 'expiry_asc') {
      sorted.sort((a, b) => (a.expiry_date ?? '').localeCompare(b.expiry_date ?? ''));
    } else {
      sorted.sort((a, b) => (b.expiry_date ?? '').localeCompare(a.expiry_date ?? ''));
    }
    return sorted;
  }, [allBatches, warehouseFilter, search, sortMode]);

  if (loading) {
    return (
      <AppShell title="قائمة الأدوية" breadcrumb="قائمة الأدوية" activeTab="meds" onRefresh={onRefresh}>
        <StateView kind="loading" />
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell title="قائمة الأدوية" breadcrumb="قائمة الأدوية" activeTab="meds" onRefresh={onRefresh}>
        <StateView kind="error" onRetry={onRefresh} />
      </AppShell>
    );
  }

  const isSearching = search.trim().length > 0;
  const hasActiveFilter = isSearching || warehouseFilter !== 'all';

  return (
    <AppShell
      title="قائمة الأدوية"
      breadcrumb="قائمة الأدوية"
      activeTab="meds"
      onRefresh={onRefresh}
      refreshing={refreshing}
    >
      {/* Search + Warehouse Filter + Sort Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="flex-1 flex items-center bg-white h-[50px] rounded-[12px] border border-[#788992] px-4 gap-3 focus-within:border-[#0f665f] focus-within:ring-1 focus-within:ring-[#0f665f]">
          <Search size={20} className="text-[#41545f] shrink-0" />
          <input
            className="flex-1 h-full text-[16px] text-[#142c38] placeholder:text-[#788992] bg-transparent outline-none text-right"
            value={search}
            placeholder="ابحث باسم الدواء أو DCI أو LOT..."
            onChange={(e) => setSearch(e.target.value)}
            autoCorrect="off"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="p-1 rounded-full hover:bg-[#f1f5f6] text-[#41545f] cursor-pointer"
              aria-label="مسح البحث"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative sm:w-[200px]">
            <Building2
              size={16}
              className="text-[#41545f] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              aria-label="المستودع"
              className="w-full h-[50px] bg-white border border-[#788992] rounded-[12px] pr-10 pl-4 text-[15px] font-medium text-[#142c38] focus:border-[#0f665f] focus:outline-none cursor-pointer"
            >
              <option value="all">المستودع: الكل</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative sm:w-[210px]">
            <ArrowUpDown
              size={16}
              className="text-[#41545f] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="الترتيب"
              className="w-full h-[50px] bg-white border border-[#788992] rounded-[12px] pr-10 pl-4 text-[15px] font-medium text-[#142c38] focus:border-[#0f665f] focus:outline-none cursor-pointer"
            >
              {(Object.keys(SORT_LABELS) as SortMode[]).map((mode) => (
                <option key={mode} value={mode}>
                  الترتيب: {SORT_LABELS[mode]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Count Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-[18px] font-bold text-[#142c38]">
          الأدوية المتوفرة ({filteredBatches.length})
        </h2>
      </div>

      {filteredBatches.length === 0 ? (
        hasActiveFilter ? (
          <EmptyStateCard
            icon={<SearchX size={32} />}
            title="لا توجد نتائج مطابقة"
            actionLabel="إعادة تعيين البحث"
            onAction={() => {
              setSearch('');
              setWarehouseFilter('all');
            }}
          />
        ) : (
          <EmptyStateCard icon={<Pill size={32} />} title="لا توجد أدوية بعد" />
        )
      ) : (
        <BatchesTable batches={filteredBatches} />
      )}
    </AppShell>
  );
}
