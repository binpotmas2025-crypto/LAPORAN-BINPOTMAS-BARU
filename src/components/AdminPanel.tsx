import React, { useState } from 'react';
import { UserProfile, UserRole, TargetLocation } from '../types';
import { MASTER_POKJA_DATA } from '../utils/masterData';
import { Users, Building2, Plus, Trash2, Shield, UserPlus, Check, ChevronRight, HelpCircle } from 'lucide-react';

interface AdminPanelProps {
  currentUserProfile: UserProfile | null;
  allUsers: UserProfile[];
  targets: TargetLocation[];
  onUpdateUsers: (users: UserProfile[]) => void;
  onUpdateTargets: (targets: TargetLocation[]) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  currentUserProfile,
  allUsers,
  targets,
  onUpdateUsers,
  onUpdateTargets,
}) => {
  const [activeTab, setActiveTab] = useState<'users' | 'targets'>('users');

  // Form states for Users
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>(UserRole.PHK);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPokja, setNewUserPokja] = useState('brian');

  // Form states for Targets
  const [newTargetName, setNewTargetName] = useState('');
  const [newTargetType, setNewTargetType] = useState<'Kampung' | 'Sekolah'>('Kampung');
  const [newTargetPhk, setNewTargetPhk] = useState('');

  if (!currentUserProfile) return null;

  const role = currentUserProfile.role;
  const myName = currentUserProfile.name;
  const myPokjaId = currentUserProfile.pokjaId;

  // Filter users that are manageable by current user
  const getManageableUsers = () => {
    if (role === UserRole.KHK) {
      // KHK can only see and manage PHKs within their Pokja
      return allUsers.filter((u) => u.role === UserRole.PHK && u.pokjaId === myPokjaId);
    }
    return allUsers;
  };

  const manageableUsers = getManageableUsers();

  // Filter targets manageable by current user
  const getManageableTargets = () => {
    if (role === UserRole.KHK) {
      return targets.filter((t) => t.khkName === myName);
    }
    return targets;
  };

  const manageableTargets = getManageableTargets();

  // Available PHK select options for target creation
  const getPhkOptions = () => {
    if (role === UserRole.KHK) {
      return allUsers.filter((u) => u.role === UserRole.PHK && u.pokjaId === myPokjaId);
    }
    return allUsers.filter((u) => u.role === UserRole.PHK);
  };

  const phkOptions = getPhkOptions();

  // Handlers
  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail) {
      alert('Mohon isi semua kolom data pengguna!');
      return;
    }

    const emailExists = allUsers.some((u) => u.email.toLowerCase() === newUserEmail.toLowerCase());
    if (emailExists) {
      alert('Email pengguna sudah terdaftar!');
      return;
    }

    let pokjaId: string | undefined = undefined;
    let khkName: string | undefined = undefined;

    if (role === UserRole.KHK) {
      pokjaId = myPokjaId;
      khkName = myName;
    } else if (newUserRole === UserRole.PHK || newUserRole === UserRole.KHK) {
      pokjaId = newUserPokja;
      const pokjaConfig = MASTER_POKJA_DATA.find((p) => p.id === newUserPokja);
      khkName = pokjaConfig ? pokjaConfig.khkName : undefined;
    }

    const newUser: UserProfile = {
      id: `usr_${Date.now()}`,
      name: newUserName,
      role: role === UserRole.KHK ? UserRole.PHK : newUserRole,
      email: newUserEmail,
      pokjaId,
      khkName: role === UserRole.KHK ? myName : khkName,
    };

    onUpdateUsers([...allUsers, newUser]);
    setNewUserName('');
    setNewUserEmail('');
    alert('Pengguna baru berhasil ditambahkan!');
  };

  const handleRemoveUser = (userId: string) => {
    const userToRemove = allUsers.find((u) => u.id === userId);
    if (!userToRemove) return;

    if (userToRemove.email === currentUserProfile.email) {
      alert('Anda tidak dapat menghapus akun Anda sendiri!');
      return;
    }

    if (window.confirm(`Hapus pengguna "${userToRemove.name}" dari sistem?`)) {
      onUpdateUsers(allUsers.filter((u) => u.id !== userId));
    }
  };

  const handleAddTarget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTargetName || !newTargetPhk) {
      alert('Mohon isi semua kolom wilayah dampingan!');
      return;
    }

    const nameExists = targets.some((t) => t.name.toLowerCase() === newTargetName.toLowerCase());
    if (nameExists) {
      alert('Nama tempat dampingan ini sudah terdaftar!');
      return;
    }

    // Find PHK details
    const selectedPhkUser = allUsers.find((u) => u.name === newTargetPhk);
    if (!selectedPhkUser) {
      alert('Pelaksana (PHK) terpilih tidak valid!');
      return;
    }

    const newTarget: TargetLocation = {
      id: `tgt_${Date.now()}`,
      type: newTargetType,
      name: newTargetName,
      phkName: selectedPhkUser.name,
      khkName: selectedPhkUser.khkName || myName,
    };

    onUpdateTargets([...targets, newTarget]);
    setNewTargetName('');
    alert('Wilayah dampingan baru berhasil ditambahkan!');
  };

  const handleRemoveTarget = (id: string) => {
    const targetToRemove = targets.find((t) => t.id === id);
    if (!targetToRemove) return;

    if (window.confirm(`Hapus wilayah dampingan "${targetToRemove.name}"?`)) {
      onUpdateTargets(targets.filter((t) => t.id !== id));
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Pusat Kendali Master Data</h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            {role === UserRole.KHK 
              ? `Manajemen khusus Kelompok Kerja Pokja Humas Ketertiban di bawah pimpinan Anda.` 
              : `Manajemen data personil, akun, serta seluruh wilayah binaan Satpol PP Yogyakarta.`}
          </p>
        </div>

        {/* Navigation tabs */}
        <div className="flex bg-slate-100 rounded-xl p-1 text-xs shrink-0 border border-slate-200/40">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'users' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            Manajemen Personel
          </button>
          <button
            onClick={() => setActiveTab('targets')}
            className={`px-4 py-2 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'targets' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Wilayah Dampingan
          </button>
        </div>
      </div>

      {/* 1. MANAJEMEN PENGGUNA TAB */}
      {activeTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Create User Form */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5 lg:col-span-1 h-fit">
            <h3 className="font-extrabold text-slate-900 text-sm border-b pb-3 border-slate-100 flex items-center gap-2">
              <UserPlus className="w-4.5 h-4.5 text-blue-600" />
              Tambah Personel Baru
            </h3>
            <form onSubmit={handleAddUser} className="space-y-4">
              
              <div className="space-y-1.5">
                <label htmlFor="usr-name" className="text-xs font-extrabold text-slate-700 block">Nama Lengkap *</label>
                <input
                  id="usr-name"
                  type="text"
                  placeholder="Contoh: Heru Prasetyo"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full text-xs px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="usr-email" className="text-xs font-extrabold text-slate-700 block">Email Google *</label>
                <input
                  id="usr-email"
                  type="email"
                  placeholder="Contoh: heru@gmail.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="w-full text-xs px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
                  required
                />
                <span className="text-[10px] text-slate-400 font-medium block mt-1">
                  * Digunakan untuk identitas login di Google Sheets & Drive.
                </span>
              </div>

              {/* Role selection only available for Admin or Gov Facilitator */}
              {role !== UserRole.KHK && (
                <div className="space-y-1.5">
                  <label htmlFor="usr-role" className="text-xs font-extrabold text-slate-700 block">Peran Sistem *</label>
                  <select
                    id="usr-role"
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer bg-white"
                  >
                    <option value={UserRole.PHK}>Pelaksana Humas (PHK)</option>
                    <option value={UserRole.KHK}>Koordinator Humas (KHK)</option>
                    <option value={UserRole.FASILITATOR}>Fasilitator Pemerintahan</option>
                    {role === UserRole.ADMIN && <option value={UserRole.ADMIN}>Administrator</option>}
                  </select>
                </div>
              )}

              {/* Pokja Selection for PHK or KHK (only shown if not KHK adding within their Pokja) */}
              {role !== UserRole.KHK && (newUserRole === UserRole.PHK || newUserRole === UserRole.KHK) && (
                <div className="space-y-1.5">
                  <label htmlFor="usr-pokja" className="text-xs font-extrabold text-slate-700 block">Kelompok Kerja (Pokja) *</label>
                  <select
                    id="usr-pokja"
                    value={newUserPokja}
                    onChange={(e) => setNewUserPokja(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer bg-white"
                  >
                    {MASTER_POKJA_DATA.map((p) => (
                      <option key={p.id} value={p.id}>Pokja {p.khkName.split(' ')[0]} ({p.khkName})</option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm mt-3"
              >
                Simpan Personel
              </button>
            </form>
          </div>

          {/* Users List */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs lg:col-span-2 flex flex-col h-[480px]">
            <h3 className="font-extrabold text-slate-900 text-sm border-b pb-3 border-slate-100 shrink-0">
              Daftar Personel Aktif ({manageableUsers.length} Terdaftar)
            </h3>
            <div className="overflow-y-auto flex-1 divide-y divide-slate-100 pr-1 mt-2 scrollbar-thin">
              {manageableUsers.map((usr) => (
                <div key={usr.id} className="py-3 flex items-center justify-between text-xs hover:bg-slate-50/40 px-2 rounded-xl transition-all">
                  <div className="min-w-0 flex-1 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 truncate">{usr.name}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase shrink-0 border ${
                        usr.role === UserRole.ADMIN ? 'bg-rose-50 text-rose-600 border-rose-100' :
                        usr.role === UserRole.FASILITATOR ? 'bg-sky-50 text-sky-600 border-sky-100' :
                        usr.role === UserRole.KHK ? 'bg-amber-50 text-amber-700 border-amber-150' :
                        'bg-blue-50 text-blue-600 border-blue-150'
                      }`}>
                        {usr.role === UserRole.FASILITATOR ? 'FASILITATOR' : usr.role}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5 truncate">
                      📧 {usr.email} {usr.khkName ? `| KHK Pokja: ${usr.khkName}` : usr.pokjaId ? `| Kode Pokja: ${usr.pokjaId}` : ''}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="shrink-0">
                    <button
                      onClick={() => handleRemoveUser(usr.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="Hapus Personel"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* 2. MANAJEMEN WILAYAH DAMPINGAN TAB */}
      {activeTab === 'targets' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Create Target Form */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5 lg:col-span-1 h-fit">
            <h3 className="font-extrabold text-slate-900 text-sm border-b pb-3 border-slate-100 flex items-center gap-2">
              <Building2 className="w-4.5 h-4.5 text-blue-600" />
              Tambah Lokasi Binaan Baru
            </h3>
            <form onSubmit={handleAddTarget} className="space-y-4">
              
              <div className="space-y-1.5">
                <label htmlFor="tgt-name" className="text-xs font-extrabold text-slate-700 block">Nama Tempat Binaan *</label>
                <input
                  id="tgt-name"
                  type="text"
                  placeholder="Contoh: SD Negeri Pujokusuman 2 atau Kampung Sosromenduran"
                  value={newTargetName}
                  onChange={(e) => setNewTargetName(e.target.value)}
                  className="w-full text-xs px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700 block">Tipe Tempat *</label>
                <div className="flex gap-4 pt-1">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="newTargetType"
                      checked={newTargetType === 'Kampung'}
                      onChange={() => setNewTargetType('Kampung')}
                      className="text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    Kampung (BERKAT)
                  </label>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="newTargetType"
                      checked={newTargetType === 'Sekolah'}
                      onChange={() => setNewTargetType('Sekolah')}
                      className="text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    Sekolah (BERKAH)
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tgt-phk" className="text-xs font-extrabold text-slate-700 block">Pelaksana Pendamping (PHK) *</label>
                <select
                  id="tgt-phk"
                  value={newTargetPhk}
                  onChange={(e) => setNewTargetPhk(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer bg-white"
                  required
                >
                  <option value="">-- Pilih Pendamping --</option>
                  {phkOptions.map((phk) => (
                    <option key={phk.id} value={phk.name}>{phk.name} (Pokja KHK: {phk.khkName?.split(' ')[0]})</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm mt-3"
              >
                Simpan Lokasi Binaan
              </button>
            </form>
          </div>

          {/* Targets List */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs lg:col-span-2 flex flex-col h-[480px]">
            <h3 className="font-extrabold text-slate-900 text-sm border-b pb-3 border-slate-100 shrink-0">
              Daftar Lokasi Binaan Aktif ({manageableTargets.length} Tempat)
            </h3>
            <div className="overflow-y-auto flex-1 divide-y divide-slate-100 pr-1 mt-2 scrollbar-thin">
              {manageableTargets.map((target) => (
                <div key={target.id} className="py-3 flex items-center justify-between text-xs hover:bg-slate-50/40 px-2 rounded-xl transition-all">
                  <div className="min-w-0 flex-1 pr-4">
                    <span className="font-bold text-slate-900">{target.name}</span>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400 font-semibold mt-0.5">
                      <span className={`px-1.5 py-0.2 rounded font-extrabold uppercase ${target.type === 'Kampung' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {target.type}
                      </span>
                      <span>|</span>
                      <span className="truncate">PHK: {target.phkName}</span>
                      <span>|</span>
                      <span className="truncate">KHK: {target.khkName}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="shrink-0">
                    <button
                      onClick={() => handleRemoveTarget(target.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="Hapus Tempat"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
