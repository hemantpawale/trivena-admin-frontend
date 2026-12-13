import React, { useState } from 'react';
import { Sidebar } from '../layout/Sidebar';
import { Topbar } from '../layout/Topbar';
import { NavigationPage } from '../../types';

export interface AppShellProps {
  currentPage: NavigationPage;
  onNavigate: (page: NavigationPage) => void;
  children: React.ReactNode;
}

/**
 * Responsive Heritage Modern application shell:
 * - Mobile (< 640px): off-canvas sidebar drawer + 16px padding
 * - Tablet (640-1023px): 72px icon rail expanding on hover/toggle
 * - Desktop (1024-1439px): 240px sidebar + 1280px centered max width
 * - Wide (>= 1440px): 240px sidebar + 1440px centered max width
 */
export const AppShell: React.FC<AppShellProps> = ({
  currentPage,
  onNavigate,
  children,
}) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isTabletHovered, setIsTabletHovered] = useState(false);
  const [isTabletPinned, setIsTabletPinned] = useState(false);

  const isTabletExpanded = isTabletPinned || isTabletHovered;

  return (
    <div className="flex min-h-screen w-full bg-[var(--trivena-cream)] overflow-x-hidden">
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-[#2b1a12]/50 z-40 sm:hidden transition-opacity duration-200"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={(page) => {
          onNavigate(page);
          setIsMobileOpen(false);
          setIsTabletPinned(false);
        }}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        isTabletExpanded={isTabletExpanded}
        onTabletHoverChange={setIsTabletHovered}
      />

      {/* Main Column (offset by 72px rail on tablet, 0 on mobile/desktop) */}
      <div className="flex flex-col flex-1 min-w-0 sm:pl-[72px] lg:pl-0">
        <Topbar
          currentPage={currentPage}
          onOpenMobile={() => setIsMobileOpen(true)}
          onToggleTabletSidebar={() => setIsTabletPinned((p) => !p)}
          isTabletExpanded={isTabletExpanded}
          onNavigate={(page) => {
            onNavigate(page);
            setIsMobileOpen(false);
          }}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 p-4 sm:p-5 lg:p-6 2xl:p-8 focus:outline-hidden"
        >
          <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
