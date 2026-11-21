const fs = require('fs');
const path = require('path');

const indexPath = path.join(__dirname, 'index.html');
let content = fs.readFileSync(indexPath, 'utf8');

// 1. Ensure Login Portal Styles are present and have the high-specificity icon padding fix
const loginStyles = `
/* ==========================================================================
   TRIVENA AUTHENTIC RESPONSIVE LOGIN PORTAL (Pixel-Perfect Match)
   ========================================================================== */

/* State visibility control */
body:not(.trivena-authenticated) .sidebar,
body:not(.trivena-authenticated) .main,
body:not(.trivena-authenticated) .sidebar-backdrop,
body:not(.trivena-authenticated) .bottom-nav-v5,
body:not(.trivena-authenticated) .st-mob-header,
body:not(.trivena-authenticated) #sidebarBackdrop {
  display: none !important;
}

body.trivena-authenticated #trivenaLoginPortal {
  display: none !important;
  opacity: 0;
  pointer-events: none;
}

.trivena-login-portal {
  position: fixed;
  inset: 0;
  z-index: 9999999;
  background: radial-gradient(circle at 15% 25%, #560110 0%, #3a000b 50%, #200005 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  overflow-y: auto;
  box-sizing: border-box;
  font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  transition: opacity 0.35s ease, visibility 0.35s ease;
}

/* Background concentric luxury line rings */
.login-bg-decorations {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 1;
}

.login-bg-decorations svg {
  position: absolute;
  top: -15%;
  left: -15%;
  width: 130%;
  height: 130%;
}

.login-card-container {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 880px;
  margin: auto;
}

.login-card {
  display: grid;
  grid-template-columns: 1fr 1.18fr;
  background: #ffffff;
  border-radius: 24px;
  overflow: hidden;
  box-shadow: 0 25px 65px -12px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.08);
  min-height: 480px;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.login-card.shake-anim {
  animation: trivenaShake 0.45s ease-in-out;
}

@keyframes trivenaShake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-10px); }
  40%, 80% { transform: translateX(10px); }
}

/* Left Brand Panel: Ivory/Cream */
.login-brand-panel {
  background: #fbf5eb;
  background: radial-gradient(circle at center, #fbf6ec 0%, #f6eee0 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 32px;
  position: relative;
  border-right: 1px solid #ebdcc5;
}

.login-logo-wrap {
  width: 100%;
  max-width: 290px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.login-brand-logo {
  width: 100%;
  max-height: 290px;
  object-fit: contain;
  filter: drop-shadow(0 6px 20px rgba(74, 45, 24, 0.08));
}

/* Right Form Panel: White */
.login-form-panel {
  padding: 44px 46px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: #ffffff;
}

.login-form-header {
  margin-bottom: 4px;
}

.login-title {
  margin: 0;
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 29px;
  font-weight: 700;
  color: #8c6239;
  letter-spacing: 0.3px;
}

.login-subtitle {
  margin: 7px 0 0;
  font-size: 13.5px;
  color: #847a6d;
  font-weight: 400;
}

.login-divider {
  border: 0;
  height: 1px;
  background: #f0e7dc;
  margin: 18px 0 22px;
}

.login-error-alert {
  background: #fff4f2;
  border: 1px solid #ffd0cc;
  color: #b52b27;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 600;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  animation: fadeIn 0.2s ease;
}

.login-form-group {
  margin-bottom: 18px;
}

.login-label {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: #4b3e32;
  margin-bottom: 6px;
}

.login-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}

.login-input-icon {
  position: absolute;
  left: 15px;
  top: 50%;
  transform: translateY(-50%);
  width: 20px;
  height: 20px;
  color: #8e9eaf;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 5;
}

/* CRITICAL FIX: High specificity and explicit padding to prevent text/icon collision */
input.login-input,
input[type="text"].login-input,
input[type="password"].login-input {
  width: 100% !important;
  height: 48px !important;
  padding-left: 48px !important;
  padding-right: 44px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  background: #eef3fa !important;
  border: 1px solid #dce4ef !important;
  border-radius: 9px !important;
  font-size: 14.5px !important;
  font-family: inherit !important;
  color: #24292f !important;
  box-sizing: border-box !important;
  outline: none !important;
  transition: all 0.2s ease !important;
}

input.login-input:focus,
input[type="text"].login-input:focus,
input[type="password"].login-input:focus {
  background: #ffffff !important;
  border-color: #560110 !important;
  box-shadow: 0 0 0 3px rgba(86, 1, 16, 0.12) !important;
}

input.login-input.has-error,
input[type="text"].login-input.has-error,
input[type="password"].login-input.has-error {
  border-color: #c44e42 !important;
  background: #fff9f8 !important;
}

.login-password-toggle {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: transparent;
  border: 0;
  padding: 6px;
  color: #8896a7;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  transition: color 0.18s ease;
  z-index: 5;
}

.login-password-toggle:hover {
  color: #560110;
}

.login-options-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 16px 0 22px;
}

.login-checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}

.login-checkbox {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.login-checkbox-custom {
  width: 17px;
  height: 17px;
  border: 1.5px solid #a67c42;
  border-radius: 4px;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.18s ease;
  flex-shrink: 0;
}

.login-checkbox:checked + .login-checkbox-custom {
  background: #a67c42;
  border-color: #a67c42;
}

.login-checkbox:checked + .login-checkbox-custom:after {
  content: '';
  width: 4px;
  height: 8px;
  border: solid #ffffff;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
  margin-top: -2px;
}

.login-checkbox-text {
  font-size: 12px;
  color: #5d5144;
  font-weight: 500;
}

.login-btn-submit {
  width: 100%;
  height: 48px;
  border: 0;
  border-radius: 9px;
  background: #560110;
  background: linear-gradient(135deg, #620113 0%, #46000b 100%);
  color: #ffffff;
  font-size: 14.5px;
  font-weight: 700;
  letter-spacing: 0.5px;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(86, 1, 16, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.login-btn-submit:hover {
  background: linear-gradient(135deg, #740217 0%, #52010e 100%);
  box-shadow: 0 6px 18px rgba(86, 1, 16, 0.45);
  transform: translateY(-1px);
}

.login-btn-submit:active {
  transform: translateY(1px);
}

.login-footer-tagline {
  margin-top: 24px;
  text-align: center;
}

.login-footer-tagline em {
  font-family: 'Playfair Display', Georgia, serif;
  font-style: italic;
  font-size: 12px;
  color: #9e8f7e;
  letter-spacing: 0.6px;
}

/* TOPBAR LOGOUT & USER BADGE */
.topbar-user-area {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}

.topbar-user-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 12px;
  background: #f7f1e7;
  border: 1px solid #e7decb;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  color: #560110;
}

.topbar-user-avatar {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #560110;
  color: #ffffff;
  display: grid;
  place-items: center;
  font-size: 9.5px;
  font-weight: 700;
}

.topbar-logout-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  color: #7a1526;
  background: #fff4f2;
  border: 1px solid #ffd7d2;
  cursor: pointer;
  transition: all 0.2s ease;
}

.topbar-logout-btn svg {
  width: 14px;
  height: 14px;
  stroke: currentColor;
  fill: none;
  stroke-width: 2;
}

.topbar-logout-btn:hover {
  background: #560110;
  color: #ffffff;
  border-color: #560110;
}

/* RESPONSIVE MEDIA QUERIES */
@media (max-width: 820px) {
  .login-card {
    grid-template-columns: 1fr;
    max-width: 460px;
    min-height: auto;
  }
  .login-brand-panel {
    padding: 28px 24px 20px;
    border-right: 0;
    border-bottom: 1px solid #ebdcc5;
  }
  .login-logo-wrap {
    max-width: 210px;
  }
  .login-brand-logo {
    max-height: 140px;
  }
  .login-form-panel {
    padding: 32px 28px;
  }
}

@media (max-width: 480px) {
  .trivena-login-portal {
    padding: 16px 12px;
    align-items: flex-start;
  }
  .login-card {
    border-radius: 18px;
  }
  .login-brand-panel {
    padding: 22px 16px 16px;
  }
  .login-brand-logo {
    max-height: 110px;
  }
  .login-form-panel {
    padding: 24px 18px;
  }
  .login-title {
    font-size: 24px;
  }
  .login-subtitle {
    font-size: 12px;
  }
  .login-input {
    height: 44px;
    font-size: 14px;
  }
  .login-btn-submit {
    height: 44px;
  }
}
`;

