import React from 'react';
import { User } from 'firebase/auth';
import { UserProfile, UserRole } from '../types';
import { googleSignIn, logout } from '../utils/auth';
import { Shield, RefreshCw, LogOut, CheckCircle2, Database, Menu } from 'lucide-react';

interface HeaderProps {
  user: User | null;
  currentUserProfile: UserProfile | null;
  allUsers: UserProfile[];
  onUserProfileChange: (profile: UserProfile) => void;
  onLoginSuccess: (user: User, token: string) => void;
  onLogoutSuccess: () => void;
  isSyncing: boolean;
  sheetsConnected: boolean;
  onSyncTrigger: () => void;
  activeTab: 'dashboard' | 'schedules' | 'reports' | 'admin';
  onMobileMenuToggle?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  currentUserProfile,
  allUsers,
  onUserProfileChange,
  onLoginSuccess,
  onLogoutSuccess,
  isSyncing,
  sheetsConnected,
  onSyncTrigger,
  activeTab,
  onMobileMenuToggle,
}) => {
  const handleLogin = async () => {
    try {
      const result = await googleSignIn();
      if (result) {
        onLoginSuccess(result.user, result.accessToken);
      }
    } catch (err) {
      console.error('Sign in failed:', err);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      onLogoutSuccess();
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  };

  const getScreenTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Dasbor Pemantauan';
      case 'schedules':
        return 'Rencana Jadwal Kegiatan';
      case 'reports':
        return 'Laporan Kegiatan Lapangan';
      case 'admin':
        return 'Pusat Kendali Data';
      default:
        return 'Sistem Panca Tertib';
    }
  };

  // Group users by role for the simulation selector
  const admins = allUsers.filter((u) => u.role === UserRole.ADMIN);
  const fasilitators = allUsers.filter((u) => u.role === UserRole.FASILITATOR);
  const khks = allUsers.filter((u) => u.role === UserRole.KHK);
  const phks = allUsers.filter((u) => u.role === UserRole.PHK);

  return (
    <header className="bg-white border-b border-slate-200 h-16 flex items-center shrink-0 sticky top-0 z-40 px-4 md:px-8 shadow-xs">
      <div className="w-full flex items-center justify-between gap-4">
        
        {/* Left: Mobile trigger & Page Title */}
        <div className="flex items-center gap-3">
          <button 
            onClick={onMobileMenuToggle}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg md:hidden transition"
            title="Menu Utama"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div>
            <h2 className="text-sm md:text-base font-extrabold text-slate-900 tracking-tight">
              {getScreenTitle()}
            </h2>
            <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5 font-semibold uppercase tracking-wider">
              <span>Satpol PP</span>
              <span className="w-1 h-1 rounded-full bg-slate-300"></span>
              <span>BERKAT & BERKAH</span>
              <span className="w-1 h-1 rounded-full bg-slate-300"></span>
              <span className="text-blue-600">Yogyakarta</span>
            </div>
          </div>
        </div>

        {/* Right Actions & Switches */}
        <div className="flex items-center gap-2 md:gap-3">
          
          {/* Connection Indicator */}
          {user ? (
            <div className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-full pl-2.5 pr-1 py-1 text-[11px] font-semibold text-slate-600 transition-colors">
              <Database className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              {sheetsConnected ? (
                <span className="text-emerald-600 flex items-center gap-1">
                  Google Sheets Aktif
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                </span>
              ) : (
                <span className="text-amber-600">Terhubung</span>
              )}
              <button
                onClick={onSyncTrigger}
                disabled={isSyncing}
                title="Sinkronisasi Data"
                className={`p-1 hover:bg-slate-200 rounded-full transition-colors ${
                  isSyncing ? 'animate-spin text-blue-500' : 'text-slate-400 hover:text-slate-700'
                }`}
                id="sync-button"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Offline Lokal</span>
            </div>
          )}

          {/* Google Auth Button */}
          {!user ? (
            <button
              onClick={handleLogin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-bold rounded-lg transition-all"
              id="google-login-btn"
            >
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-3.5 h-3.5 shrink-0">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
              <span className="hidden lg:inline">Hubungkan Google</span>
              <span className="lg:hidden">Google</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-slate-400 font-mono hidden md:inline max-w-[120px] truncate">
                {user.email}
              </span>
              <button
                onClick={handleLogout}
                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition"
                title="Putuskan Google"
                id="google-logout-btn"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Simulated Active Role Select */}
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-0.5">
            <label htmlFor="role-select" className="hidden lg:inline-block text-[9px] uppercase tracking-wider text-slate-400 px-1 font-bold">
              Simulasi:
            </label>
            <select
              id="role-select"
              value={currentUserProfile?.id || ''}
              onChange={(e) => {
                const selected = allUsers.find((u) => u.id === e.target.value);
                if (selected) onUserProfileChange(selected);
              }}
              className="bg-transparent border-none text-slate-700 font-bold text-[11px] px-1 py-1 pr-6 focus:ring-0 focus:outline-none cursor-pointer"
            >
              <optgroup label="Administrator (Butuh Password)">
                {admins.map((u) => (
                  <option key={u.id} value={u.id}>
                    🔑 {u.name} (Admin)
                  </option>
                ))}
              </optgroup>
              <optgroup label="Fasilitator Pemerintahan (Butuh Password)">
                {fasilitators.map((u) => (
                  <option key={u.id} value={u.id}>
                    🔑 {u.name} (Fasilitator)
                  </option>
                ))}
              </optgroup>
              <optgroup label="Koordinator (KHK)">
                {khks.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} (KHK - {u.name.split(' ')[0]})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Pelaksana (PHK)">
                {phks.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} (PHK - {u.name.split(' ')[0]})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

        </div>
      </div>
    </header>
  );
};
