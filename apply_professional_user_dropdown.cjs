const fs = require('fs');
const path = require('path');

console.log('=== Applying Single Professional User Profile Menu & Removing Redundancies ===');

// 1. UPDATE index.html
const indexPath = path.join(__dirname, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

// A) Remove redundant logout button from Sidebar
const sidebarLogoutRegex = /\s*<a class="nav nav-logout"[\s\S]*?<\/a>\s*<\/aside>/;
if (sidebarLogoutRegex.test(html)) {
  html = html.replace(sidebarLogoutRegex, '\n</aside>');
  console.log('✓ Removed duplicate logout button from Sidebar.');
}

// B) New CSS for Professional User Profile Menu
const dropdownStyles = `
/* ==========================================================================
   PROFESSIONAL ENTERPRISE USER PROFILE & ACCOUNT MENU
   ========================================================================== */
.topbar-profile-container {
  position: relative;
  margin-left: auto;
}

.topbar-profile-btn {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  height: 40px;
  padding: 4px 13px 4px 5px;
  background: #fbf7ef;
  border: 1px solid #ebdcc5;
  border-radius: 24px;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: 0 1px 3px rgba(74, 45, 24, 0.04);
}

.topbar-profile-btn:hover {
  background: #ffffff;
  border-color: #c99b45;
  box-shadow: 0 3px 10px rgba(86, 1, 16, 0.08);
}

.topbar-profile-btn[aria-expanded="true"] {
  background: #ffffff;
  border-color: #560110;
  box-shadow: 0 0 0 3px rgba(86, 1, 16, 0.1);
}

.user-avatar-badge {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, #560110 0%, #3f000c 100%);
  color: #f7e6c4;
  border: 1.5px solid #d4ae60;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.5px;
  box-shadow: 0 2px 5px rgba(0,0,0,0.15);
}

.user-profile-name {
  font-size: 13px;
  font-weight: 600;
  color: #4a2d18;
  letter-spacing: 0.2px;
}

.dropdown-chevron {
  width: 14px;
  height: 14px;
  stroke: #8c7e70;
  fill: none;
  stroke-width: 2.2;
  transition: transform 0.2s ease;
}

.topbar-profile-btn[aria-expanded="true"] .dropdown-chevron {
  transform: rotate(180deg);
  stroke: #560110;
}

/* Floating Dropdown Card */
.user-profile-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 240px;
  background: #ffffff;
  border: 1px solid #ebdcc5;
  border-radius: 14px;
  box-shadow: 0 14px 34px rgba(58, 35, 21, 0.15), 0 2px 6px rgba(0,0,0,0.04);
  padding: 6px;
  z-index: 1000;
  display: none;
  flex-direction: column;
  animation: dropdownFadeIn 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}

.user-profile-dropdown.is-open {
  display: flex;
}

@keyframes dropdownFadeIn {
  from { opacity: 0; transform: translateY(-6px); }
  to { opacity: 1; transform: translateY(0); }
}

.user-dropdown-header {
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fbf7ef;
  border-radius: 9px;
  margin-bottom: 4px;
}

.dropdown-user-info {
  display: flex;
  flex-direction: column;
}

.dropdown-user-name {
  font-size: 13px;
  font-weight: 700;
  color: #560110;
  line-height: 1.2;
}

.dropdown-user-role {
  font-size: 10.5px;
  color: #8c7e70;
  margin-top: 2px;
}

.dropdown-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  font-weight: 700;
  color: #27734b;
  background: #e6f4ec;
  padding: 2px 7px;
  border-radius: 20px;
}

.dropdown-status-badge::before {
  content: '';
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #27734b;
}

.user-dropdown-divider {
  height: 1px;
  background: #f0e6d8;
  margin: 4px 0;
}

.user-dropdown-menu {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dropdown-menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 11px;
  border: 0;
  background: transparent;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 600;
  color: #4a2d18;
  text-align: left;
  cursor: pointer;
  transition: all 0.15s ease;
  box-sizing: border-box;
}

.dropdown-menu-item svg {
  width: 16px;
  height: 16px;
  stroke: #8c7e70;
  fill: none;
  stroke-width: 2;
  flex-shrink: 0;
  transition: stroke 0.15s ease;
}

.dropdown-menu-item:hover {
  background: #fbf5eb;
  color: #560110;
}

.dropdown-menu-item:hover svg {
  stroke: #560110;
}

.dropdown-logout-item {
  color: #b52b27;
}

.dropdown-logout-item svg {
  stroke: #b52b27;
}

.dropdown-logout-item:hover {
  background: #fff4f2;
  color: #921e1a;
}

.dropdown-logout-item:hover svg {
  stroke: #921e1a;
}
`;

// Replace previous topbar user area styles with professional dropdown styles
if (html.includes('/* TOPBAR LOGOUT & USER BADGE */')) {
  const startIdx = html.indexOf('/* TOPBAR LOGOUT & USER BADGE */');
  const endIdx = html.indexOf('/* RESPONSIVE MEDIA QUERIES */');
  if (startIdx !== -1 && endIdx !== -1) {
    html = html.slice(0, startIdx) + dropdownStyles + '\n' + html.slice(endIdx);
    console.log('✓ Replaced old topbar styles with Professional Profile Dropdown styles.');
  }
} else if (!html.includes('PROFESSIONAL ENTERPRISE USER PROFILE')) {
  html = html.replace('</style></head>', `${dropdownStyles}\n</style></head>`);
  console.log('✓ Injected Professional Profile Dropdown styles.');
}

// C) Update Topbar HTML to use the Profile Dropdown
const oldTopbarArea = /<div class="topbar-user-area">[\s\S]*?<\/header>/;
const newProfileDropdownHtml = `<div class="topbar-profile-container" id="topbarProfileContainer">
  <button type="button" class="topbar-profile-btn" onclick="toggleUserDropdown(event)" id="userDropdownTrigger" aria-expanded="false" aria-haspopup="true" title="Account Menu">
    <span class="user-avatar-badge">TA</span>
    <span class="user-profile-name">trivenaadmin</span>
    <svg class="dropdown-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
  </button>
  
  <div class="user-profile-dropdown" id="userProfileDropdown">
    <div class="user-dropdown-header">
      <div class="dropdown-user-info">
        <strong class="dropdown-user-name">trivenaadmin</strong>
        <span class="dropdown-user-role">System Administrator</span>
      </div>
      <span class="dropdown-status-badge">Online</span>
    </div>
    <div class="user-dropdown-divider"></div>
    <div class="user-dropdown-menu">
      <button type="button" class="dropdown-menu-item" onclick="handleUserMenuNav('Settings', 'profile')">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="m19 13 2 1-2 4-2-1-2 1v2h-5v-2l-2-1-2 1-2-4 2-1v-2l-2-1 2-4 2 1 2-1V4h5v2l2 1 2-1 2 4-2 1z"/></svg>
        <span>Business Profile</span>
      </button>
      <button type="button" class="dropdown-menu-item" onclick="handleUserMenuNav('Settings', 'security')">
        <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        <span>Security &amp; Password</span>
      </button>
    </div>
    <div class="user-dropdown-divider"></div>
    <div class="user-dropdown-menu">
      <button type="button" class="dropdown-menu-item dropdown-logout-item" onclick="trivenaSignOut()">
        <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        <span>Sign out</span>
      </button>
    </div>
  </div>
</div>
</header>`;

if (oldTopbarArea.test(html)) {
  html = html.replace(oldTopbarArea, newProfileDropdownHtml);
  console.log('✓ Updated Topbar to use the sleek User Profile Menu.');
}

// D) JavaScript Functions for User Profile Menu
const dropdownJs = `
// Profile Menu Dropdown Controller
function toggleUserDropdown(e) {
  if (e) e.stopPropagation();
  const dropdown = document.getElementById('userProfileDropdown');
  const trigger = document.getElementById('userDropdownTrigger');
  if (!dropdown || !trigger) return;
  const isOpen = dropdown.classList.contains('is-open');
  if (isOpen) {
    dropdown.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
  } else {
    dropdown.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
  }
}

function closeUserDropdown() {
  const dropdown = document.getElementById('userProfileDropdown');
  const trigger = document.getElementById('userDropdownTrigger');
  if (dropdown) dropdown.classList.remove('is-open');
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
}

function handleUserMenuNav(page, tab) {
  closeUserDropdown();
  if (typeof go === 'function') {
    go(page);
    if (tab && typeof showSettingsTab === 'function') {
      setTimeout(() => showSettingsTab(tab), 50);
    }
  }
}

// Global click outside listener to auto-close dropdown
window.addEventListener('click', (e) => {
  const container = document.getElementById('topbarProfileContainer');
  if (container && !container.contains(e.target)) {
    closeUserDropdown();
  }
});
`;

if (!html.includes('function toggleUserDropdown')) {
  html = html.replace(
    '// Profile Menu Dropdown Controller',
    '// Old'
  );
  html = html.replace(
    '// Hook auth check into lifecycle',
    `${dropdownJs}\n// Hook auth check into lifecycle`
  );
  console.log('✓ Injected Dropdown JS Controller.');
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('✓ index.html saved with clean single-menu architecture.');

// =============================================================================
// 2. UPDATE src/components/layout/Sidebar.tsx
// =============================================================================
const sidebarPath = path.join(__dirname, 'src', 'components', 'layout', 'Sidebar.tsx');
let sidebarCode = fs.readFileSync(sidebarPath, 'utf8');

// Remove redundant logout button from React sidebar so navigation remains clean
const sidebarReactLogout = /\s*{\/\* Sidebar Logout Button \*\/}[\s\S]*?<\/div>/;
if (sidebarReactLogout.test(sidebarCode)) {
  sidebarCode = sidebarCode.replace(sidebarReactLogout, '');
  console.log('✓ Removed duplicate logout button from React Sidebar.tsx.');
}

fs.writeFileSync(sidebarPath, sidebarCode, 'utf8');

// =============================================================================
// 3. UPDATE src/components/layout/Topbar.tsx (Add matching User Profile Dropdown)
// =============================================================================
const topbarPath = path.join(__dirname, 'src', 'components', 'layout', 'Topbar.tsx');
let topbarCode = fs.readFileSync(topbarPath, 'utf8');

// Import ChevronDown, Shield if needed
if (!topbarCode.includes('ChevronDown') && topbarCode.includes("from 'lucide-react';")) {
  topbarCode = topbarCode.replace(
    "import { Database, LogOut, Search, Menu } from 'lucide-react';",
    "import { Database, LogOut, Search, Menu, ChevronDown, Shield, Settings as SettingsIcon } from 'lucide-react';"
  );
}

// Add dropdown state inside Topbar component
if (!topbarCode.includes('const [isProfileOpen, setIsProfileOpen] = React.useState(false);')) {
  topbarCode = topbarCode.replace(
    '  const availableStock = Math.max(0, products.length - sellingRecords.length);',
    `  const availableStock = Math.max(0, products.length - sellingRecords.length);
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
  }, []);`
  );
}

// Replace the right-side user area with single professional dropdown
const topbarUserOld = /{\/\* User Info & Signout \*\/}[\s\S]*?<\/div>\s*<\/div>\s*<\/header>/;
const topbarUserNew = `{/* User Profile Dropdown Menu */}
        <div className="relative pl-2 border-l border-[#e5ddd1]" ref={dropdownRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsProfileOpen(!isProfileOpen);
            }}
            className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full bg-[#fbf7ef] hover:bg-white border border-[#ebdcc5] hover:border-[#c99b45] transition shadow-2xs cursor-pointer"
            aria-expanded={isProfileOpen}
            aria-label="User account menu"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#560110] to-[#3f000c] text-[#f7e6c4] border border-[#d4ae60] flex items-center justify-center font-bold text-[11px] shadow-xs select-none">
              TA
            </div>
            <span className="text-xs font-semibold text-[#4a2d18] hidden sm:inline">
              trivenaadmin
            </span>
            <ChevronDown className={\`w-3.5 h-3.5 text-[#8c7e70] transition-transform \${isProfileOpen ? 'rotate-180 text-[#560110]' : ''}\`} />
          </button>

          {/* Floating Dropdown Card */}
          {isProfileOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-[#ebdcc5] rounded-2xl shadow-xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="p-2.5 bg-[#fbf7ef] rounded-xl mb-1 flex items-center justify-between">
                <div>
                  <strong className="block text-xs font-bold text-[#560110] leading-tight">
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
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-[#4a2d18] hover:bg-[#fbf5eb] hover:text-[#560110] rounded-lg transition text-left cursor-pointer"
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
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-[#4a2d18] hover:bg-[#fbf5eb] hover:text-[#560110] rounded-lg transition text-left cursor-pointer"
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
    </header>`;

if (topbarUserOld.test(topbarCode)) {
  topbarCode = topbarCode.replace(topbarUserOld, topbarUserNew);
  console.log('✓ Updated React Topbar.tsx with sleek User Profile Dropdown.');
}

fs.writeFileSync(topbarPath, topbarCode, 'utf8');

console.log('=== All updates completed! Ready to compile dist ===');