// Replace or inject login styles
if (content.includes('/* TRIVENA AUTHENTIC RESPONSIVE LOGIN PORTAL')) {
  // Remove existing styles to cleanly replace
  const startIdx = content.indexOf('/* ==========================================================================\n   TRIVENA AUTHENTIC RESPONSIVE LOGIN PORTAL');
  const endIdx = content.indexOf('</style></head>');
  if (startIdx !== -1 && endIdx !== -1) {
    content = content.slice(0, startIdx) + `${loginStyles}\n` + content.slice(endIdx);
    console.log('Replaced login styles with high-specificity padding fixes.');
  }
} else {
  content = content.replace('</style></head>', `${loginStyles}\n</style></head>`);
  console.log('Appended login styles.');
}

// 2. Ensure Login Portal HTML is present right after <body>
const loginHtml = `
<script>
  // Immediate synchronous session check to prevent flickering
  try {
    if (localStorage.getItem('trivena_auth_session') === 'true' || sessionStorage.getItem('trivena_auth_session') === 'true') {
      document.body.classList.add('trivena-authenticated');
    }
  } catch(e) {}
</script>

<!-- TRIVENA AUTHENTIC RESPONSIVE LOGIN PORTAL -->
<div id="trivenaLoginPortal" class="trivena-login-portal">
  <div class="login-bg-decorations" aria-hidden="true">
    <svg viewBox="0 0 900 900" fill="none">
      <circle cx="220" cy="220" r="180" stroke="rgba(201, 155, 69, 0.15)" stroke-width="1.5" />
      <circle cx="220" cy="220" r="290" stroke="rgba(201, 155, 69, 0.09)" stroke-width="1" />
      <circle cx="220" cy="220" r="410" stroke="rgba(201, 155, 69, 0.06)" stroke-width="1" />
      <circle cx="220" cy="220" r="530" stroke="rgba(201, 155, 69, 0.04)" stroke-width="1" />
      <circle cx="750" cy="700" r="240" stroke="rgba(201, 155, 69, 0.08)" stroke-width="1" />
      <circle cx="750" cy="700" r="370" stroke="rgba(201, 155, 69, 0.05)" stroke-width="1" />
    </svg>
  </div>
  <div class="login-card-container">
    <div class="login-card" id="loginCard">
      <!-- Left Panel: Brand & Logo -->
      <div class="login-brand-panel">
        <div class="login-logo-wrap">
          <img src="/trivena-logo.png?v=3" alt="TRIVENA Logo" class="login-brand-logo" onerror="this.onerror=null;this.src=window.TRIVENA_LOGO_FALLBACK||'';">
        </div>
      </div>
      <!-- Right Panel: Sign In Form -->
      <div class="login-form-panel">
        <div class="login-form-header">
          <h1 class="login-title">Welcome back</h1>
          <p class="login-subtitle">Sign in to the TRIVENA admin portal.</p>
        </div>
        <hr class="login-divider" />
        <form id="trivenaLoginForm" onsubmit="handleTrivenaLogin(event)" autocomplete="on">
          <div id="loginErrorMessage" class="login-error-alert" style="display: none;"></div>
          
          <div class="login-form-group">
            <label for="loginUsername" class="login-label">Username</label>
            <div class="login-input-wrapper">
              <span class="login-input-icon">
                <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </span>
              <input type="text" id="loginUsername" name="username" class="login-input" value="trivenaadmin" required autocomplete="username" placeholder="Enter username" />
            </div>
          </div>

          <div class="login-form-group">
            <label for="loginPassword" class="login-label">Password</label>
            <div class="login-input-wrapper">
              <span class="login-input-icon">
                <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
              </span>
              <input type="password" id="loginPassword" name="password" class="login-input" required autocomplete="current-password" placeholder="Enter password" />
              <button type="button" class="login-password-toggle" onclick="toggleLoginPasswordVisibility()" title="Show/Hide password" aria-label="Toggle password visibility">
                <svg id="eyeIcon" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              </button>
            </div>
          </div>

          <div class="login-options-row">
            <label class="login-checkbox-label">
              <input type="checkbox" id="loginRememberMe" checked class="login-checkbox" />
              <span class="login-checkbox-custom"></span>
              <span class="login-checkbox-text">Remember me on this device</span>
            </label>
          </div>

          <button type="submit" id="loginSubmitBtn" class="login-btn-submit">
            <span class="login-btn-text">Sign in</span>
          </button>
        </form>

        <div class="login-footer-tagline">
          <em>Timeless. Elegant. Yours.</em>
        </div>
      </div>
    </div>
  </div>
</div>
`;

