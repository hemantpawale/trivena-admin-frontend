import React, { useState, useEffect } from 'react';
import {
  Building2,
  Palette,
  Users,
  Shield,
  Lock,
  Eye,
  EyeOff,
  Database,
  Plus,
  Trash2,
  Download,
  Upload,
  CheckCircle,
  AlertCircle,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { formatMoney } from '../lib/formatters';
import { ExpenseItem } from '../types';

type SettingsTab = 'profile' | 'branding' | 'users' | 'security' | 'data';

interface TrivenaUser {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Manager' | 'Staff' | 'Viewer';
  status: 'Active' | 'Inactive';
}

export const Settings: React.FC = () => {
  const {
    products,
    sellingRecords,
    expenseRecords,
    invoices,
    defaultExpenseHeads,
    updateDefaultExpenseHeads,
    exportBackupData,
    restoreBackupData,
  } = useData();
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  // 1. Business Profile State
  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('trivena_business_profile');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      businessName: 'House of Trivena',
      phone: '+91 8806263490',
      email: 'houseoftrivena@gmail.com',
      instagram: 'house_of_trivena',
    };
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem('trivena_business_profile', JSON.stringify(profile));
      success('Business profile saved successfully.');
    } catch (err: any) {
      error(`Failed to save profile: ${err.message}`);
    }
  };

  // 2. Branding & Theme State
  const [branding, setBranding] = useState(() => {
    try {
      const saved = localStorage.getItem('trivena_branding');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      primary: '#560110',
      accent: '#c99b45',
      appearance: 'light',
      logo: '/trivena-logo.jpg',
    };
  });

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) {
        setBranding((prev: typeof branding) => ({
          ...prev,
          logo: ev.target!.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBranding = () => {
    try {
      localStorage.setItem('trivena_branding', JSON.stringify(branding));
      success('Branding & theme settings saved.');
    } catch (err: any) {
      error(`Failed to save branding: ${err.message}`);
    }
  };

  const handleResetBranding = () => {
    const defaults = {
      primary: '#560110',
      accent: '#c99b45',
      appearance: 'light',
      logo: '/trivena-logo.jpg',
    };
    setBranding(defaults);
    localStorage.setItem('trivena_branding', JSON.stringify(defaults));
    success('Branding reset to default Trivena palette.');
  };

  // 3. Users & Roles State
  const [usersList, setUsersList] = useState<TrivenaUser[]>(() => {
    try {
      const saved = localStorage.getItem('trivena_users');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'owner_1',
        name: 'Trivena Admin',
        email: 'houseoftrivena@gmail.com',
        role: 'Owner',
        status: 'Active',
      },
    ];
  });

  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<'Admin' | 'Manager' | 'Staff' | 'Viewer'>('Staff');

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !/^\S+@\S+\.\S+$/.test(newUserEmail.trim())) {
      error('Please enter a full name and valid email address.');
      return;
    }
    if (usersList.some((u) => u.email.toLowerCase() === newUserEmail.trim().toLowerCase())) {
      error('This email is already listed.');
      return;
    }

    const updated: TrivenaUser[] = [
      ...usersList,
      {
        id: `user_${Date.now()}`,
        name: newUserName.trim(),
        email: newUserEmail.trim(),
        role: newUserRole,
        status: 'Active',
      },
    ];
    setUsersList(updated);
    localStorage.setItem('trivena_users', JSON.stringify(updated));
    setNewUserName('');
    setNewUserEmail('');
    setShowAddUser(false);
    success('User record added.');
  };

  const handleChangeRole = (index: number, newRole: TrivenaUser['role']) => {
    const updated = [...usersList];
    updated[index].role = newRole;
    setUsersList(updated);
    localStorage.setItem('trivena_users', JSON.stringify(updated));
    success(`Role updated for ${updated[index].name}.`);
  };

  const handleRemoveUser = (index: number) => {
    if (usersList[index].role === 'Owner') {
      error('Cannot remove primary owner.');
      return;
    }
    const updated = usersList.filter((_, i) => i !== index);
    setUsersList(updated);
    localStorage.setItem('trivena_users', JSON.stringify(updated));
    success('User removed.');
  };

  // 4. Security State
  const [security, setSecurity] = useState(() => {
    try {
      const saved = localStorage.getItem('trivena_security');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      confirmDelete: true,
      sessionLock: false,
      loginAlerts: true,
    };
  });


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

  const handleSaveSecurity = () => {
    try {
      localStorage.setItem('trivena_security', JSON.stringify(security));
      success('Security preferences saved.');
    } catch (err: any) {
      error(`Failed to save security settings: ${err.message}`);
    }
  };

  // 5. Data & Backup + Expense Defaults State
  const [expenses, setExpenses] = useState<ExpenseItem[]>(defaultExpenseHeads);

  useEffect(() => {
    setExpenses(defaultExpenseHeads);
  }, [defaultExpenseHeads]);

  const totalExpensePerSaree = expenses.reduce((sum, e) => sum + (Number(e.value) || 0), 0);

  const handleExpenseNameChange = (index: number, name: string) => {
    setExpenses((prev) => prev.map((item, i) => (i === index ? { ...item, name } : item)));
  };

  const handleExpenseValueChange = (index: number, valStr: string) => {
    const val = Math.max(0, parseFloat(valStr) || 0);
    setExpenses((prev) => prev.map((item, i) => (i === index ? { ...item, value: val } : item)));
  };

  const handleAddExpenseField = () => {
    setExpenses((prev) => [
      ...prev,
      { id: `custom_${Date.now()}`, name: 'New Expense', value: 0 },
    ]);
  };

  const handleRemoveExpenseField = (index: number) => {
    if (expenses.length <= 1) {
      error('At least one expense field is required.');
      return;
    }
    setExpenses((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveExpenseDefaults = async () => {
    const valid = expenses.filter((e) => e.name.trim() !== '');
    if (valid.length === 0) {
      error('Please provide at least one valid expense name.');
      return;
    }
    await updateDefaultExpenseHeads(valid);
    setExpenses(valid);
    success('Purchase expense defaults saved for future imports.');
  };

  const handleExportBackup = () => {
    const jsonStr = exportBackupData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TRIVENA_Full_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    success('Backup downloaded successfully.');
  };

  const handleRestoreBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target?.result as string;
        const ok = restoreBackupData(text);
        if (ok) {
          success('Backup restored successfully!');
        }
      } catch (err: any) {
        error(`Failed to restore backup: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const tabs: { id: SettingsTab; label: string; icon: any }[] = [
    { id: 'profile', label: 'Business profile', icon: Building2 },
    { id: 'branding', label: 'Branding & theme', icon: Palette },
    { id: 'users', label: 'Users & roles', icon: Users },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'data', label: 'Data & backup', icon: Database },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#560110]">
          Settings
        </h1>
        <p className="text-xs sm:text-sm text-[#776b5d] mt-1">
          Business details, people who can sign in, security and data tools.
        </p>
      </div>

      {/* 5-Pill Tabs Bar */}
      <div className="bg-white border border-[#e9e1d5] p-1.5 rounded-2xl flex items-center gap-1.5 flex-wrap shadow-2xs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#c99b45] text-white shadow-xs'
                  : 'bg-transparent text-[#560110] hover:bg-[#faf6ee]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Business Profile */}
      {activeTab === 'profile' && (
        <section className="bg-white border border-[#e9e1d5] rounded-2xl p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl font-serif font-bold text-[#560110] mb-6">
            Business profile
          </h2>

          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-[#776b5d] mb-1.5">
                  Business name
                </label>
                <input
                  type="text"
                  value={profile.businessName}
                  onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                  className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-4 py-3 text-sm font-semibold text-[#30271f] focus:outline-hidden focus:border-[#c99b45] focus:bg-white transition"
                  placeholder="e.g. House of Trivena"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#776b5d] mb-1.5">
                  Phone
                </label>
                <input
                  type="text"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-4 py-3 text-sm font-semibold text-[#30271f] focus:outline-hidden focus:border-[#c99b45] focus:bg-white transition"
                  placeholder="+91 8806263490"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#776b5d] mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-4 py-3 text-sm font-semibold text-[#30271f] focus:outline-hidden focus:border-[#c99b45] focus:bg-white transition"
                  placeholder="houseoftrivena@gmail.com"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#776b5d] mb-1.5">
                  Instagram handle
                </label>
                <input
                  type="text"
                  value={profile.instagram}
                  onChange={(e) => setProfile({ ...profile, instagram: e.target.value })}
                  className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-4 py-3 text-sm font-semibold text-[#30271f] focus:outline-hidden focus:border-[#c99b45] focus:bg-white transition"
                  placeholder="house_of_trivena"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#560110] hover:bg-[#3f000c] text-white font-bold rounded-xl text-sm transition shadow-xs cursor-pointer"
              >
                Save profile
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab 2: Branding & Theme */}
      {activeTab === 'branding' && (
        <section className="bg-white border border-[#e9e1d5] rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="mb-6">
            <h2 className="text-xl font-serif font-bold text-[#560110]">
              Branding & theme
            </h2>
            <p className="text-xs text-[#776b5d] mt-1">
              Customize the visual identity used in this browser workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Primary Brand Color */}
            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1.5">
                Primary brand color
              </label>
              <div className="flex items-center gap-3 bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl p-2">
                <input
                  type="color"
                  value={branding.primary}
                  onChange={(e) => setBranding({ ...branding, primary: e.target.value })}
                  className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0 bg-transparent"
                />
                <input
                  type="text"
                  maxLength={7}
                  value={branding.primary}
                  onChange={(e) => setBranding({ ...branding, primary: e.target.value })}
                  className="w-full bg-transparent border-0 px-2 text-sm font-mono font-bold text-[#30271f] focus:outline-hidden uppercase"
                />
              </div>
            </div>

            {/* Accent Color */}
            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1.5">
                Accent color
              </label>
              <div className="flex items-center gap-3 bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl p-2">
                <input
                  type="color"
                  value={branding.accent}
                  onChange={(e) => setBranding({ ...branding, accent: e.target.value })}
                  className="w-10 h-10 rounded-lg cursor-pointer border-0 p-0 bg-transparent"
                />
                <input
                  type="text"
                  maxLength={7}
                  value={branding.accent}
                  onChange={(e) => setBranding({ ...branding, accent: e.target.value })}
                  className="w-full bg-transparent border-0 px-2 text-sm font-mono font-bold text-[#30271f] focus:outline-hidden uppercase"
                />
              </div>
            </div>

            {/* Appearance */}
            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1.5">
                Appearance
              </label>
              <select
                value={branding.appearance}
                onChange={(e) => setBranding({ ...branding, appearance: e.target.value })}
                className="w-full bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl px-4 py-3 text-sm font-semibold text-[#30271f] focus:outline-hidden focus:border-[#c99b45]"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>

            {/* Business Logo */}
            <div>
              <label className="block text-xs font-bold text-[#776b5d] mb-1.5">
                Business logo
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="block w-full text-xs text-[#776b5d] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#f5eee2] file:text-[#67461e] hover:file:bg-[#eae0d0] cursor-pointer mb-2"
              />
              <div className="h-28 border border-dashed border-[#e5ddd1] rounded-xl bg-[#fdfbf7] flex items-center justify-center overflow-hidden p-2">
                {branding.logo ? (
                  <img
                    src={branding.logo}
                    alt="Business logo preview"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-[#a09485]">Logo preview</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSaveBranding}
              className="px-6 py-2.5 bg-[#560110] hover:bg-[#3f000c] text-white font-bold rounded-xl text-sm transition shadow-xs cursor-pointer"
            >
              Save branding
            </button>
            <button
              type="button"
              onClick={handleResetBranding}
              className="px-5 py-2.5 bg-white border border-[#e5ddd1] hover:bg-[#faf6ee] text-[#560110] font-bold rounded-xl text-sm transition cursor-pointer"
            >
              Reset defaults
            </button>
          </div>
        </section>
      )}

      {/* Tab 3: Users & Roles */}
      {activeTab === 'users' && (
        <section className="bg-white border border-[#e9e1d5] rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-[#f0ebe3] mb-6">
            <div>
              <h2 className="text-xl font-serif font-bold text-[#560110]">
                Users & roles
              </h2>
              <p className="text-xs text-[#776b5d] mt-1">
                Manage workspace user records and their access role.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddUser(!showAddUser)}
              className="px-4 py-2 bg-[#560110] hover:bg-[#3f000c] text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add user</span>
            </button>
          </div>

          {/* Add User Inline Form */}
          {showAddUser && (
            <form
              onSubmit={handleAddUser}
              className="bg-[#fcfaf6] border border-[#eadcc3] rounded-xl p-4 mb-6 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold text-[#776b5d] mb-1">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full bg-white border border-[#e5ddd1] rounded-lg px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[#c99b45]"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold text-[#776b5d] mb-1">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="priya@trivena.com"
                  className="w-full bg-white border border-[#e5ddd1] rounded-lg px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[#c99b45]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-[#776b5d] mb-1">
                  Role
                </label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as any)}
                  className="w-full bg-white border border-[#e5ddd1] rounded-lg px-2 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[#c99b45]"
                >
                  <option value="Admin">Admin</option>
                  <option value="Manager">Manager</option>
                  <option value="Staff">Staff</option>
                  <option value="Viewer">Viewer</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex items-center gap-2">
                <button
                  type="submit"
                  className="w-full py-2 bg-[#560110] text-white text-xs font-bold rounded-lg hover:bg-[#3f000c] transition cursor-pointer"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddUser(false)}
                  className="py-2 px-3 bg-white border border-[#e5ddd1] text-[#776b5d] text-xs font-bold rounded-lg hover:bg-[#faf6ee] transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Users Table */}
          <div className="border border-[#e9e1d5] rounded-xl overflow-x-auto mb-6">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#fcfaf6] border-b border-[#e9e1d5] text-[#776b5d] font-bold">
                  <th className="py-3 px-4">NAME</th>
                  <th className="py-3 px-4">EMAIL</th>
                  <th className="py-3 px-4">ROLE</th>
                  <th className="py-3 px-4">STATUS</th>
                  <th className="py-3 px-4">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ebe3]">
                {usersList.map((user, idx) => (
                  <tr key={user.id} className="hover:bg-[#faf6ee]/50 transition">
                    <td className="py-3.5 px-4 font-bold text-[#30271f]">
                      {user.name}
                    </td>
                    <td className="py-3.5 px-4 text-[#776b5d]">{user.email}</td>
                    <td className="py-3.5 px-4">
                      {user.role === 'Owner' ? (
                        <span className="font-bold text-[#560110]">Owner</span>
                      ) : (
                        <select
                          value={user.role}
                          onChange={(e) => handleChangeRole(idx, e.target.value as any)}
                          className="bg-white border border-[#e5ddd1] rounded-md px-2 py-1 text-xs font-semibold text-[#30271f]"
                        >
                          <option value="Admin">Admin</option>
                          <option value="Manager">Manager</option>
                          <option value="Staff">Staff</option>
                          <option value="Viewer">Viewer</option>
                        </select>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#eaf4ed] text-[#287447]">
                        {user.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {user.role === 'Owner' ? (
                        <span className="text-[#a09485] font-semibold">Primary owner</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRemoveUser(idx)}
                          className="text-[#c93b2b] hover:text-[#8a1f13] font-bold text-xs cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Local storage note */}
          <div className="bg-[#fcfaf6] border border-[#eadcc3] rounded-xl p-4 text-xs text-[#776b5d]">
            This standalone version stores user and role settings locally. It does not create login accounts or enforce server-side permissions. Real multi-user access requires authentication and a cloud backend.
          </div>
        </section>
      )}

      {/* Tab 4: Security */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <section className="bg-white border border-[#e9e1d5] rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="mb-6">
            <h2 className="text-xl font-serif font-bold text-[#560110]">
              Security
            </h2>
            <p className="text-xs text-[#776b5d] mt-1">
              Configure local workspace safety preferences.
            </p>
          </div>

          <div className="space-y-6 mb-8">
            {/* Confirm before delete */}
            <div className="flex items-center justify-between pb-4 border-b border-[#f0ebe3]">
              <div>
                <strong className="block text-sm font-bold text-[#30271f]">
                  Confirm before deleting records
                </strong>
                <p className="text-xs text-[#776b5d] mt-0.5">
                  Ask for confirmation before destructive actions where supported.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={security.confirmDelete}
                  onChange={(e) =>
                    setSecurity({ ...security, confirmDelete: e.target.checked })
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#e5ddd1] peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#560110]"></div>
              </label>
            </div>

            {/* Session lock preference */}
            <div className="flex items-center justify-between pb-4 border-b border-[#f0ebe3]">
              <div>
                <strong className="block text-sm font-bold text-[#30271f]">
                  Session lock preference
                </strong>
                <p className="text-xs text-[#776b5d] mt-0.5">
                  Remember the preference to lock this workspace when you step away. A real lock screen requires authentication.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={security.sessionLock}
                  onChange={(e) =>
                    setSecurity({ ...security, sessionLock: e.target.checked })
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#e5ddd1] peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#560110]"></div>
              </label>
            </div>

            {/* Login alerts */}
            <div className="flex items-center justify-between pb-4 border-b border-[#f0ebe3]">
              <div>
                <strong className="block text-sm font-bold text-[#30271f]">
                  Login activity alerts
                </strong>
                <p className="text-xs text-[#776b5d] mt-0.5">
                  Store the preference for login alerts when authentication is connected.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={security.loginAlerts}
                  onChange={(e) =>
                    setSecurity({ ...security, loginAlerts: e.target.checked })
                  }
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#e5ddd1] peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#560110]"></div>
              </label>
            </div>
          </div>

          <div className="mb-6">
            <button
              type="button"
              onClick={handleSaveSecurity}
              className="px-6 py-2.5 bg-[#560110] hover:bg-[#3f000c] text-white font-bold rounded-xl text-sm transition shadow-xs cursor-pointer"
            >
              Save security settings
            </button>
          </div>

          <div className="bg-[#fcfaf6] border border-[#eadcc3] rounded-xl p-4 text-xs text-[#776b5d]">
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
        </section>
        </div>
      )}

      {/* Tab 5: Data & Backup */}
      {activeTab === 'data' && (
        <div className="space-y-6">
          {/* Backup & Restore Panel */}
          <section className="bg-white border border-[#e9e1d5] rounded-2xl p-6 sm:p-8 shadow-xs">
            <div className="mb-6">
              <h2 className="text-xl font-serif font-bold text-[#560110]">
                Data & backup
              </h2>
              <p className="text-xs text-[#776b5d] mt-1">
                Export a full copy of your records or restore from a previous Trivena backup.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
              {/* Export Backup Card */}
              <div className="bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#560110]/10 text-[#560110] flex items-center justify-center font-bold text-lg mb-3">
                    ↓
                  </div>
                  <h3 className="font-bold text-base text-[#30271f] mb-1">
                    Export backup
                  </h3>
                  <p className="text-xs text-[#776b5d] mb-4">
                    Download products, sales, expenses, invoices, expense settings and Master data as a JSON file.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="w-full py-2.5 bg-[#560110] hover:bg-[#3f000c] text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download backup</span>
                </button>
              </div>

              {/* Restore Backup Card */}
              <div className="bg-[#fdfbf7] border border-[#e5ddd1] rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#c99b45]/15 text-[#8b622a] flex items-center justify-center font-bold text-lg mb-3">
                    ↑
                  </div>
                  <h3 className="font-bold text-base text-[#30271f] mb-1">
                    Restore backup
                  </h3>
                  <p className="text-xs text-[#776b5d] mb-4">
                    Restore records from a Trivena JSON backup. Existing browser records will be replaced.
                  </p>
                </div>
                <label className="w-full py-2.5 bg-white border border-[#e5ddd1] hover:bg-[#faf6ee] text-[#560110] font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs">
                  <Upload className="w-4 h-4" />
                  <span>Choose & restore</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleRestoreBackupFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Current Records Summary */}
            <div className="bg-[#faf6ee] border border-[#eadcc3] rounded-xl p-4 flex items-center justify-between flex-wrap gap-3 text-xs mb-6">
              <span className="font-bold text-[#560110]">Current browser records:</span>
              <div className="flex items-center gap-4 text-[#776b5d] font-semibold">
                <span>Inventory: <strong className="text-[#30271f]">{products.length}</strong></span>
                <span>Sales: <strong className="text-[#30271f]">{sellingRecords.length}</strong></span>
                <span>Expenses: <strong className="text-[#30271f]">{expenseRecords.length}</strong></span>
                <span>Invoices: <strong className="text-[#30271f]">{invoices.length}</strong></span>
              </div>
            </div>

            <div className="bg-[#fcfaf6] border border-[#eadcc3] rounded-xl p-4 text-xs text-[#776b5d]">
              This standalone HTML stores data in this browser's Local Storage. Backups are important. Cloud database and secure user authentication are required for multi-device use.
            </div>
          </section>

          {/* Purchase Expense Defaults Card */}
          <section className="bg-white border border-[#e9e1d5] rounded-2xl p-6 sm:p-8 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-[#f0ebe3] mb-6">
              <div>
                <h2 className="text-xl font-serif font-bold text-[#560110]">
                  Purchase expense defaults
                </h2>
                <p className="text-xs text-[#776b5d] mt-1">
                  These configurable amounts are added to future purchase imports on a per-saree basis.
                </p>
              </div>
              <span className="font-serif font-bold text-lg text-[#560110]">
                {formatMoney(totalExpensePerSaree)} / saree
              </span>
            </div>

            <div className="space-y-3 mb-6">
              {expenses.map((exp, idx) => (
                <div
                  key={exp.id || idx}
                  className="grid grid-cols-12 gap-3 items-end bg-[#fdfbf7] p-3.5 rounded-xl border border-[#f0ebe3]"
                >
                  <div className="col-span-7 sm:col-span-8">
                    <label className="block text-[11px] font-bold text-[#776b5d] mb-1">
                      Expense Name
                    </label>
                    <input
                      type="text"
                      value={exp.name}
                      onChange={(e) => handleExpenseNameChange(idx, e.target.value)}
                      placeholder="e.g. Branding, Packaging"
                      className="w-full bg-white border border-[#e5ddd1] rounded-lg px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[#c99b45]"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-3">
                    <label className="block text-[11px] font-bold text-[#776b5d] mb-1">
                      Amount / Saree (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={exp.value || ''}
                      onChange={(e) => handleExpenseValueChange(idx, e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-white border border-[#e5ddd1] rounded-lg px-3 py-2 text-xs font-semibold text-[#30271f] focus:outline-hidden focus:border-[#c99b45]"
                    />
                  </div>
                  <div className="col-span-1 flex justify-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveExpenseField(idx)}
                      className="p-2 text-[#8b8176] hover:text-[#560110] hover:bg-[#fff7f6] rounded-lg transition cursor-pointer"
                      title="Remove expense"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleAddExpenseField}
                className="px-4 py-2.5 bg-white border border-[#e5ddd1] hover:bg-[#faf6ee] text-[#560110] font-bold rounded-xl text-xs transition cursor-pointer"
              >
                ＋ Add expense field
              </button>
              <button
                type="button"
                onClick={handleSaveExpenseDefaults}
                className="px-5 py-2.5 bg-[#560110] hover:bg-[#3f000c] text-white font-bold rounded-xl text-xs transition shadow-xs cursor-pointer"
              >
                Save expense settings
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
