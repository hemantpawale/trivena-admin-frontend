const fs = require('fs');
const path = require('path');

// =============================================================================
// 1. UPDATE index.html
// =============================================================================
const indexPath = path.join(__dirname, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

// Ensure Sidebar has Logout button
const settingsNavLink = `<a class="nav" data-page="Settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="m19 13 2 1-2 4-2-1-2 1v2h-5v-2l-2-1-2 1-2-4 2-1v-2l-2-1 2-4 2 1 2-1V4h5v2l2 1 2-1 2 4-2 1z"/></svg><span>Settings</span></a>`;

const logoutNavLink = ` <a class="nav" data-page="Settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="m19 13 2 1-2 4-2-1-2 1v2h-5v-2l-2-1-2 1-2-4 2-1v-2l-2-1 2-4 2 1 2-1V4h5v2l2 1 2-1 2 4-2 1z"/></svg><span>Settings</span></a>
 <a class="nav nav-logout" onclick="trivenaSignOut()" title="Sign out of TRIVENA" style="color:#ffb4a2 !important;margin-top:10px;border-top:1px solid rgba(255,255,255,0.12);padding-top:12px"><svg viewBox="0 0 24 24" style="stroke:#ffb4a2 !important"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg><span>Log out</span></a>`;

if (!html.includes('nav-logout') && html.includes(settingsNavLink)) {
  html = html.replace(settingsNavLink, logoutNavLink);
  console.log('Added Logout button to Sidebar.');
}

// Ensure Topbar has visible user badge & logout button
const standardTopbarStart = '<header class="topbar">';
const topbarWithUser = `<header class="topbar"><div class="topleft"><button class="side-toggle" onclick="toggleSidebar()" title="Collapse sidebar">☰</button><div class="crumb">TRIVENA <span style="color:#c7bcae"> / </span> <b id="crumb">Dashboard</b></div></div><div class="topbar-user-area"><div class="topbar-user-badge"><span class="topbar-user-avatar">TA</span><span>trivenaadmin</span></div><button type="button" class="topbar-logout-btn" onclick="trivenaSignOut()" title="Sign out of TRIVENA"><svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg><span>Log out</span></button></div></header>`;

// Check if topbar already has topbar-user-area
if (html.includes('<header class="topbar">') && !html.includes('topbar-user-area')) {
  const tStart = html.indexOf('<header class="topbar">');
  const tEnd = html.indexOf('</header>', tStart);
  if (tStart !== -1 && tEnd !== -1) {
    html = html.slice(0, tStart) + topbarWithUser + html.slice(tEnd + 9);
    console.log('Injected Topbar User Area & Logout button.');
  }
}

// In mobile more-sheet: add Log out tile
if (html.includes("sheet.className = 'trivena-more-sheet';") && !html.includes('Log out')) {
  html = html.replace(
    "{ page: 'Settings', label: 'Settings', icon:",
    "{ page: 'Settings', label: 'Settings', icon: "
  );
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('Updated index.html with sidebar and topbar logout options.');
