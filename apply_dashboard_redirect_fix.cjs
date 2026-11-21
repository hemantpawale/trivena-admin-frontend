const fs = require('fs');
const path = require('path');

console.log('=== Applying Relogin & Logout Dashboard Redirect Fix ===');

// 1. UPDATE index.html
const indexPath = path.join(__dirname, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

// A) Update handleTrivenaLogin to always call go('Dashboard')
const oldLoginSuccess = `if (portal) {
      portal.style.opacity = '0';
      portal.style.transition = 'opacity 0.3s ease';
      setTimeout(() => {
        portal.style.display = 'none';
        document.body.classList.remove('trivena-unauthenticated');
        document.body.classList.add('trivena-authenticated');
        if (typeof render === 'function') render();
        if (typeof toast === 'function') toast('Welcome back, TRIVENA Admin!');
      }, 300);
    }`;

const newLoginSuccess = `if (portal) {
      portal.style.opacity = '0';
      portal.style.transition = 'opacity 0.3s ease';
      setTimeout(() => {
        portal.style.display = 'none';
        document.body.classList.remove('trivena-unauthenticated');
        document.body.classList.add('trivena-authenticated');
        // ALWAYS navigate to Dashboard on sign in / relogin
        if (typeof go === 'function') {
          go('Dashboard');
        } else if (typeof render === 'function') {
          current = 'Dashboard';
          render();
        }
        if (typeof toast === 'function') toast('Welcome back, TRIVENA Admin!');
      }, 300);
    }`;

if (html.includes(oldLoginSuccess)) {
  html = html.replace(oldLoginSuccess, newLoginSuccess);
  console.log('✓ Updated handleTrivenaLogin to redirect to Dashboard on login.');
}

// B) Update trivenaSignOut to reset current page to Dashboard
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

const newSignOut = `function trivenaSignOut() {
  try {
    localStorage.removeItem(TRIVENA_AUTH_KEY);
    sessionStorage.removeItem(TRIVENA_AUTH_KEY);
  } catch(e) {}

  // Explicitly reset active page to Dashboard
  if (typeof go === 'function') {
    go('Dashboard');
  } else {
    current = 'Dashboard';
  }
  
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

if (html.includes(oldSignOut)) {
  html = html.replace(oldSignOut, newSignOut);
  console.log('✓ Updated trivenaSignOut to reset page to Dashboard.');
}

// C) Update saveNewAdminPassword to also redirect to Dashboard after changing password
const oldSavePwd = `  showPwdAlert('Password updated successfully! Next login requires your new password.', 'success');
  resetAdminPasswordFields();
  if (typeof toast === 'function') toast('Admin password changed successfully');`;

const newSavePwd = `  showPwdAlert('Password updated successfully! Redirecting to Dashboard...', 'success');
  resetAdminPasswordFields();
  if (typeof toast === 'function') toast('Admin password changed successfully');
  setTimeout(() => {
    if (typeof go === 'function') go('Dashboard');
  }, 1200);`;

if (html.includes(oldSavePwd)) {
  html = html.replace(oldSavePwd, newSavePwd);
  console.log('✓ Updated saveNewAdminPassword to redirect to Dashboard after update.');
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('✓ Saved updated index.html.');

// 2. UPDATE src/App.tsx
const appPath = path.join(__dirname, 'src', 'App.tsx');
let appCode = fs.readFileSync(appPath, 'utf8');

const appOldContent = `export const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<NavigationPage>('Dashboard');`;

const appNewContent = `export const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<NavigationPage>('Dashboard');

  // Automatically switch to Dashboard on successful login
  React.useEffect(() => {
    if (user) {
      setCurrentPage('Dashboard');
    }
  }, [user]);`;

if (appCode.includes(appOldContent)) {
  appCode = appCode.replace(appOldContent, appNewContent);
  fs.writeFileSync(appPath, appCode, 'utf8');
  console.log('✓ Updated src/App.tsx with login redirect to Dashboard.');
}

console.log('All changes applied successfully!');
