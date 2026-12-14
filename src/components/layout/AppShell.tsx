import { ChevronRight, History, Home, LayoutGrid, Pill, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import logoImg from '../../assets/logo.png';
import { useWarehouseContext } from '../../context/warehouseContext';
import DropdownComponent from '../shared/DropdownComponent';

export type NavTabKey = 'home' | 'meds' | 'sections' | 'history';

const NAV_ITEMS: {
  key: NavTabKey;
  label: string;
  mobileLabel: string;
  to: string;
  Icon: typeof Home;
}[] = [
  { key: 'home', label: 'الرئيسية', mobileLabel: 'الرئيسية', to: '/', Icon: Home },
  { key: 'meds', label: 'قائمة الأدوية', mobileLabel: 'الأدوية', to: '/meds', Icon: Pill },
  { key: 'sections', label: 'الأقسام', mobileLabel: 'الأقسام', to: '/sections', Icon: LayoutGrid },
  { key: 'history', label: 'سجل التحويلات', mobileLabel: 'السجل', to: '/sections/history', Icon: History },
];

export function resolveActiveNav(pathname: string): NavTabKey {
  if (pathname === '/' || pathname === '') return 'home';
  if (pathname.startsWith('/meds')) return 'meds';
  if (pathname === '/sections/history') return 'history';
  const segments = pathname.split('/').filter(Boolean);
  if (segments[0] === 'sections' && segments.length >= 4) return 'meds';
  if (pathname.startsWith('/sections')) return 'sections';
  return 'home';
}

type AppShellProps = {
  title: string;
  breadcrumb?: string;
  activeTab?: NavTabKey;
  onRefresh?: () => void;
  refreshing?: boolean;
  children: ReactNode;
};

export function AppShell({
  title,
  activeTab,
  onRefresh,
  refreshing = false,
  children,
}: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const currentTab = activeTab ?? resolveActiveNav(location.pathname);
  const showBackButton = location.pathname !== '/';

  const {
    warehouses,
    selectedWarehouse,
    setSelectedWarehouseId,
    refresh,
  } = useWarehouseContext();

  const dropdownOptions = warehouses.map((w) => ({ label: w.name, value: w.id }));
  const handleRefresh = onRefresh ?? refresh;

  return (
    <div className="h-screen w-full flex flex-col lg:flex-row bg-[#f4f7f8] overflow-hidden" dir="rtl">
      {/* Desktop RTL Sidebar (>= 1024px) */}
      <aside className="hidden lg:flex flex-col w-[240px] shrink-0 bg-[#122f3b] p-6 gap-4 overflow-y-auto">
        <div className="flex items-center gap-3 h-[64px] shrink-0">
          <img
            src={logoImg}
            alt="مدير المخزون"
            className="w-9 h-9 rounded-[9px] object-contain shrink-0"
          />
          <span className="text-[22px] font-bold text-white whitespace-nowrap">
            مدير المخزون
          </span>
        </div>

        <nav className="flex flex-col gap-2">
          {NAV_ITEMS.map(({ key, label, to, Icon }) => {
            const isActive = currentTab === key;
            return (
              <Link
                key={key}
                to={to}
                className={`h-[50px] px-3.5 rounded-[10px] flex items-center gap-3 transition-all duration-150 ${
                  isActive
                    ? 'bg-[#234c57] border border-[#6e9caa] font-semibold text-white'
                    : 'text-white/90 hover:bg-[#1a3d4b] font-normal'
                }`}
              >
                <Icon size={20} className="shrink-0" />
                <span className="text-[16.5px] whitespace-nowrap">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto bg-[#1d404d] rounded-[12px] p-4 flex flex-col gap-1">
          <span className="text-[12.5px] text-[#a7c8d3]">المستودع النشط</span>
          <span className="text-[16px] font-semibold text-white truncate">
            {selectedWarehouse?.name ?? 'المستودع الرئيسي'}
          </span>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#f4f7f8]">
        {/* Top Page Header */}
        <header className="bg-white border-b border-[#dce5e9] px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="min-w-0">
              <h1 className="text-[24px] lg:text-[30px] leading-[36px] font-bold text-[#142c38] truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="w-[200px] sm:w-[230px]">
              <DropdownComponent
                options={dropdownOptions}
                value={selectedWarehouse?.id}
                onChange={(val) => setSelectedWarehouseId(val)}
              />
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              title="تحديث البيانات"
              className="h-[48px] px-3.5 lg:w-[48px] lg:px-0 bg-white border border-[#788992] hover:border-[#0f665f] hover:bg-[#f4f7f8] rounded-[10px] flex items-center justify-center gap-2 text-[#142c38] cursor-pointer transition-all duration-150 shrink-0"
            >
              <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
              <span className="lg:hidden text-[15px] font-medium">تحديث</span>
            </button>

            {showBackButton && (
              <button
                type="button"
                onClick={() => navigate(-1)}
                title="رجوع"
                aria-label="رجوع"
                className="h-[48px] w-[48px] rounded-[10px] bg-[#f1f5f6] border border-[#dce5e9] hover:border-[#0f665f] hover:bg-[#e6f4f0] flex items-center justify-center text-[#142c38] hover:text-[#0f665f] cursor-pointer transition-all duration-150 shrink-0"
              >
                <ChevronRight size={20} />
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto custom-scroll p-6 lg:p-8">
          <div className="max-w-[1120px] mx-auto w-full flex flex-col gap-5 animate-fade-in">
            {children}
          </div>
        </main>

        {/* Tablet / Narrow Bottom Navigation (< 1024px) */}
        <nav className="lg:hidden bg-white border-t border-[#dce5e9] px-4 py-2.5 flex items-center gap-2 shrink-0">
          {NAV_ITEMS.map(({ key, mobileLabel, to, Icon }) => {
            const isActive = currentTab === key;
            return (
              <Link
                key={key}
                to={to}
                className={`flex-1 h-[56px] rounded-[12px] flex flex-col items-center justify-center gap-1 transition-all duration-150 ${
                  isActive
                    ? 'bg-[#0f665f] text-white font-bold'
                    : 'text-[#142c38] hover:bg-[#f4f7f8] font-normal'
                }`}
              >
                <Icon size={20} />
                <span className="text-[14px] leading-[20px]">{mobileLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
