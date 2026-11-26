import React from 'react';
import { Database, LogOut, Search, Menu, ChevronDown, Shield, Settings as SettingsIcon } from 'lucide-react';
import { NavigationPage } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';

interface TopbarProps {
  currentPage: NavigationPage;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
  onNavigate?: (page: NavigationPage) => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  currentPage,
  collapsed,
  onToggleCollapse,
  onOpenMobile,
  onNavigate,
}) => {
  const { user, isConfigured, signOut } = useAuth();
  const { products, sellingRecords } = useData();

  const availableStock = Math.max(0, products.length - sellingRecords.length);
  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  return (
    <header className="app-topbar no-print h-14 bg-white border-b border-[#e5ddd1] px-3 sm:px-6 flex items-center justify-between shadow-2xs z-30 shrink-0">
      {/* Left side: Hamburger Toggle & Breadcrumb */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Mobile Hamburger Drawer Trigger */}
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-[#e5ddd1] bg-[#faf6ee] text-[var(--trivena-burgundy)] hover:bg-[#ebdcc4] flex items-center justify-center transition cursor-pointer"
          aria-label="Open navigation menu drawer"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Desktop Collapse Toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex w-10 h-10 min-w-[40px] min-h-[40px] rounded-xl border border-[#e5ddd1] bg-[#faf6ee] text-[var(--trivena-burgundy)] hover:bg-[#ebdcc4] items-center justify-center transition cursor-pointer"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-[#5c5246]">
          <span className="font-serif font-bold text-[var(--trivena-burgundy)] tracking-wide">TRIVENA</span>
          <span className="text-[#c7bcae]">/</span>
          <span className="font-semibold text-[var(--trivena-rose)]">{currentPage}</span>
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
            className="pl-8 pr-3 py-1.5 bg-[#fcfbf9] border border-[#e5ddd1] rounded-xl text-xs text-[#2a2018] w-44 lg:w-56 focus:w-64 focus:outline-hidden focus:border-[var(--trivena-burgundy)] transition-all"
            aria-label="Search records"
          />
        </div>

        {/* Live Stock Counter Pill */}
        <div className="hidden sm:flex items-center gap-2 bg-[#fcfbf9] border border-[#e5ddd1] px-3 py-1.5 rounded-full text-xs">
          <span className="w-2 h-2 rounded-full bg-[#287447] animate-pulse" />
          <span className="text-[#5c5246]">Stock:</span>
          <strong className="text-[var(--trivena-burgundy)] font-bold">{availableStock} Sarees</strong>
        </div>

        {/* Database connection badge */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border ${
            isConfigured
              ? 'bg-[#eaf4ed] text-[#1e5631] border-[#c2e2cc]'
              : 'bg-[#faf4f2] text-[var(--trivena-rose)] border-[#ebd2d7]'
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

        {/* User Profile Dropdown Menu */}
        <div className="relative pl-2 border-l border-[#e5ddd1]" ref={dropdownRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsProfileOpen(!isProfileOpen);
            }}
            className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full bg-[#fbf7ef] hover:bg-white border border-[#ebdcc5] hover:border-[var(--trivena-gold)] transition shadow-2xs cursor-pointer"
            aria-expanded={isProfileOpen}
            aria-label="User account menu"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--trivena-burgundy)] to-[var(--trivena-burgundy-dark)] text-[#f7e6c4] border border-[var(--trivena-gold)] flex items-center justify-center font-bold text-[11px] shadow-xs select-none">
              TA
            </div>
            <span className="text-xs font-semibold text-[#4a2d18] hidden sm:inline">
              trivenaadmin
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-[#8c7e70] transition-transform ${isProfileOpen ? 'rotate-180 text-[var(--trivena-burgundy)]' : ''}`} />
          </button>

          {/* Floating Dropdown Card */}
          {isProfileOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-[#ebdcc5] rounded-2xl shadow-xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="p-2.5 bg-[#fbf7ef] rounded-xl mb-1 flex items-center justify-between">
                <div>
                  <strong className="block text-xs font-bold text-[var(--trivena-burgundy)] leading-tight">
                    trivenaadmin
                  </strong>
                  <span className="text-[10px] text-[#8c7e70]">System Administrator</span>
                </div>
                <span className="text-[10px] font-bold text-[#27734b] bg-[#e6f4ec] px-2 py-0.5 rounded-full">
                  Online
                </span>
              </div>

              <div className="h-px bg-[#f0e6d8] my-1" />

              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    onNavigate?.('Settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-[#4a2d18] hover:bg-[#fbf5eb] hover:text-[var(--trivena-burgundy)] rounded-lg transition text-left cursor-pointer"
                >
                  <SettingsIcon className="w-3.5 h-3.5 text-[#8c7e70]" />
                  <span>Account Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    onNavigate?.('Settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-[#4a2d18] hover:bg-[#fbf5eb] hover:text-[var(--trivena-burgundy)] rounded-lg transition text-left cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 text-[#8c7e70]" />
                  <span>Security &amp; Password</span>
                </button>
              </div>

              <div className="h-px bg-[#f0e6d8] my-1" />

              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(false);
                  signOut();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-[#b52b27] hover:bg-[#fff4f2] hover:text-[#921e1a] rounded-lg transition text-left cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-[#b52b27]" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
