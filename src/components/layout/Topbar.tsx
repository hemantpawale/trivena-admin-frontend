import React from 'react';
import { Database, LogOut, Search, Menu } from 'lucide-react';
import { NavigationPage } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';

interface TopbarProps {
  currentPage: NavigationPage;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  currentPage,
  collapsed,
  onToggleCollapse,
  onOpenMobile,
}) => {
  const { user, isConfigured, signOut } = useAuth();
  const { products, sellingRecords } = useData();

  const availableStock = Math.max(0, products.length - sellingRecords.length);

  return (
    <header className="app-topbar no-print h-14 bg-white border-b border-[#e5ddd1] px-3 sm:px-6 flex items-center justify-between shadow-2xs z-30 shrink-0">
      {/* Left side: Hamburger Toggle & Breadcrumb */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Mobile Hamburger Drawer Trigger */}
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-[#e5ddd1] bg-[#faf6ee] text-[#560110] hover:bg-[#ebdcc4] flex items-center justify-center transition cursor-pointer"
          aria-label="Open navigation menu drawer"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Desktop Collapse Toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex w-10 h-10 min-w-[40px] min-h-[40px] rounded-xl border border-[#e5ddd1] bg-[#faf6ee] text-[#560110] hover:bg-[#ebdcc4] items-center justify-center transition cursor-pointer"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-[#5c5246]">
          <span className="font-serif font-bold text-[#560110] tracking-wide">TRIVENA</span>
          <span className="text-[#c7bcae]">/</span>
          <span className="font-semibold text-[#8e2a3b]">{currentPage}</span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Search Input pill */}
        <div className="relative hidden md:block">
          <Search className="w-3.5 h-3.5 text-[#5c5246] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search anything...."
            className="pl-8 pr-3 py-1.5 bg-[#fcfbf9] border border-[#e5ddd1] rounded-xl text-xs text-[#2a2018] w-44 lg:w-56 focus:w-64 focus:outline-hidden focus:border-[#560110] transition-all"
            aria-label="Search records"
          />
        </div>

        {/* Live Stock Counter Pill */}
        <div className="hidden sm:flex items-center gap-2 bg-[#fcfbf9] border border-[#e5ddd1] px-3 py-1.5 rounded-full text-xs">
          <span className="w-2 h-2 rounded-full bg-[#287447] animate-pulse" />
          <span className="text-[#5c5246]">Stock:</span>
          <strong className="text-[#560110] font-bold">{availableStock} Sarees</strong>
        </div>

        {/* Database connection badge */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border ${
            isConfigured
              ? 'bg-[#eaf4ed] text-[#1e5631] border-[#c2e2cc]'
              : 'bg-[#faf4f2] text-[#8e2a3b] border-[#ebd2d7]'
          }`}
          title={
            isConfigured
              ? 'Connected to Supabase PostgreSQL'
              : 'Running in Local Storage / IndexedDB Mode'
          }
        >
          <Database className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">
            {isConfigured ? 'Supabase' : 'Local DB'}
          </span>
        </div>

        {/* User Info & Signout */}
        <div className="flex items-center gap-2 pl-2 border-l border-[#e5ddd1]">
          <div
            className="w-8 h-8 rounded-full bg-[#560110] text-[#eac775] flex items-center justify-center font-bold text-xs shadow-xs select-none"
            title={user?.email || 'Administrator'}
          >
            {user?.email?.charAt(0).toUpperCase() || 'A'}
          </div>
          <div className="hidden xl:block text-left">
            <div className="text-xs font-semibold text-[#560110] leading-tight">
              {user?.full_name || 'TRIVENA Administrator'}
            </div>
            <div className="text-[10px] text-[#5c5246]">{user?.email || 'admin@trivena.com'}</div>
          </div>
          {isConfigured && (
            <button
              onClick={signOut}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg text-[#5c5246] hover:text-[#560110] hover:bg-[#ebdcc4] flex items-center justify-center transition cursor-pointer"
              title="Sign Out"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
