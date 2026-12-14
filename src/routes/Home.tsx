import { ChevronLeft, LayoutGrid, Pill } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { StatCard } from '../components/shared/StatCard';
import { StateView } from '../components/shared/StateView';
import { useWarehouseContext } from '../context/warehouseContext';
import { useHistory } from '../hooks/useHistory';
import {
  countDistinctProductsInSection,
  countDistinctProductsInSections,
  formatMedicineCount,
  formatMovementDate,
  getHistoryProductName,
} from '../lib/inventory';
import { resolveSectionColor } from '../lib/sectionColors';

export default function Home() {
  const {
    loading: warehousesLoading,
    error: warehousesError,
    selectedWarehouse,
    refresh,
  } = useWarehouseContext();
  const {
    historyItems,
    loading: historyLoading,
    error: historyError,
    refetch: refetchHistory,
  } = useHistory();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refresh(), refetchHistory()]);
    setRefreshing(false);
  }, [refresh, refetchHistory]);

  if (warehousesLoading || historyLoading) {
    return (
      <AppShell title="الرئيسية" breadcrumb="نظرة عامة" activeTab="home" onRefresh={onRefresh}>
        <StateView kind="loading" />
      </AppShell>
    );
  }

  if (warehousesError || historyError) {
    return (
      <AppShell title="الرئيسية" breadcrumb="نظرة عامة" activeTab="home" onRefresh={onRefresh}>
        <StateView kind="error" onRetry={onRefresh} />
      </AppShell>
    );
  }

  const sections = selectedWarehouse?.sections ?? [];
  const totalProducts = countDistinctProductsInSections(sections);
  const recentTransfers = historyItems.slice(0, 3);

  return (
    <AppShell
      title="الرئيسية"
      breadcrumb="نظرة عامة"
      activeTab="home"
      onRefresh={onRefresh}
      refreshing={refreshing}
    >
      {/* KPI Row + Quick Action */}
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

      <Link
        to="/meds"
        className="h-[52px] px-6 rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] text-white font-semibold text-[16px] flex items-center justify-center gap-2 transition-all duration-150"
      >
        <Pill size={18} />
        <span>قائمة الأدوية</span>
      </Link>

      {/* Dashboard Preview Panels */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        {/* Sections Panel */}
        <section className="md:col-span-5 bg-white border border-[#dce5e9] rounded-[16px] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[20px] font-bold text-[#142c38]">الأقسام</h3>
            </div>

            {sections.length === 0 ? (
              <div className="py-10 text-center text-[#41545f] text-[15px]">
                لا توجد أقسام بعد
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {sections.slice(0, 2).map((item) => {
                  const distinctCount = countDistinctProductsInSection(item);
                  return (
                    <Link
                      key={item.id}
                      to={`/sections/${item.id}`}
                      style={{ backgroundColor: resolveSectionColor(item.color) }}
                      className="rounded-[12px] p-4 min-h-[88px] flex items-center justify-between gap-3 border border-[#dce5e9]/60 hover:opacity-90 transition-all duration-150"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <LayoutGrid size={22} className="text-[#0f665f] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[17px] font-semibold text-[#142c38] truncate">
                            {item.name}
                          </div>
                          <div className="text-[14.5px] text-[#41545f]">
                            {formatMedicineCount(distinctCount)}
                          </div>
                        </div>
                      </div>
                      <ChevronLeft size={18} className="text-[#41545f] shrink-0" />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            to="/sections"
            className="h-[48px] rounded-[10px] bg-white border border-[#788992] hover:border-[#0f665f] hover:bg-[#f4f7f8] text-[#0f665f] font-semibold text-[15.5px] flex items-center justify-center gap-2 transition-colors"
          >
            <LayoutGrid size={18} />
            <span>إدارة الأقسام</span>
          </Link>
        </section>

        {/* Recent Transfers Panel */}
        <section className="md:col-span-7 bg-white border border-[#dce5e9] rounded-[16px] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-[20px] font-bold text-[#142c38]">آخر التحويلات</h3>
            <Link
              to="/sections/history"
              className="text-[15px] font-semibold text-[#0f665f] hover:underline"
            >
              عرض الكل
            </Link>
          </div>

          {recentTransfers.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-[#41545f] text-[15px]">
              لا توجد تحويلات بعد
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-[#dce5e9]">
              {recentTransfers.map((item) => (
                <div
                  key={item.id}
                  className="py-3 first:pt-1 last:pb-1 flex items-center gap-4"
                >
                  <div className="w-[56px] h-[56px] rounded-[10px] bg-[#e6f4f0] flex flex-col items-center justify-center text-[#0f665f] shrink-0">
                    <span className="text-[22px] leading-[26px] font-bold">{item.quantity}</span>
                    <span className="text-[12px] leading-[16px]">وحدة</span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-[16.5px] font-semibold text-[#142c38] truncate">
                      {getHistoryProductName(item)}
                    </div>
                    <div className="text-[14.5px] text-[#41545f] truncate mt-0.5">
                      {item.from_warehouse?.name ?? 'N/A'} ← {item.to_warehouse?.name ?? 'N/A'} ·{' '}
                      {formatMovementDate(item.created_at)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
