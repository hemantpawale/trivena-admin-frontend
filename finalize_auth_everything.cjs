const fs = require('fs');
const path = require('path');

console.log('=== Finalizing End-to-End Auth, Logout & Password Management ===');

// 1. UPDATE index.html
const indexPath = path.join(__dirname, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

// A) Remove hardcoded value="trivenaadmin" from the username input
html = html.replace(
  'id="loginUsername" name="username" class="login-input" value="trivenaadmin"',
  'id="loginUsername" name="username" class="login-input" value=""'
);
html = html.replace(
  'id="loginUsername" name="username" class="login-input" value=\'trivenaadmin\'',
  'id="loginUsername" name="username" class="login-input" value=""'
);

// B) Ensure the input icon and text do NOT collide (high-specificity padding)
const stylePattern = /input\.login-input[\s\S]*?outline: none !important;/;
const cleanInputRule = `input.login-input,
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
  outline: none !important;`;

if (html.includes('input.login-input')) {
  html = html.replace(stylePattern, cleanInputRule);
}

// C) Ensure error message NEVER displays the password
html = html.replace(
  /Invalid credentials\. Enter <b>.*?<\/b>/g,
  'Invalid username or password. Please try again.'
);
html = html.replace(
  /Invalid credentials\. Please use <b>.*?<\/b>/g,
  'Invalid username or password. Please try again.'
);

// D) In trivenaSignOut(), ensure both fields are cleared and focus is set
const oldSignOut = `function trivenaSignOut() {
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
}`;

const newSignOut = `function trivenaSignOut() {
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
  
  const uInput = document.getElementById('loginUsername');
  const pInput = document.getElementById('loginPassword');
  if (uInput) {
    uInput.value = '';
    uInput.classList.remove('has-error');
  }
  if (pInput) {
    pInput.value = '';
    pInput.classList.remove('has-error');
  }
  const errBox = document.getElementById('loginErrorMessage');
  if (errBox) errBox.style.display = 'none';
  if (uInput) uInput.focus();
  if (typeof toast === 'function') toast('Logged out successfully.');
}`;

if (html.includes('function trivenaSignOut()')) {
  html = html.replace(oldSignOut, newSignOut);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('✓ index.html updated successfully.');

// =============================================================================
// 2. UPDATE src/pages/LoginPage.tsx
// =============================================================================
const loginPagePath = path.join(__dirname, 'src', 'pages', 'LoginPage.tsx');
let loginPageCode = fs.readFileSync(loginPagePath, 'utf8');

// Remove hardcoded username default
loginPageCode = loginPageCode.replace(
  "const [username, setUsername] = useState('trivenaadmin');",
  "const [username, setUsername] = useState('');"
);

// Ensure high padding on input
loginPageCode = loginPageCode.replace(
  'w-full h-11 pl-11 pr-4 bg-[#eef3fa]',
  'w-full h-12 !pl-12 pr-4 bg-[#eef3fa]'
);

// Update error handling
loginPageCode = loginPageCode.replace(
  "setErrorMsg(error.message);",
  "setErrorMsg('Invalid username or password. Please try again.');"
);

fs.writeFileSync(loginPagePath, loginPageCode, 'utf8');
console.log('✓ src/pages/LoginPage.tsx updated.');

// =============================================================================
// 3. UPDATE src/components/layout/Sidebar.tsx (Add Logout Button)
// =============================================================================
const sidebarPath = path.join(__dirname, 'src', 'components', 'layout', 'Sidebar.tsx');
let sidebarCode = fs.readFileSync(sidebarPath, 'utf8');

if (!sidebarCode.includes("import { useAuth } from '../../contexts/AuthContext';")) {
  sidebarCode = sidebarCode.replace(
    "import { NavigationPage } from '../../types';",
    "import { NavigationPage } from '../../types';\nimport { useAuth } from '../../contexts/AuthContext';"
  );
}

if (!sidebarCode.includes('LogOut')) {
  sidebarCode = sidebarCode.replace(
    '  Settings as SettingsIcon,',
    '  Settings as SettingsIcon,\n  LogOut,'
  );
}

if (!sidebarCode.includes('const { signOut } = useAuth();')) {
  sidebarCode = sidebarCode.replace(
    '  isMobileOpen,\n  onCloseMobile,\n}) => {',
    '  isMobileOpen,\n  onCloseMobile,\n}) => {\n  const { signOut } = useAuth();'
  );
}

// Add logout button above brand footer
const navEndMarker = '        </nav>\n      </div>';
const logoutBtnSidebar = `        </nav>\n      </div>\n
      {/* Sidebar Logout Button */}
      <div className="px-3 pt-2 pb-1 border-t border-[#700215]/80">
        <button
          type="button"
          onClick={signOut}
          className={\`w-full flex items-center min-h-[44px] px-3 py-2.5 rounded-xl text-xs font-semibold text-[#ffc4cc] hover:bg-[#7a0319] hover:text-white transition cursor-pointer \${
            collapsed ? 'justify-center' : 'gap-3'
          }\`}
          title="Log out of TRIVENA"
          aria-label="Log out"
        >
          <LogOut className="w-4 h-4 text-[#ffb4a2] shrink-0" />
          {!collapsed && <span>Log out</span>}
        </button>
      </div>`;

if (!sidebarCode.includes('Sidebar Logout Button') && sidebarCode.includes(navEndMarker)) {
  sidebarCode = sidebarCode.replace(navEndMarker, logoutBtnSidebar);
  console.log('✓ Added Logout button to React Sidebar.');
}

fs.writeFileSync(sidebarPath, sidebarCode, 'utf8');

// =============================================================================
// 4. UPDATE src/contexts/AuthContext.tsx (Support Custom Password from Settings)
// =============================================================================
const authContextPath = path.join(__dirname, 'src', 'contexts', 'AuthContext.tsx');
let authCode = fs.readFileSync(authContextPath, 'utf8');

// Check custom password from localStorage
const oldSignInMatch = "if (cleanUser === 'trivenaadmin' && password === 'Trivena@2026')";
const newSignInMatch = `const expectedPwd = localStorage.getItem('trivena_admin_password') || 'Trivena@2026';
    if (cleanUser === 'trivenaadmin' && password === expectedPwd)`;

if (authCode.includes(oldSignInMatch)) {
  authCode = authCode.replace(oldSignInMatch, newSignInMatch);
  console.log('✓ AuthContext updated with dynamic password support.');
}

fs.writeFileSync(authContextPath, authCode, 'utf8');

// =============================================================================
// 5. UPDATE src/pages/Settings.tsx (Add Change Password UI)
// =============================================================================
const settingsPath = path.join(__dirname, 'src', 'pages', 'Settings.tsx');
let settingsCode = fs.readFileSync(settingsPath, 'utf8');

// Add Eye, EyeOff, Lock icons import if not present
if (!settingsCode.includes('Lock,') && settingsCode.includes('import {')) {
  settingsCode = settingsCode.replace(
    '  Shield,',
    '  Shield,\n  Lock,\n  Eye,\n  EyeOff,'
  );
}

// Add Password Change State and Handlers in Settings component
const pwdStateHandler = `
  // Password Change State
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    const savedPassword = localStorage.getItem('trivena_admin_password') || 'Trivena@2026';

    if (!currentPwd.trim() || !newPwd.trim() || !confirmPwd.trim()) {
      setPwdError('Please fill in all three password fields.');
      return;
    }
    if (currentPwd !== savedPassword) {
      setPwdError('Current password is incorrect.');
      return;
    }
    if (newPwd.length < 6) {
      setPwdError('New password must be at least 6 characters long.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('New password and confirmation do not match.');
      return;
    }

    try {
      localStorage.setItem('trivena_admin_password', newPwd);
      setPwdSuccess('Password changed successfully! Next login requires your new password.');
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      success('Admin password updated successfully.');
    } catch {
      setPwdError('Failed to save new password to storage.');
    }
  };
`;

if (!settingsCode.includes('handleChangePassword')) {
  settingsCode = settingsCode.replace(
    '  const handleSaveSecurity = () => {',
    `${pwdStateHandler}\n  const handleSaveSecurity = () => {`
  );
}

// Add the Change Password UI Card in activeTab === 'security'
const securitySectionEnd = `          <div className="bg-[#fcfaf6] border border-[#eadcc3] rounded-xl p-4 text-xs text-[#776b5d]">
            Security controls above are saved preferences only in this standalone HTML. They do not provide password management, authentication, audit logs or server-side access control.
          </div>
        </section>`;

const securityWithPasswordCard = `          <div className="bg-[#fcfaf6] border border-[#eadcc3] rounded-xl p-4 text-xs text-[#776b5d]">
            Security controls above are saved preferences only in this workspace.
          </div>
        </section>

        {/* Change Admin Password Card */}
        <section className="bg-white border border-[#e9e1d5] rounded-2xl p-6 sm:p-8 shadow-xs mt-6">
          <div className="mb-6">
            <h2 className="text-xl font-serif font-bold text-[#560110]">
              Change Admin Password
            </h2>
            <p className="text-xs text-[#776b5d] mt-1">
              Update the sign-in password for the <b>trivenaadmin</b> administrator account.
            </p>
          </div>

          {pwdError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-semibold flex items-center gap-2">
              <span>⚠️</span>
              <span>{pwdError}</span>
            </div>
          )}

          {pwdSuccess && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-xs font-semibold flex items-center gap-2">
              <span>✓</span>
              <span>{pwdSuccess}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#4b3e32] mb-1">
                  Current Password
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showCurrentPwd ? 'text' : 'password'}
                    value={currentPwd}
                    onChange={(e) => setCurrentPwd(e.target.value)}
                    placeholder="Current password"
                    className="w-full h-10 px-3 pr-10 bg-white border border-[#dce4ef] rounded-lg text-sm text-[#24292f] focus:border-[#560110] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                    className="absolute right-2 text-gray-400 hover:text-gray-600 p-1"
                  >
                    {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4b3e32] mb-1">
                  New Password
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showNewPwd ? 'text' : 'password'}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full h-10 px-3 pr-10 bg-white border border-[#dce4ef] rounded-lg text-sm text-[#24292f] focus:border-[#560110] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd(!showNewPwd)}
                    className="absolute right-2 text-gray-400 hover:text-gray-600 p-1"
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4b3e32] mb-1">
                  Confirm Password
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showConfirmPwd ? 'text' : 'password'}
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full h-10 px-3 pr-10 bg-white border border-[#dce4ef] rounded-lg text-sm text-[#24292f] focus:border-[#560110] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                    className="absolute right-2 text-gray-400 hover:text-gray-600 p-1"
                  >
                    {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#560110] hover:bg-[#3f000c] text-white font-bold rounded-xl text-xs transition shadow-xs cursor-pointer"
              >
                Update password
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentPwd('');
                  setNewPwd('');
                  setConfirmPwd('');
                  setPwdError('');
                  setPwdSuccess('');
                }}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-xs transition cursor-pointer"
              >
                Clear
              </button>
            </div>
          </form>
        </section>`;

if (settingsCode.includes(securitySectionEnd)) {
  settingsCode = settingsCode.replace(securitySectionEnd, securityWithPasswordCard);
  console.log('✓ Added Change Admin Password UI to Settings.tsx.');
}

fs.writeFileSync(settingsPath, settingsCode, 'utf8');

console.log('All updates staged successfully!');
