import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Menu,
  Bell,
  ChevronDown,
  LogOut,
  Settings as SettingsIcon,
  Shield,
  Package,
} from 'lucide-react';
import { NavigationPage } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { PAGE_DISPLAY_LABELS } from './Sidebar';

export interface TopbarProps {
  currentPage: NavigationPage;
  onOpenMobile: () => void;
  onToggleTabletSidebar: () => void;
  isTabletExpanded: boolean;
  onNavigate?: (page: NavigationPage) => void;
}

function getInitials(name?: string | null): string {
  if (!name) return 'TA';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export const Topbar: React.FC<TopbarProps> = ({
  currentPage,
  onOpenMobile,
  onToggleTabletSidebar,
  isTabletExpanded,
  onNavigate,
}) => {
  const { user, signOut } = useAuth();
  const { products, sellingRecords } = useData();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>([]);

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const pageTitle = PAGE_DISPLAY_LABELS[currentPage] || currentPage;
  const displayName = user?.full_name || 'Trivena Admin';
  const initials = getInitials(displayName);

  // Derive live notifications from inventory state
  const notifications = useMemo(() => {
    const soldSet = new Set(sellingRecords.map((s) => s.code.toUpperCase()));
    const typeCounts = new Map<string, { total: number; available: number }>();

    products.forEach((p) => {
      const t = p.product_type || 'Saree';
      const entry = typeCounts.get(t) || { total: 0, available: 0 };
      entry.total += 1;
      if (!soldSet.has(p.code.toUpperCase())) entry.available += 1;
      typeCounts.set(t, entry);
    });

    const items: { id: string; title: string; detail: string; page: NavigationPage }[] = [];

    typeCounts.forEach((counts, typeName) => {
      if (counts.available === 0 && counts.total > 0) {
        items.push({
          id: `oos-${typeName}`,
          title: `${typeName} is out of stock`,
          detail: `All ${counts.total} units sold. Consider reordering.`,
          page: 'Purchase Details',
        });
      } else if (counts.available > 0 && counts.available <= 2) {
        items.push({
          id: `low-${typeName}`,
          title: `Low stock on ${typeName}`,
          detail: `Only ${counts.available} piece${counts.available === 1 ? '' : 's'} remaining.`,
          page: 'Inventory',
        });
      }
    });

    if (items.length === 0 && products.length === 0) {
      items.push({
        id: 'welcome-empty',
        title: 'Store console ready',
        detail: 'Register sarees in Purchase details to track stock alerts.',
        page: 'Purchase Details',
      });
    }

    return items.filter((i) => !dismissedNotifIds.includes(i.id));
  }, [products, sellingRecords, dismissedNotifIds]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsProfileOpen(false);
        setIsNotifOpen(false);
      }
    };
    window.addEventListener('click', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('click', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  return (
    <header className="no-print sticky top-0 z-30 h-16 bg-[#f7f1e8]/95 backdrop-blur-xs border-b border-[var(--trivena-border)] px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
      {/* Left: Mobile / Tablet Sidebar Toggles + Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        {/* Mobile Drawer Trigger (< 640px) */}
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="sm:hidden w-11 h-11 min-w-[44px] min-h-[44px] -ml-1 rounded-[8px] border border-[var(--trivena-border)] bg-white text-[var(--trivena-text-primary)] hover:bg-[#faf6ee] flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" strokeWidth={1.75} />
        </button>

        {/* Tablet Rail Expand Trigger (640px - 1023px) */}
        <button
          type="button"
          onClick={onToggleTabletSidebar}
          aria-label={isTabletExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-expanded={isTabletExpanded}
          className="hidden sm:flex lg:hidden w-10 h-10 min-w-[40px] min-h-[40px] rounded-[8px] border border-[var(--trivena-border)] bg-white text-[var(--trivena-text-primary)] hover:bg-[#faf6ee] items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
        >
          <Menu className="w-[18px] h-[18px]" strokeWidth={1.75} />
        </button>

        {/* Mobile compact page title */}
        <span className="sm:hidden font-serif text-[17px] font-medium text-[var(--trivena-text-primary)] truncate">
          {pageTitle}
        </span>

        {/* Tablet & Desktop breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="hidden sm:flex items-center gap-2 text-[13px] text-[var(--trivena-text-muted-aa)] min-w-0"
        >
          <span className="font-serif text-[15px] font-medium text-[var(--trivena-maroon)]">
            Trivena
          </span>
          <span aria-hidden="true" className="text-[var(--trivena-border)]">
            /
          </span>
          <span className="font-medium text-[var(--trivena-text-primary)] truncate">
            {pageTitle}
          </span>
        </nav>
      </div>

      {/* Right: Notification Bell & User Menu */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Notification Bell (hidden on compact mobile topbar per spec, shown sm+) */}
        <div className="relative hidden sm:block" ref={notifRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsProfileOpen(false);
              setIsNotifOpen((prev) => !prev);
            }}
            aria-label={`Notifications (${notifications.length} unread)`}
            aria-expanded={isNotifOpen}
            className="relative w-10 h-10 min-w-[40px] min-h-[40px] rounded-[8px] border border-[var(--trivena-border)] bg-white hover:border-[var(--trivena-gold)] text-[var(--trivena-text-primary)] flex items-center justify-center transition-colors duration-150 cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--trivena-maroon)] text-[#e9c98a] text-[10px] font-medium flex items-center justify-center border border-[#f7f1e8]">
                {notifications.length > 9 ? '9+' : notifications.length}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-[var(--trivena-border)] rounded-[12px] shadow-[0_6px_20px_rgba(43,26,18,0.12)] z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--trivena-border)] bg-[var(--trivena-cream)]/60 flex items-center justify-between">
                <span className="text-[13px] font-medium text-[var(--trivena-text-primary)]">
                  Notifications
                </span>
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDismissedNotifIds(notifications.map((n) => n.id))
                    }
                    className="text-[12px] font-medium text-[var(--trivena-maroon)] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-[#f0e7da]">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-[13px] text-[var(--trivena-text-muted-aa)]">
                    All caught up — no active stock alerts.
                  </div>
                ) : (
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setIsNotifOpen(false);
                        onNavigate?.(item.page);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-[#faf6ee] transition-colors flex items-start gap-3 cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-[8px] bg-[#fbf3e4] text-[#854f0b] flex items-center justify-center shrink-0 mt-0.5">
                        <Package className="w-4 h-4" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[var(--trivena-text-primary)]">
                          {item.title}
                        </div>
                        <div className="text-[12px] text-[var(--trivena-text-muted-aa)] mt-0.5">
                          {item.detail}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsNotifOpen(false);
              setIsProfileOpen((prev) => !prev);
            }}
            aria-label="User account menu"
            aria-expanded={isProfileOpen}
            className="flex items-center gap-2 min-h-[44px] sm:min-h-[40px] p-1 sm:pl-1.5 sm:pr-3 rounded-full bg-white border border-[var(--trivena-border)] hover:border-[var(--trivena-gold)] transition-colors duration-150 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-[var(--trivena-maroon)] text-[#e9c98a] flex items-center justify-center text-xs font-medium shrink-0">
              {initials}
            </div>
            <span className="hidden sm:inline text-[13px] font-medium text-[var(--trivena-text-primary)]">
              {displayName}
            </span>
            <ChevronDown
              className={`hidden sm:block w-3.5 h-3.5 text-[var(--trivena-text-muted-aa)] transition-transform duration-150 ${
                isProfileOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-[var(--trivena-border)] rounded-[12px] shadow-[0_6px_20px_rgba(43,26,18,0.12)] p-1.5 z-50">
              <div className="px-3 py-2.5 bg-[var(--trivena-cream)]/70 rounded-[8px] mb-1">
                <div className="text-[13px] font-medium text-[var(--trivena-text-primary)] truncate">
                  {displayName}
                </div>
                <div className="text-[11px] text-[var(--trivena-text-muted-aa)] truncate">
                  {user?.email || 'admin@trivena.com'}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(false);
                  onNavigate?.('Settings');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] font-normal text-[var(--trivena-text-primary)] hover:bg-[#faf6ee] transition-colors text-left cursor-pointer min-h-[40px]"
              >
                <SettingsIcon className="w-4 h-4 text-[var(--trivena-text-muted-aa)]" />
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(false);
                  onNavigate?.('Settings');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] font-normal text-[var(--trivena-text-primary)] hover:bg-[#faf6ee] transition-colors text-left cursor-pointer min-h-[40px]"
              >
                <Shield className="w-4 h-4 text-[var(--trivena-text-muted-aa)]" />
                <span>Security</span>
              </button>

              <div className="h-px bg-[var(--trivena-border)] my-1" />

              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen(false);
                  signOut();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] text-[13px] font-medium text-[var(--trivena-danger)] hover:bg-[#fbeaea] transition-colors text-left cursor-pointer min-h-[40px]"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