if (!content.includes('id="trivenaLoginPortal"')) {
  content = content.replace('<body>', `<body>\n${loginHtml}`);
  console.log('Injected Login Portal HTML.');
}

// 3. Update Topbar with User Badge & Logout button
const oldTopbar = '<main class="main"><header class="topbar"><div class="topleft"><button class="side-toggle" onclick="toggleSidebar()" title="Collapse sidebar">☰</button><div class="crumb">TRIVENA <span style="color:#c7bcae"> / </span> <b id="crumb">Dashboard</b></div></div></header>';
const newTopbar = `<main class="main"><header class="topbar"><div class="topleft"><button class="side-toggle" onclick="toggleSidebar()" title="Collapse sidebar">☰</button><div class="crumb">TRIVENA <span style="color:#c7bcae"> / </span> <b id="crumb">Dashboard</b></div></div><div class="topbar-user-area"><div class="topbar-user-badge"><span class="topbar-user-avatar">TA</span><span>trivenaadmin</span></div><button class="topbar-logout-btn" onclick="trivenaSignOut()" title="Sign out of TRIVENA"><svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg><span>Sign out</span></button></div></header>`;

if (content.includes(oldTopbar)) {
  content = content.replace(oldTopbar, newTopbar);
  console.log('Updated Topbar with user area.');
}

