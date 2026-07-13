import React, { useState } from 'react';
import { UserProfile, UserRole, ActivitySchedule, ACTIVITY_TYPES, TargetLocation } from '../types';
import { Calendar, Plus, Check, Edit, Trash, Share2, AlertCircle, Clock, Send, MapPin, Tag, MessageSquare } from 'lucide-react';

interface SchedulesProps {
  currentUserProfile: UserProfile | null;
  schedules: ActivitySchedule[];
  targets: TargetLocation[];
  allUsers: UserProfile[];
  onAddSchedule: (schedule: ActivitySchedule) => void;
  onUpdateSchedule: (schedule: ActivitySchedule) => void;
  onDeleteSchedule: (id: string) => void;
}

export const Schedules: React.FC<SchedulesProps> = ({
  currentUserProfile,
  schedules,
  targets,
  allUsers,
  onAddSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ActivitySchedule | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [activityType, setActivityType] = useState(ACTIVITY_TYPES[0]);
  const [targetType, setTargetType] = useState<'Kampung' | 'Sekolah'>('Kampung');
  const [targetName, setTargetName] = useState('');
  const [notes, setNotes] = useState('');

  // Filtering State for view
  const [timeFilter, setTimeFilter] = useState<'all' | 'day' | 'week' | 'month'>('all');

  if (!currentUserProfile) return null;

  const role = currentUserProfile.role;
  const myName = currentUserProfile.name;
  const myPokjaId = currentUserProfile.pokjaId;

  // Filter available targets for the form based on active user
  const getAvailableTargets = () => {
    if (role === UserRole.PHK) {
      return targets.filter((t) => t.phkName === myName && t.type === targetType);
    } else if (role === UserRole.KHK) {
      return targets.filter((t) => t.khkName === myName && t.type === targetType);
    }
    return targets.filter((t) => t.type === targetType);
  };

  const availableTargetsForForm = getAvailableTargets();

  // Helper to filter schedule lists based on user role
  const getMySchedules = () => {
    if (role === UserRole.PHK) {
      return schedules.filter((s) => s.phkName === myName);
    } else if (role === UserRole.KHK) {
      return schedules.filter((s) => s.khkName === myName);
    }
    return schedules;
  };

  const mySchedules = getMySchedules();

  // Filter schedules based on time (Day / Week / Month)
  const getFilteredSchedulesByTime = (list: ActivitySchedule[]) => {
    const todayStr = '2026-07-12'; // Base reference date from system local time
    const today = new Date(todayStr);

    return list.filter((s) => {
      if (timeFilter === 'all') return true;

      const itemDate = new Date(s.date);
      const diffTime = itemDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (timeFilter === 'day') {
        return s.date === todayStr;
      } else if (timeFilter === 'week') {
        return diffDays >= 0 && diffDays <= 7;
      } else if (timeFilter === 'month') {
        return itemDate.getMonth() === today.getMonth() && itemDate.getFullYear() === today.getFullYear();
      }
      return true;
    });
  };

  const pendingList = mySchedules.filter((s) => s.status === 'Pending');
  const approvedList = getFilteredSchedulesByTime(mySchedules.filter((s) => s.status === 'Approved'));

  // Submit Handler (Create/Edit)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !date || !targetName) {
      alert('Semua kolom bertanda bintang (*) harus diisi!');
      return;
    }

    if (editingSchedule) {
      const updated: ActivitySchedule = {
        ...editingSchedule,
        title,
        date,
        activityType,
        targetType,
        targetName,
        notes,
      };
      onUpdateSchedule(updated);
      setEditingSchedule(null);
    } else {
      let khk = currentUserProfile.khkName || '';
      let phk = myName;

      if (role === UserRole.ADMIN || role === UserRole.FASILITATOR) {
        const matchingTarget = targets.find((t) => t.name === targetName);
        if (matchingTarget) {
          khk = matchingTarget.khkName;
          phk = matchingTarget.phkName;
        } else {
          khk = 'Brian Milano Sabrina';
          phk = 'Eti Pujiastuti';
        }
      } else if (role === UserRole.KHK) {
        khk = myName;
        const matchingTarget = targets.find((t) => t.name === targetName);
        phk = matchingTarget ? matchingTarget.phkName : 'Eti Pujiastuti';
      }

      const newSchedule: ActivitySchedule = {
        id: `sch_${Date.now()}`,
        phkName: phk,
        khkName: khk,
        title,
        date,
        activityType,
        targetType,
        targetName,
        status: (role === UserRole.ADMIN || role === UserRole.FASILITATOR || role === UserRole.KHK) ? 'Approved' : 'Pending',
        notes,
        createdAt: new Date().toISOString().split('T')[0],
      };
      onAddSchedule(newSchedule);
      setIsAdding(false);
    }

    setTitle('');
    setDate('');
    setNotes('');
  };

  const handleStartEdit = (s: ActivitySchedule) => {
    setEditingSchedule(s);
    setTitle(s.title);
    setDate(s.date);
    setActivityType(s.activityType);
    setTargetType(s.targetType);
    setTargetName(s.targetName);
    setNotes(s.notes);
    setIsAdding(true);
  };

  const handleApprove = (s: ActivitySchedule) => {
    const updated: ActivitySchedule = {
      ...s,
      status: 'Approved',
    };
    onUpdateSchedule(updated);
  };

  const handleShareToWhatsApp = () => {
    if (approvedList.length === 0) {
      alert('Tidak ada jadwal kegiatan yang disetujui untuk dikirim!');
      return;
    }

    let filterText = 'Semua';
    if (timeFilter === 'day') filterText = 'Hari ini (12 Juli 2026)';
    if (timeFilter === 'week') filterText = 'Minggu ini';
    if (timeFilter === 'month') filterText = 'Bulan ini (Juli 2026)';

    let text = `*JADWAL KEGIATAN GERAKAN PANCA TERTIB SATPOL PP*\n`;
    text += `*Unit Kerja:* Pokja ${currentUserProfile.name}\n`;
    text += `*Periode:* ${filterText}\n`;
    text += `--------------------------------------------------\n\n`;

    approvedList.forEach((s, idx) => {
      text += `${idx + 1}. *[${s.activityType}]*\n`;
      text += `   📅 Tanggal: ${s.date}\n`;
      text += `   📍 Lokasi: ${s.targetName} (${s.targetType})\n`;
      text += `   👤 Pelaksana: ${s.phkName}\n`;
      if (s.notes) text += `   📝 Catatan: ${s.notes}\n`;
      text += `\n`;
    });

    text += `_Dikirim otomatis dari Sistem Manajemen Panca Tertib Satpol PP Yogyakarta._`;

    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Page header with actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Rencana Jadwal Kegiatan</h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Kelola, verifikasi, dan pantau seluruh rancangan jadwal kunjungan lapangan BERKAT & BERKAH.
          </p>
        </div>

        {role === UserRole.PHK || role === UserRole.KHK || role === UserRole.ADMIN || role === UserRole.FASILITATOR ? (
          <button
            onClick={() => {
              setEditingSchedule(null);
              setIsAdding(!isAdding);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm shrink-0"
            id="add-schedule-btn"
          >
            {isAdding ? 'Sembunyikan Formulir' : 'Buat Rencana Jadwal'}
            <Plus className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      {/* Expandable Creation/Edit Form Area */}
      {isAdding && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-md animate-slide-down">
          <h3 className="font-extrabold text-slate-900 text-sm mb-4 pb-3 border-b border-slate-100 flex items-center gap-2">
            <Calendar className="w-4.5 h-4.5 text-blue-600" />
            {editingSchedule ? 'Edit Rencana Jadwal' : 'Rancang Agenda Kegiatan Baru'}
          </h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            
            {/* Title */}
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="sch-title" className="text-xs font-extrabold text-slate-700 block">
                Judul Agenda Kegiatan *
              </label>
              <input
                id="sch-title"
                type="text"
                placeholder="Contoh: Sosialisasi Tertib Kos-Kosan atau Sambang Sekolah Dasar"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-xs px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/10 transition-all placeholder:text-slate-400"
                required
              />
            </div>

            {/* Jenis Kegiatan */}
            <div className="space-y-1.5">
              <label htmlFor="sch-type" className="text-xs font-extrabold text-slate-700 block">
                Jenis Kegiatan Panca Tertib *
              </label>
              <select
                id="sch-type"
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer bg-white"
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Tanggal */}
            <div className="space-y-1.5">
              <label htmlFor="sch-date" className="text-xs font-extrabold text-slate-700 block">
                Tanggal Rencana Pelaksanaan *
              </label>
              <input
                id="sch-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full text-xs px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 transition-all"
                required
              />
            </div>

            {/* Tipe Target */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700 block">
                Tipe Wilayah Pendampingan *
              </label>
              <div className="flex gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="targetType"
                    checked={targetType === 'Kampung'}
                    onChange={() => {
                      setTargetType('Kampung');
                      setTargetName('');
                    }}
                    className="text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  Kampung (BERKAT)
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="targetType"
                    checked={targetType === 'Sekolah'}
                    onChange={() => {
                      setTargetType('Sekolah');
                      setTargetName('');
                    }}
                    className="text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  Sekolah (BERKAH)
                </label>
              </div>
            </div>

            {/* Nama Target */}
            <div className="space-y-1.5">
              <label htmlFor="sch-target-name" className="text-xs font-extrabold text-slate-700 block">
                Pilih Nama Lokasi *
              </label>
              <select
                id="sch-target-name"
                value={targetName}
                onChange={(e) => setTargetName(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer bg-white"
                required
              >
                <option value="">-- Pilih Lokasi --</option>
                {availableTargetsForForm.map((t) => (
                  <option key={t.id} value={t.name}>{t.name}</option>
                ))}
              </select>
              {availableTargetsForForm.length === 0 && (
                <p className="text-[10px] text-amber-600 font-extrabold mt-1">
                  * Tidak ada lokasi {targetType} binaan terdaftar untuk simulasi anda.
                </p>
              )}
            </div>

            {/* Catatan */}
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="sch-notes" className="text-xs font-extrabold text-slate-700 block">
                Rincian atau Catatan Rencana Kegiatan
              </label>
              <textarea
                id="sch-notes"
                placeholder="Rincian koordinasi, sasaran, atau agenda spesifik..."
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full text-xs px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 transition-all placeholder:text-slate-400"
              />
            </div>

            {/* Action buttons */}
            <div className="md:col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingSchedule(null);
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
              >
                {editingSchedule ? 'Simpan Perubahan' : 'Ajukan Agenda'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 1. SCHEDULES WAITING VERIFICATION (Pending verification lists) */}
      {pendingList.length > 0 && (
        <div className="bg-amber-500/[0.03] rounded-2xl border border-amber-500/20 p-6 space-y-4">
          <h3 className="font-extrabold text-amber-800 text-sm flex items-center gap-2">
            <Clock className="w-4.5 h-4.5 text-amber-500" />
            Menunggu Verifikasi Koordinator (KHK) ({pendingList.length} Jadwal)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pendingList.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-xs space-y-4 flex flex-col justify-between">
                
                <div className="space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-[9px] uppercase font-black tracking-widest px-2.5 py-0.5 bg-amber-50 text-amber-700 rounded-md border border-amber-100/60">
                      {s.activityType}
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold font-mono flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Pending
                    </span>
                  </div>
                  <h4 className="font-extrabold text-slate-800 text-sm leading-tight">{s.title}</h4>
                  
                  <div className="text-xs text-slate-500 space-y-2 font-medium">
                    <p className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-slate-400" /> Rencana: <span className="text-slate-800 font-bold">{s.date}</span></p>
                    <p className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" /> Lokasi: <span className="text-slate-800 font-bold">{s.targetName} ({s.targetType})</span></p>
                    <p className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5 text-slate-400" /> Pengaju: <span className="text-slate-800 font-bold">{s.phkName}</span></p>
                    {s.notes && <p className="text-slate-400 italic bg-slate-50 p-2.5 rounded-lg border border-slate-100/70 text-[11px] leading-relaxed flex items-start gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" /> "{s.notes}"</p>}
                  </div>
                </div>

                {/* Operational Actions */}
                <div className="flex justify-end gap-2 pt-3.5 border-t border-slate-100 mt-2 shrink-0">
                  {role === UserRole.PHK && (
                    <>
                      <button
                        onClick={() => handleStartEdit(s)}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 rounded-lg text-xs font-bold transition"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Hapus rencana jadwal ini?')) onDeleteSchedule(s.id);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 rounded-lg text-xs font-bold transition"
                      >
                        <Trash className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </>
                  )}

                  {(role === UserRole.KHK || role === UserRole.ADMIN || role === UserRole.FASILITATOR) && (
                    <>
                      {/* Premium styled Verification/Approve button as per theme rules */}
                      <button
                        onClick={() => handleApprove(s)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 bg-[#dcfce7] hover:bg-[#bbf7d0] text-[#166534] rounded-lg text-xs font-extrabold transition shadow-xs border border-[#bbf7d0]"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3px]" />
                        Verifikasi & Setujui
                      </button>
                      <button
                        onClick={() => handleStartEdit(s)}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Hapus rencana jadwal ini?')) onDeleteSchedule(s.id);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-rose-50 text-rose-600 rounded-lg text-xs font-bold transition"
                      >
                        <Trash className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </>
                  )}
                </div>

              </div>
            ))}
          </div>
        </div>
      )}


      {/* 2. VERIFIED SCHEDULES LIST */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xs">
        
        {/* Subheader table list */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4 border-slate-100 shrink-0">
          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
            <Check className="w-4.5 h-4.5 text-emerald-500 stroke-[3px]" />
            Jadwal Rencana Kegiatan Terverifikasi
          </h3>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* Filter pills */}
            <div className="flex bg-slate-100 rounded-xl p-1 text-xs shrink-0 border border-slate-200/40">
              <button
                onClick={() => setTimeFilter('all')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${timeFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Semua
              </button>
              <button
                onClick={() => setTimeFilter('day')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${timeFilter === 'day' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Hari Ini
              </button>
              <button
                onClick={() => setTimeFilter('week')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${timeFilter === 'week' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Minggu Ini
              </button>
              <button
                onClick={() => setTimeFilter('month')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${timeFilter === 'month' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Bulan Ini
              </button>
            </div>

            {/* WA Sharing button */}
            {(role === UserRole.KHK || role === UserRole.ADMIN || role === UserRole.FASILITATOR) && (
              <button
                onClick={handleShareToWhatsApp}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-extrabold transition shadow-xs"
                title="Kirim seluruh jadwal terverifikasi ke grup WhatsApp Pokja"
                id="share-whatsapp-btn"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Bagikan WA Pokja</span>
              </button>
            )}
          </div>
        </div>

        {approvedList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-2">
            <Calendar className="w-12 h-12 opacity-30" />
            <p className="text-xs font-semibold">Tidak ada jadwal rencana kegiatan terverifikasi untuk periode ini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-200/50">
                  <th className="py-3.5 px-4 rounded-l-xl">Kegiatan / Agenda</th>
                  <th className="py-3.5 px-4">Tanggal Pelaksanaan</th>
                  <th className="py-3.5 px-4">Lokasi Binaan</th>
                  <th className="py-3.5 px-4">Pelaksana PHK</th>
                  {(role === UserRole.ADMIN || role === UserRole.FASILITATOR) && <th className="py-3.5 px-4">Koordinator KHK</th>}
                  <th className="py-3.5 px-4">Status</th>
                  {(role === UserRole.ADMIN || role === UserRole.FASILITATOR) && <th className="py-3.5 px-4 text-right rounded-r-xl">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {approvedList.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-4 font-medium">
                      <span className="font-extrabold text-slate-900 block leading-snug">{s.title}</span>
                      <span className="text-[10px] text-slate-400 font-mono mt-1 inline-block bg-slate-100 px-2 py-0.5 rounded">
                        {s.activityType}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-slate-600">{s.date}</td>
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-800 block">{s.targetName}</span>
                      <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">{s.targetType}</span>
                    </td>
                    <td className="py-4 px-4 font-bold text-slate-700">{s.phkName}</td>
                    {(role === UserRole.ADMIN || role === UserRole.FASILITATOR) && (
                      <td className="py-4 px-4 text-slate-500 font-medium">{s.khkName}</td>
                    )}
                    <td className="py-4 px-4">
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full font-black text-[10px] uppercase tracking-wider">
                        Terverifikasi
                      </span>
                    </td>
                    {(role === UserRole.ADMIN || role === UserRole.FASILITATOR) && (
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={() => {
                            if (window.confirm('Hapus jadwal kegiatan terverifikasi ini?')) onDeleteSchedule(s.id);
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Hapus Jadwal"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};
