import React, { useState } from 'react';
import { UserProfile, UserRole } from '../types';
import { ShieldAlert, KeyRound, Eye, EyeOff, X, HelpCircle, CheckCircle2 } from 'lucide-react';

interface CredentialModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetProfile: UserProfile;
  onSuccess: (profile: UserProfile) => void;
}

export const CredentialModal: React.FC<CredentialModalProps> = ({
  isOpen,
  onClose,
  targetProfile,
  onSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [showCredentialsHelp, setShowCredentialsHelp] = useState(true);

  if (!isOpen) return null;

  // Static credentials mapped by role
  const getRequiredCredentials = () => {
    if (targetProfile.role === UserRole.ADMIN) {
      return {
        expectedUser: 'admin',
        expectedPass: 'adminpancatertib',
        roleLabel: 'System Administrator',
        email: 'binpotmas2025@gmail.com'
      };
    } else {
      return {
        expectedUser: 'fasilitator',
        expectedPass: 'fasi2026',
        roleLabel: 'Fasilitator Pemerintahan Utama',
        email: 'pemerintahan@satpolpp.go.id'
      };
    }
  };

  const creds = getRequiredCredentials();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('Username tidak boleh kosong');
      return;
    }
    if (!password.trim()) {
      setError('Password tidak boleh kosong');
      return;
    }

    // Validate case-insensitive username and exact password
    const isUserValid = username.toLowerCase() === creds.expectedUser || username.toLowerCase() === creds.email.toLowerCase();
    const isPassValid = password === creds.expectedPass;

    if (isUserValid && isPassValid) {
      onSuccess(targetProfile);
      setUsername('');
      setPassword('');
      setError('');
      onClose();
    } else {
      setError('Username atau Password yang Anda masukkan salah!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
      <div 
        className="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden transition-all duration-300 transform scale-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/15 text-blue-400 rounded-xl border border-blue-500/20">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm tracking-tight leading-none">Verifikasi Akses Khusus</h3>
              <p className="text-[10px] text-slate-400 font-semibold uppercase mt-1 tracking-wider">
                {creds.roleLabel}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          
          {/* Instructions Box */}
          {showCredentialsHelp && (
            <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-blue-800 inline-flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 shrink-0 text-blue-600" />
                  Informasi Kredensial Akses
                </span>
                <button 
                  onClick={() => setShowCredentialsHelp(false)}
                  className="text-blue-500 hover:text-blue-700 font-extrabold text-[10px] uppercase tracking-wider"
                >
                  Sembunyikan
                </button>
              </div>
              <p className="text-blue-700 font-medium leading-relaxed">
                Silakan gunakan kredensial resmi berikut untuk menguji fitur peran <strong className="font-black">{creds.roleLabel}</strong>:
              </p>
              <div className="grid grid-cols-2 gap-3 bg-white/70 p-3 rounded-lg border border-blue-100/50 font-mono text-[10px] text-slate-700 mt-2">
                <div>
                  <span className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider">Username:</span>
                  <span className="font-bold text-blue-900 select-all">{creds.expectedUser}</span>
                  <span className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider mt-1">Atau Email:</span>
                  <span className="text-slate-600 break-all select-all">{creds.email}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider">Password:</span>
                  <span className="font-bold text-emerald-700 select-all">{creds.expectedPass}</span>
                </div>
              </div>
            </div>
          )}

          {/* Verification Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Username Input */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Username atau Email
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={`Contoh: ${creds.expectedUser}`}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                autoFocus
              />
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 p-0.5 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl font-bold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-black rounded-xl transition-all"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl shadow-md shadow-blue-600/10 transition-all"
              >
                Masuk Peran
              </button>
            </div>

          </form>

        </div>
      </div>
    </div>
  );
};