// 4. Update settingsSecurity function to include "Change Admin Password" section
const oldSettingsSecurity = `function settingsSecurity(){return \`<section class="panel st-card"><h2>Security</h2><p class="st-muted">Configure local workspace safety preferences.</p><div class="st-setting-row"><div><b>Confirm before deleting records</b><p>Ask for confirmation before destructive actions where supported.</p></div><label class="st-switch"><input type="checkbox" id="stConfirmDelete" \${trivenaSecurity.confirmDelete?'checked':''}><span></span></label></div><div class="st-setting-row"><div><b>Session lock preference</b><p>Remember the preference to lock this workspace when you step away. A real lock screen requires authentication.</p></div><label class="st-switch"><input type="checkbox" id="stSessionLock" \${trivenaSecurity.sessionLock?'checked':''}><span></span></label></div><div class="st-setting-row"><div><b>Login activity alerts</b><p>Store the preference for login alerts when authentication is connected.</p></div><label class="st-switch"><input type="checkbox" id="stLoginAlerts" \${trivenaSecurity.loginAlerts?'checked':''}><span></span></label></div><button class="btn st-save" onclick="saveSecuritySettings()">Save security settings</button><div class="note st-note">Security controls above are saved preferences only in this standalone HTML. They do not provide password management, authentication, audit logs or server-side access control.</div></section>\`}`;

