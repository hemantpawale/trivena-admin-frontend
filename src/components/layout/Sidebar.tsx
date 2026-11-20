import React from 'react';
import {
  LayoutDashboard,
  PackagePlus,
  Receipt,
  ShoppingBag,
  SlidersHorizontal,
  Tag,
  BookOpen,
  FileSpreadsheet,
  Settings as SettingsIcon,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { NavigationPage } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
export type { NavigationPage };

interface SidebarProps {
  currentPage: NavigationPage;
  onNavigate: (page: NavigationPage) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  page: NavigationPage;
  label: string;
  icon: React.ReactNode;
  category: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    page: 'Dashboard',
    label: 'Dashboard',
    icon: <LayoutDashboard className="w-4 h-4 stroke-[2]" />,
    category: 'OVERVIEW',
  },
  {
    page: 'Purchase Details',
    label: 'Purchase Details',
    icon: <PackagePlus className="w-4 h-4 stroke-[2]" />,
    category: 'INVENTORY',
  },
  {
    page: 'Expenses',
    label: 'Expenses',
    icon: <Receipt className="w-4 h-4 stroke-[2]" />,
    category: 'INVENTORY',
  },
  {
    page: 'Selling Details',
    label: 'Selling Details',
    icon: <ShoppingBag className="w-4 h-4 stroke-[2]" />,
    category: 'INVENTORY',
  },
  {
    page: 'Invoice',
    label: 'Invoice',
    icon: <FileSpreadsheet className="w-4 h-4 stroke-[2]" />,
    category: 'SALES & FINANCE',
  },
  {
    page: 'Master',
    label: 'Master',
    icon: <SlidersHorizontal className="w-4 h-4 stroke-[2]" />,
    category: 'SALES & FINANCE',
  },
  {
    page: 'Price Tag',
    label: 'Price Tag',
    icon: <Tag className="w-4 h-4 stroke-[2]" />,
    category: 'SALES & FINANCE',
  },
  {
    page: 'Price Catalog',
    label: 'Price Catalog',
    icon: <BookOpen className="w-4 h-4 stroke-[2]" />,
    category: 'SALES & FINANCE',
  },
  {
    page: 'Settings',
    label: 'Settings',
    icon: <SettingsIcon className="w-4 h-4 stroke-[2]" />,
    category: 'SYSTEM',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) => {
  const { signOut } = useAuth();
  return (
    <aside
      className={`app-sidebar no-print bg-gradient-to-b from-[#560110] to-[#3f000c] text-[#fbecee] transition-all duration-300 flex flex-col justify-between shrink-0 border-r border-[#3d000b] select-none z-50
        fixed inset-y-0 left-0 lg:static
        ${isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'}
        ${collapsed ? 'lg:w-20' : 'lg:w-64'}
        w-64
      `}
      aria-label="Main Navigation"
    >
      {/* Brand Header */}
      <div className="flex flex-col">
        <div className="pt-4 pb-3 px-3 border-b border-[#700215] flex flex-col items-center text-center relative">
          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden absolute right-2 top-2 w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg text-[#e0b0b6] hover:text-white hover:bg-[#6e0316] flex items-center justify-center transition cursor-pointer"
            aria-label="Close menu drawer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex absolute right-2 top-2 p-1.5 rounded text-[#e0b0b6] hover:text-white hover:bg-[#6e0316] transition cursor-pointer"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          {/* Authentic Circular Medallion Logo */}
          <div className="flex flex-col items-center">
            <div
              className={`rounded-full overflow-hidden border-2 border-[#c99b45] shadow-lg bg-[#000] p-0.5 transition duration-300 ${
                collapsed ? 'w-10 h-10 mb-1' : 'w-20 h-20 mb-2 hover:scale-105'
              }`}
            >
              <img
                src="/trivena-logo.jpg"
                alt="TRIVENA Logo"
                className="w-full h-full object-cover rounded-full"
              />
            </div>

            {!collapsed && (
              <div className="flex flex-col items-center animate-fade-in">
                <span className="font-serif font-black text-lg tracking-widest text-[#f5d082] leading-none">
                  TRIVENA
                </span>
                <span className="text-[10px] text-[#e0b0b6] font-serif italic mt-0.5">
                  Timeless. Elegant. Yours.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <nav
          className="p-2 space-y-1 overflow-y-auto max-h-[calc(100vh-175px)]"
          aria-label="Sidebar Sections"
        >
          {NAV_ITEMS.map((item, idx) => {
            const isActive = currentPage === item.page;
            const showCategory =
              !collapsed && (idx === 0 || NAV_ITEMS[idx - 1].category !== item.category);

            return (
              <React.Fragment key={item.page}>
                {showCategory && (
                  <div className="text-[9px] font-bold tracking-[0.2em] text-[#e8b5bc] uppercase px-3 pt-3 pb-1 select-none">
                    {item.category}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate(item.page)}
                  className={`w-full flex items-center min-h-[44px] px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    collapsed ? 'justify-center' : 'gap-3'
                  } ${
                    isActive
                      ? 'bg-[#35000a] text-white font-bold border border-[#c99b45] shadow-xs ring-1 ring-[#c99b45]/30'
                      : 'text-[#fbecee] hover:bg-[#6e0316] hover:text-white'
                  }`}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span
                    className={`shrink-0 ${
                      isActive ? 'text-[#eac775]' : 'text-[#eac775]/90'
                    }`}
                  >
                    {item.icon}
                  </span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Logout Button */}
      <div className="px-3 pt-2 pb-1 border-t border-[#700215]/80">
        <button
          type="button"
          onClick={signOut}
          className={`w-full flex items-center min-h-[44px] px-3 py-2.5 rounded-xl text-xs font-semibold text-[#ffc4cc] hover:bg-[#7a0319] hover:text-white transition cursor-pointer ${
            collapsed ? 'justify-center' : 'gap-3'
          }`}
          title="Log out of TRIVENA"
          aria-label="Log out"
        >
          <LogOut className="w-4 h-4 text-[#ffb4a2] shrink-0" />
          {!collapsed && <span>Log out</span>}
        </button>
      </div>

      {/* Brand Footer */}
      {!collapsed ? (
        <div className="p-3 border-t border-[#700215] bg-[#3d000b]/50">
          <div className="text-[10px] text-[#e0b0b6] flex items-center justify-between">
            <span className="font-serif italic">Saree Retail OS</span>
            <span className="font-mono text-[#eac775] font-bold">v11.0</span>
          </div>
        </div>
      ) : (
        <div className="p-2 border-t border-[#700215] text-center">
          <span className="font-mono text-[9px] text-[#eac775] font-bold">v11</span>
        </div>
      )}
    </aside>
  );
};
