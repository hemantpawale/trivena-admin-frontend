import React, { useEffect } from 'react';
import {
  LayoutDashboard,
  PackagePlus,
  Receipt,
  ShoppingBag,
  FileSpreadsheet,
  SlidersHorizontal,
  Tag,
  BookOpen,
  Boxes,
  Store,
  Settings as SettingsIcon,
  LogOut,
  X,
} from 'lucide-react';
import { NavigationPage } from '../../types';
import { useAuth } from '../../contexts/AuthContext';

export type { NavigationPage };

export interface SidebarProps {
  currentPage: NavigationPage;
  onNavigate: (page: NavigationPage) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  isTabletExpanded: boolean;
  onTabletHoverChange: (hovered: boolean) => void;
}

interface NavItem {
  page: NavigationPage;
  label: string;
  icon: React.ReactNode;
  section: 'Overview' | 'Inventory' | 'Sales and finance' | 'System';
}

const NAV_ITEMS: NavItem[] = [
  {
    page: 'Dashboard',
    label: 'Dashboard',
    icon: <LayoutDashboard className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'Overview',
  },
  {
    page: 'Purchase Details',
    label: 'Purchase details',
    icon: <PackagePlus className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'Inventory',
  },
  {
    page: 'Expenses',
    label: 'Expenses',
    icon: <Receipt className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'Inventory',
  },
  {
    page: 'Selling Details',
    label: 'Selling details',
    icon: <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'Inventory',
  },
  {
    page: 'Invoice',
    label: 'Invoice',
    icon: <FileSpreadsheet className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'Sales and finance',
  },
  {
    page: 'Master',
    label: 'Master',
    icon: <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'Sales and finance',
  },
  {
    page: 'Price Tag',
    label: 'Price tag',
    icon: <Tag className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'Sales and finance',
  },
  {
    page: 'Price Catalog',
    label: 'Price catalog',
    icon: <BookOpen className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'Sales and finance',
  },
  {
    page: 'Inventory',
    label: 'Inventory',
    icon: <Boxes className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'Sales and finance',
  },
  {
    page: 'Exhibition',
    label: 'Exhibition',
    icon: <Store className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'Sales and finance',
  },
  {
    page: 'Settings',
    label: 'Settings',
    icon: <SettingsIcon className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />,
    section: 'System',
  },
];

export const PAGE_DISPLAY_LABELS: Record<NavigationPage, string> = {
  Dashboard: 'Dashboard',
  'Purchase Details': 'Purchase details',
  Expenses: 'Expenses',
  'Selling Details': 'Selling details',
  Invoice: 'Invoice',
  Master: 'Master',
  'Price Tag': 'Price tag',
  'Price Catalog': 'Price catalog',
  Inventory: 'Inventory',
  Exhibition: 'Exhibition',
  Settings: 'Settings',
};