const newSettingsSecurity = `function settingsSecurity(){return \`<section class="panel st-card"><h2>Security</h2><p class="st-muted">Configure local workspace safety preferences.</p><div class="st-setting-row"><div><b>Confirm before deleting records</b><p>Ask for confirmation before destructive actions where supported.</p></div><label class="st-switch"><input type="checkbox" id="stConfirmDelete" \${trivenaSecurity.confirmDelete?'checked':''}><span></span></label></div><div class="st-setting-row"><div><b>Session lock preference</b><p>Remember the preference to lock this workspace when you step away. A real lock screen requires authentication.</p></div><label class="st-switch"><input type="checkbox" id="stSessionLock" \${trivenaSecurity.sessionLock?'checked':''}><span></span></label></div><div class="st-setting-row"><div><b>Login activity alerts</b><p>Store the preference for login alerts when authentication is connected.</p></div><label class="st-switch"><input type="checkbox" id="stLoginAlerts" \${trivenaSecurity.loginAlerts?'checked':''}><span></span></label></div><button class="btn st-save" onclick="saveSecuritySettings()">Save security settings</button></section>
<section class="panel st-card" style="margin-top:20px;">
  <div class="st-section-head">
    <div>
      <h2>Change Admin Password</h2>
      <p class="st-muted">Update sign-in password for the <b>trivenaadmin</b> account.</p>
    </div>
  </div>
  <div id="pwdChangeAlert" style="display:none;margin-bottom:15px;padding:10px 14px;border-radius:8px;font-size:12.5px;font-weight:600;"></div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:16px;margin-bottom:18px;">
    <div class="formgroup">
      <label for="stCurrentPassword">Current Password</label>
      <div style="position:relative;display:flex;align-items:center;">
        <input type="password" id="stCurrentPassword" placeholder="Enter current password" class="field" style="width:100%;padding-right:36px;">
        <button type="button" onclick="toggleFieldPwd('stCurrentPassword', this)" style="position:absolute;right:8px;background:none;border:none;cursor:pointer;color:#8896a7;padding:4px;font-size:15px;" title="Show/Hide">👁</button>
      </div>
    </div>
    <div class="formgroup">
      <label for="stNewPassword">New Password</label>
      <div style="position:relative;display:flex;align-items:center;">
        <input type="password" id="stNewPassword" placeholder="Minimum 6 characters" class="field" style="width:100%;padding-right:36px;">
        <button type="button" onclick="toggleFieldPwd('stNewPassword', this)" style="position:absolute;right:8px;background:none;border:none;cursor:pointer;color:#8896a7;padding:4px;font-size:15px;" title="Show/Hide">👁</button>
      </div>
    </div>
    <div class="formgroup">
      <label for="stConfirmPassword">Confirm New Password</label>
      <div style="position:relative;display:flex;align-items:center;">
        <input type="password" id="stConfirmPassword" placeholder="Re-enter new password" class="field" style="width:100%;padding-right:36px;">
        <button type="button" onclick="toggleFieldPwd('stConfirmPassword', this)" style="position:absolute;right:8px;background:none;border:none;cursor:pointer;color:#8896a7;padding:4px;font-size:15px;" title="Show/Hide">👁</button>
      </div>
    </div>
  </div>
  <div class="st-actions" style="display:flex;align-items:center;gap:10px;">
    <button class="btn" onclick="saveNewAdminPassword()">Update password</button>
    <button class="btn light" onclick="resetAdminPasswordFields()">Cancel</button>
  </div>
</section>\`}`;

if (content.includes(oldSettingsSecurity)) {
  content = content.replace(oldSettingsSecurity, newSettingsSecurity);
  console.log('Added Change Admin Password card to Settings.');
}

// 5. JavaScript Authentication & Password Management Controller
const loginScript = `
// ==========================================================================
// TRIVENA AUTHENTICATION & PASSWORD MANAGER (trivenaadmin / Trivena@2026)
// ==========================================================================
const TRIVENA_AUTH_KEY = 'trivena_auth_session';
const TRIVENA_PWD_KEY = 'trivena_admin_password';
const DEFAULT_PASSWORD = 'Trivena@2026';

function getTrivenaPassword() {
  try {
    return localStorage.getItem(TRIVENA_PWD_KEY) || DEFAULT_PASSWORD;
  } catch(e) {
    return DEFAULT_PASSWORD;
  }
}

function isTrivenaAuthenticated() {
  try {
    return localStorage.getItem(TRIVENA_AUTH_KEY) === 'true' || 
           sessionStorage.getItem(TRIVENA_AUTH_KEY) === 'true';
  } catch(e) {
    return false;
  }
}

function initTrivenaAuth() {
  const portal = document.getElementById('trivenaLoginPortal');
  if (!portal) return;

  if (isTrivenaAuthenticated()) {
    document.body.classList.remove('trivena-unauthenticated');
    document.body.classList.add('trivena-authenticated');
    portal.style.display = 'none';
  } else {
    document.body.classList.remove('trivena-authenticated');
    document.body.classList.add('trivena-unauthenticated');
    portal.style.display = 'flex';
    setTimeout(() => {
      const pwd = document.getElementById('loginPassword');
      if (pwd) pwd.focus();
    }, 150);
  }
}

function handleTrivenaLogin(e) {
  if (e && e.preventDefault) e.preventDefault();
  const uInput = document.getElementById('loginUsername');
  const pInput = document.getElementById('loginPassword');
  const remInput = document.getElementById('loginRememberMe');
  const errBox = document.getElementById('loginErrorMessage');
  const card = document.getElementById('loginCard');

  const u = (uInput ? uInput.value : '').trim();
  const p = (pInput ? pInput.value : '').trim();
  const remember = remInput ? remInput.checked : true;

  if (errBox) errBox.style.display = 'none';
  if (uInput) uInput.classList.remove('has-error');
  if (pInput) pInput.classList.remove('has-error');

  const expectedPassword = getTrivenaPassword();

  // Validate exact user credentials against saved or default password
  if (u.toLowerCase() === 'trivenaadmin' && p === expectedPassword) {
    try {
      if (remember) {
        localStorage.setItem(TRIVENA_AUTH_KEY, 'true');
      }
      sessionStorage.setItem(TRIVENA_AUTH_KEY, 'true');
    } catch(err) {}

    const portal = document.getElementById('trivenaLoginPortal');
    if (portal) {
      portal.style.opacity = '0';
      portal.style.transition = 'opacity 0.3s ease';
      setTimeout(() => {
        portal.style.display = 'none';
        document.body.classList.remove('trivena-unauthenticated');
        document.body.classList.add('trivena-authenticated');
        if (typeof render === 'function') render();
        if (typeof toast === 'function') toast('Welcome back, TRIVENA Admin!');
      }, 300);
    }
    return false;
  } else {
    // Failure feedback: NEVER EXPOSE PASSWORD IN ERROR MESSAGE!
    if (card) {
      card.classList.remove('shake-anim');
      void card.offsetWidth; // Trigger DOM reflow
      card.classList.add('shake-anim');
    }
    if (uInput && u.toLowerCase() !== 'trivenaadmin') {
      uInput.classList.add('has-error');
    }
    if (pInput && p !== expectedPassword) {
      pInput.classList.add('has-error');
    }
    if (errBox) {
      // Secure, confidential error message:
      errBox.innerHTML = '<span style="font-size:15px">⚠️</span> <span>Invalid username or password. Please try again.</span>';
      errBox.style.display = 'flex';
    }
    return false;
  }
}

function toggleLoginPasswordVisibility() {
  const pwdInput = document.getElementById('loginPassword');
  const eyeIcon = document.getElementById('eyeIcon');
  if (!pwdInput) return;
  if (pwdInput.type === 'password') {
    pwdInput.type = 'text';
    if (eyeIcon) {
      eyeIcon.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>';
    }
  } else {
    pwdInput.type = 'password';
    if (eyeIcon) {
      eyeIcon.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>';
    }
  }
}

function trivenaSignOut() {
  try {
    localStorage.removeItem(TRIVENA_AUTH_KEY);
    sessionStorage.removeItem(TRIVENA_AUTH_KEY);
  } catch(e) {}
  
  const portal = document.getElementById('trivenaLoginPortal');
  if (portal) {
    portal.style.display = 'flex';
    portal.style.opacity = '1';
  }
  document.body.classList.remove('trivena-authenticated');
  document.body.classList.add('trivena-unauthenticated');
  
  const pInput = document.getElementById('loginPassword');
  if (pInput) {
    pInput.value = '';
    pInput.classList.remove('has-error');
    pInput.focus();
  }
  const errBox = document.getElementById('loginErrorMessage');
  if (errBox) errBox.style.display = 'none';
  if (typeof toast === 'function') toast('Signed out successfully.');
}

// Password Change Controller (Used in Settings -> Security tab)
function saveNewAdminPassword() {
  const curInput = document.getElementById('stCurrentPassword');
  const newInput = document.getElementById('stNewPassword');
  const confInput = document.getElementById('stConfirmPassword');

  const cur = (curInput ? curInput.value : '').trim();
  const next = (newInput ? newInput.value : '').trim();
  const conf = (confInput ? confInput.value : '').trim();

  const currentSaved = getTrivenaPassword();

  if (!cur || !next || !conf) {
    showPwdAlert('Please fill in all three password fields.', 'error');
    return;
  }
  if (cur !== currentSaved) {
    showPwdAlert('Current password does not match.', 'error');
    if (curInput) curInput.focus();
    return;
  }
  if (next.length < 6) {
    showPwdAlert('New password must be at least 6 characters long.', 'error');
    if (newInput) newInput.focus();
    return;
  }
  if (next !== conf) {
    showPwdAlert('New password and confirmation do not match.', 'error');
    if (confInput) confInput.focus();
    return;
  }

  try {
    localStorage.setItem(TRIVENA_PWD_KEY, next);
  } catch(e) {}

  showPwdAlert('Password updated successfully! Next login requires your new password.', 'success');
  resetAdminPasswordFields();
  if (typeof toast === 'function') toast('Admin password changed successfully');
}

function showPwdAlert(msg, type) {
  const el = document.getElementById('pwdChangeAlert');
  if (!el) return;
  el.style.display = 'block';
  if (type === 'error') {
    el.style.background = '#fff4f2';
    el.style.border = '1px solid #ffd0cc';
    el.style.color = '#b52b27';
    el.innerHTML = '<span style="font-size:14px">⚠️</span> ' + msg;
  } else {
    el.style.background = '#eaf4ed';
    el.style.border = '1px solid #c2e2cc';
    el.style.color = '#1e5631';
    el.innerHTML = '<span style="font-size:14px">✓</span> ' + msg;
  }
}

function resetAdminPasswordFields() {
  const c = document.getElementById('stCurrentPassword');
  const n = document.getElementById('stNewPassword');
  const cf = document.getElementById('stConfirmPassword');
  if (c) c.value = '';
  if (n) n.value = '';
  if (cf) cf.value = '';
}

function toggleFieldPwd(id, btn) {
  const input = document.getElementById(id);
  if (!input) return;
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🔒';
    btn.title = 'Hide password';
  } else {
    input.type = 'password';
    btn.textContent = '👁';
    btn.title = 'Show password';
  }
}

// Hook auth check into lifecycle
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTrivenaAuth);
} else {
  initTrivenaAuth();
}
`;

if (content.includes('// TRIVENA AUTHENTICATION & PASSWORD MANAGER')) {
  // Replace existing script block
  const sStart = content.indexOf('// ==========================================================================\n// TRIVENA AUTHENTICATION');
  const sEnd = content.indexOf('\nconst money=');
  if (sStart !== -1 && sEnd !== -1) {
    content = content.slice(0, sStart) + loginScript + '\n' + content.slice(sEnd);
    console.log('Updated authentication & password manager script.');
  }
} else if (content.includes('// TRIVENA AUTHENTICATION LOGIC')) {
  const sStart = content.indexOf('// ==========================================================================\n// TRIVENA AUTHENTICATION LOGIC');
  const sEnd = content.indexOf('\nconst money=');
  if (sStart !== -1 && sEnd !== -1) {
    content = content.slice(0, sStart) + loginScript + '\n' + content.slice(sEnd);
    console.log('Upgraded authentication script to password manager.');
  }
} else {
  content = content.replace('const money=', `${loginScript}\nconst money=`);
  console.log('Injected authentication & password manager script.');
}

fs.writeFileSync(indexPath, content, 'utf8');
console.log('Successfully updated index.html!');