function getInitials(name?: string | null): string {
  if (!name) return 'TA';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  isMobileOpen,
  onCloseMobile,
  isTabletExpanded,
  onTabletHoverChange,
}) => {
  const { user, signOut } = useAuth();
  const displayName = user?.full_name || 'Trivena Admin';
  const initials = getInitials(displayName);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!isMobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const showLabelsOnTablet = isTabletExpanded;

  return (
    <aside
      onMouseEnter={() => onTabletHoverChange(true)}
      onMouseLeave={() => onTabletHoverChange(false)}
      className={`no-print bg-[var(--trivena-maroon)] text-[var(--trivena-gold-light)] flex flex-col justify-between shrink-0 select-none z-50 transition-all duration-200 ease-out
        fixed inset-y-0 left-0 lg:static
        ${isMobileOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full sm:translate-x-0'}
        ${showLabelsOnTablet ? 'sm:w-[240px] sm:shadow-[4px_0_20px_rgba(43,26,18,0.18)]' : 'sm:w-[72px]'}
        lg:w-[240px] lg:shadow-none
      `}
      aria-label="Primary navigation"
    >
      {/* Top Logo & Nav */}
      <div className="flex flex-col min-h-0 flex-1">
        {/* Brand Header */}
        <div className="relative px-3.5 py-4 border-b border-[#e9c98a]/15 flex items-center justify-center min-h-[76px]">
          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation drawer"
            className="sm:hidden absolute right-2 top-2 w-11 h-11 min-w-[44px] min-h-[44px] rounded-[8px] text-[#e9c98a]/80 hover:text-[#e9c98a] hover:bg-[var(--trivena-maroon-hover)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Full logo on mobile drawer, expanded tablet, and desktop */}
          <div
            className={`${
              showLabelsOnTablet ? 'block' : 'block sm:hidden lg:block'
            } px-2 py-1`}
          >
            <img
              src="/trivena-menu-logo.png"
              alt="Trivena — Timeless. Elegant. Yours."
              className="h-12 w-auto max-w-[176px] object-contain mx-auto"
            />
          </div>

          {/* Compact icon on collapsed tablet rail */}
          <div
            className={`${
              showLabelsOnTablet ? 'hidden' : 'hidden sm:flex lg:hidden'
            } w-10 h-10 rounded-full border border-[var(--trivena-gold)]/70 bg-[#2b1a12] overflow-hidden items-center justify-center p-0.5`}
          >
            <img
              src="/trivena-logo.png"
              alt="Trivena"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
        </div>

        {/* Navigation Links */}
        <nav
          className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5"
          aria-label="Sidebar sections"
        >
          {NAV_ITEMS.map((item, idx) => {
            const isActive = currentPage === item.page;
            const isFirstInSection =
              idx === 0 || NAV_ITEMS[idx - 1].section !== item.section;

            return (
              <React.Fragment key={item.page}>
                {isFirstInSection && (
                  <div
                    className={`px-3 pt-3.5 pb-1.5 text-[11px] font-medium text-[#e9c98a]/65 tracking-normal ${
                      showLabelsOnTablet ? 'block' : 'block sm:hidden lg:block'
                    } ${idx === 0 ? 'pt-1' : ''}`}
                  >
                    {item.section}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onNavigate(item.page)}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center min-h-[44px] sm:min-h-[40px] rounded-[8px] text-[13px] font-medium transition-colors duration-150 ease-out cursor-pointer border-l-[3px] ${
                    showLabelsOnTablet
                      ? 'px-3 gap-3 justify-start'
                      : 'px-3 gap-3 justify-start sm:px-0 sm:justify-center lg:px-3 lg:justify-start'
                  } ${
                    isActive
                      ? 'bg-[var(--trivena-maroon-hover)] text-[#e9c98a] border-l-[var(--trivena-gold)]'
                      : 'border-l-transparent text-[#e9c98a]/85 hover:bg-[var(--trivena-maroon-hover)]/70 hover:text-[#e9c98a]'
                  }`}
                >
                  <span
                    className={`shrink-0 ${
                      isActive ? 'text-[#e9c98a]' : 'text-[#e9c98a]/80'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span
                    className={`truncate ${
                      showLabelsOnTablet ? 'inline' : 'inline sm:hidden lg:inline'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Block */}
      <div className="border-t border-[#e9c98a]/15 p-3 bg-[#420913]/50">
        <div
          className={`flex items-center gap-2.5 ${
            showLabelsOnTablet
              ? 'justify-between'
              : 'justify-between sm:justify-center lg:justify-between'
          }`}
        >
          <div
            className={`flex items-center gap-2.5 min-w-0 ${
              showLabelsOnTablet ? 'flex' : 'flex sm:hidden lg:flex'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-[#2b1a12] border border-[var(--trivena-gold)] text-[#e9c98a] flex items-center justify-center text-xs font-medium shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-[#e9c98a] truncate">
                {displayName}
              </div>
              <div className="text-[11px] font-normal text-[#e9c98a]/65 truncate">
                {user?.role === 'staff' ? 'Staff' : 'Admin'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOut()}
            title="Log out"
            aria-label="Log out"
            className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-[8px] flex items-center justify-center text-[#e9c98a]/80 hover:text-[#e9c98a] hover:bg-[var(--trivena-maroon-hover)] transition-colors duration-150 cursor-pointer shrink-0"
          >
            <LogOut className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
};
