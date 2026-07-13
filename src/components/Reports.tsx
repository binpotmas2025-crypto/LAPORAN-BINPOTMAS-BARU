import React, { useState, useRef } from 'react';
import { UserProfile, UserRole, ActivityReport, ActivitySchedule, ACTIVITY_TYPES, TargetLocation } from '../types';
import { uploadFileToDrive } from '../utils/googleWorkspace';
import { getAccessToken } from '../utils/auth';
import { FileText, Plus, Check, Star, Trash, Edit, Upload, Eye, ExternalLink, AlertTriangle, ShieldCheck, HelpCircle } from 'lucide-react';

interface ReportsProps {
  currentUserProfile: UserProfile | null;
  reports: ActivityReport[];
  schedules: ActivitySchedule[];
  targets: TargetLocation[];
  onAddReport: (report: ActivityReport) => void;
  onUpdateReport: (report: ActivityReport) => void;
  onDeleteReport: (id: string) => void;
}

export const Reports: React.FC<ReportsProps> = ({
  currentUserProfile,
  reports,
  schedules,
  targets,
  onAddReport,
  onUpdateReport,
  onDeleteReport,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingReport, setEditingReport] = useState<ActivityReport | null>(null);
  const [gradingReport, setGradingReport] = useState<ActivityReport | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [activityType, setActivityType] = useState(ACTIVITY_TYPES[0]);
  const [targetType, setTargetType] = useState<'Kampung' | 'Sekolah'>('Kampung');
  const [targetName, setTargetName] = useState('');
  const [notes, setNotes] = useState('');
  const [scheduleId, setScheduleId] = useState('');

  // File Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Grading State
  const [score, setScore] = useState<number>(85);

  if (!currentUserProfile) return null;

  const role = currentUserProfile.role;
  const myName = currentUserProfile.name;
  const myPokjaId = currentUserProfile.pokjaId;

  // Filter available targets based on role
  const getAvailableTargets = () => {
    if (role === UserRole.PHK) {
      return targets.filter((t) => t.phkName === myName && t.type === targetType);
    } else if (role === UserRole.KHK) {
      return targets.filter((t) => t.khkName === myName && t.type === targetType);
    }
    return targets.filter((t) => t.type === targetType);
  };

  const availableTargetsForForm = getAvailableTargets();

  // Filter schedules that the active PHK has approved so they can build a report on top of it
  const getMyApprovedSchedules = () => {
    if (role === UserRole.PHK) {
      return schedules.filter((s) => s.phkName === myName && s.status === 'Approved');
    }
    return schedules.filter((s) => s.status === 'Approved');
  };

  const approvedSchedulesForForm = getMyApprovedSchedules();

  // Filter reports lists based on user role
  const getMyReports = () => {
    if (role === UserRole.PHK) {
      return reports.filter((r) => r.phkName === myName);
    } else if (role === UserRole.KHK) {
      return reports.filter((r) => r.khkName === myName);
    }
    return reports;
  };

  const myReports = getMyReports();

  const pendingList = myReports.filter((r) => r.status === 'Pending');
  const approvedList = myReports.filter((r) => r.status === 'Approved');

  // File Validation & Setup
  const validateAndSetFile = (file: File) => {
    const validTypes = ['.pdf', '.doc', '.docx'];
    const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

    if (!validTypes.includes(fileExt)) {
      alert('Tipe file tidak valid! Harap unggah file Word (.doc, .docx) atau PDF (.pdf).');
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  // Drag and Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = () => {
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      validateAndSetFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  // Pre-fill fields if report is linked to an existing schedule
  const handleScheduleChange = (id: string) => {
    setScheduleId(id);
    const selectedSch = schedules.find((s) => s.id === id);
    if (selectedSch) {
      setTitle(`Laporan: ${selectedSch.title}`);
      setDate(selectedSch.date);
      setActivityType(selectedSch.activityType);
      setTargetType(selectedSch.targetType);
      setTargetName(selectedSch.targetName);
    }
  };

  // Submit Handler (Create/Edit)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !date || !targetName) {
      alert('Semua kolom bertanda bintang (*) harus diisi!');
      return;
    }

    if (!editingReport && !selectedFile) {
      alert('Anda harus memilih file laporan (Word/PDF) untuk diunggah!');
      return;
    }

    setIsUploading(true);

    try {
      let fileId: string | undefined = editingReport?.fileId;
      let fileUrl: string | undefined = editingReport?.fileUrl;
      let fileName: string = editingReport?.fileName || '';

      // Upload file to Google Drive if connected and a new file is chosen
      const token = await getAccessToken();
      if (selectedFile) {
        fileName = selectedFile.name;
        if (token) {
          console.log('Mengunggah file ke Google Drive...');
          const uploadResult = await uploadFileToDrive(token, selectedFile);
          fileId = uploadResult.fileId;
          fileUrl = uploadResult.fileUrl;
        } else {
          // Local/Simulated upload fallback
          fileId = `local_file_${Date.now()}`;
          fileUrl = '#local-fallback-preview';
          console.log('Berjalan dalam mode lokal: file disimpan sebagai pointer lokal.');
        }
      }

      if (editingReport) {
        const updated: ActivityReport = {
          ...editingReport,
          title,
          date,
          activityType,
          targetType,
          targetName,
          notes,
          scheduleId: scheduleId || undefined,
          fileName,
          fileId,
          fileUrl,
        };
        onUpdateReport(updated);
        setEditingReport(null);
      } else {
        // Find corresponding KHK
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

        const newReport: ActivityReport = {
          id: `rep_${Date.now()}`,
          scheduleId: scheduleId || undefined,
          phkName: phk,
          khkName: khk,
          title,
          date,
          activityType,
          targetType,
          targetName,
          status: (role === UserRole.ADMIN || role === UserRole.FASILITATOR) ? 'Approved' : 'Pending',
          notes,
          fileName,
          fileId,
          fileUrl,
          createdAt: new Date().toISOString().split('T')[0],
        };
        onAddReport(newReport);
        setIsAdding(false);
      }

      // Reset state
      setTitle('');
      setDate('');
      setNotes('');
      setScheduleId('');
      setSelectedFile(null);
    } catch (err: any) {
      alert(`Terjadi kesalahan saat menyimpan laporan: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  // Start Editing Report
  const handleStartEdit = (r: ActivityReport) => {
    setEditingReport(r);
    setTitle(r.title);
    setDate(r.date);
    setActivityType(r.activityType);
    setTargetType(r.targetType);
    setTargetName(r.targetName);
    setNotes(r.notes);
    setScheduleId(r.scheduleId || '');
    setIsAdding(true);
  };

  // KHK approves report
  const handleApprove = (r: ActivityReport) => {
    const updated: ActivityReport = {
      ...r,
      status: 'Approved',
    };
    onUpdateReport(updated);
  };

  // Fasilitator grades report
  const handleGradeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingReport) return;

    const updated: ActivityReport = {
      ...gradingReport,
      score,
    };
    onUpdateReport(updated);
    setGradingReport(null);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">Laporan Kegiatan</h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Dokumentasikan, unggah, dan berikan penilaian kinerja kunjungan lapangan BERKAT & BERKAH.
          </p>
        </div>

        {/* Add report button */}
        {role === UserRole.PHK || role === UserRole.KHK || role === UserRole.ADMIN || role === UserRole.FASILITATOR ? (
          <button
            onClick={() => {
              setEditingReport(null);
              setGradingReport(null);
              setIsAdding(!isAdding);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm shrink-0"
            id="add-report-btn"
          >
            {isAdding ? 'Sembunyikan Form' : 'Unggah Laporan Baru'}
            <Plus className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      {/* Upload/Add Report Form Drawer */}
      {isAdding && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-md animate-slide-down">
          <h3 className="font-extrabold text-slate-900 text-sm mb-4 pb-3 border-b border-slate-100 flex items-center gap-2">
            <Upload className="w-4.5 h-4.5 text-blue-600" />
            {editingReport ? 'Edit Laporan Kegiatan' : 'Dokumentasikan Hasil Lapangan'}
          </h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            
            {/* Link to Approved Schedule (Optional but convenient) */}
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="rep-schedule" className="text-xs font-extrabold text-slate-700 block">
                Hubungkan dengan Rencana Jadwal Terverifikasi (Opsional)
              </label>
              <select
                id="rep-schedule"
                value={scheduleId}
                onChange={(e) => handleScheduleChange(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer bg-white"
              >
                <option value="">-- Buat Laporan Independen (Tanpa Jadwal) --</option>
                {approvedSchedulesForForm.map((s) => (
                  <option key={s.id} value={s.id}>
                    📅 [{s.date}] {s.targetName} - {s.title} ({s.activityType})
                  </option>
                ))}
              </select>
            </div>

            {/* Judul Laporan */}
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="rep-title" className="text-xs font-extrabold text-slate-700 block">
                Judul Laporan Kegiatan *
              </label>
              <input
                id="rep-title"
                type="text"
                placeholder="Contoh: Laporan Kunjungan Sambang dan Edukasi Keamanan Sekolah"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-xs px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
                required
              />
            </div>

            {/* Jenis Kegiatan */}
            <div className="space-y-1.5">
              <label htmlFor="rep-type" className="text-xs font-extrabold text-slate-700 block">
                Jenis Kegiatan Panca Tertib *
              </label>
              <select
                id="rep-type"
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer bg-white"
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Tanggal Pelaksanaan */}
            <div className="space-y-1.5">
              <label htmlFor="rep-date" className="text-xs font-extrabold text-slate-700 block">
                Tanggal Pelaksanaan Kegiatan *
              </label>
              <input
                id="rep-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full text-xs px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                required
              />
            </div>

            {/* Tipe Wilayah */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700 block">
                Tipe Wilayah Pendampingan *
              </label>
              <div className="flex gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="repTargetType"
                    checked={targetType === 'Kampung'}
                    onChange={() => {
                      setTargetType('Kampung');
                      setTargetName('');
                    }}
                    className="text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  Kampung Binaan (BERKAT)
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer select-none">
                  <input
                    type="radio"
                    name="repTargetType"
                    checked={targetType === 'Sekolah'}
                    onChange={() => {
                      setTargetType('Sekolah');
                      setTargetName('');
                    }}
                    className="text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  Sekolah Binaan (BERKAH)
                </label>
              </div>
            </div>

            {/* Nama Tempat */}
            <div className="space-y-1.5">
              <label htmlFor="rep-target-name" className="text-xs font-extrabold text-slate-700 block">
                Pilih Nama Lokasi *
              </label>
              <select
                id="rep-target-name"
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

            {/* Drag and Drop File Upload Area */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-extrabold text-slate-700 block">
                Pilih File Dokumen Laporan (Word/PDF) *
              </label>
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-3 ${
                  isDraggingOver 
                    ? 'border-blue-500 bg-blue-50/20' 
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100/40 hover:border-blue-400'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx"
                  className="hidden"
                  id="report-file-input"
                />
                <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs">
                  <Upload className={`w-6 h-6 ${isDraggingOver ? 'text-blue-500' : 'text-slate-400'}`} />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700">
                    {selectedFile ? `File Terpilih: ${selectedFile.name}` : 'Seret & Letakkan file laporan di sini atau Klik untuk memilih'}
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Mendukung berkas Word (.doc, .docx) atau PDF (.pdf) hingga 10MB.
                  </p>
                </div>
              </div>
              {editingReport && !selectedFile && (
                <p className="text-[10px] text-slate-400 italic mt-1">
                  * Biarkan kosong jika tidak ingin mengubah berkas laporan ({editingReport.fileName}).
                </p>
              )}
            </div>

            {/* Catatan Laporan */}
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="rep-notes" className="text-xs font-extrabold text-slate-700 block">
                Ringkasan Hasil Kunjungan Lapangan
              </label>
              <textarea
                id="rep-notes"
                placeholder="Rincian ringkas koordinasi lapangan, temuan, jumlah pelanggaran, atau kendala..."
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full text-xs px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 placeholder:text-slate-400"
              />
            </div>

            {/* Actions */}
            <div className="md:col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingReport(null);
                  setSelectedFile(null);
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                disabled={isUploading}
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-2"
                disabled={isUploading}
                id="submit-report-form"
              >
                {isUploading ? 'Sedang Mengunggah...' : editingReport ? 'Simpan Perubahan' : 'Kirim Laporan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Review/Grade Modal */}
      {gradingReport && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-md animate-slide-down space-y-5 max-w-xl mx-auto">
          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2 border-b pb-3 border-slate-100 shrink-0">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            Evaluasi & Penilaian Kinerja Laporan Kegiatan
          </h3>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 text-xs text-slate-600 space-y-2 font-medium">
            <p>📋 <span className="font-bold text-slate-800">Laporan:</span> {gradingReport.title}</p>
            <p>👤 <span className="font-bold text-slate-800">Pelaksana (PHK):</span> {gradingReport.phkName}</p>
            <p>📍 <span className="font-bold text-slate-800">Lokasi Binaan:</span> {gradingReport.targetName}</p>
            {gradingReport.notes && <p>📝 <span className="font-bold text-slate-800">Catatan Lapangan:</span> "{gradingReport.notes}"</p>}
          </div>
          <form onSubmit={handleGradeSubmit} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="grade-score" className="text-xs font-extrabold text-slate-700 flex justify-between">
                <span>Nilai Kinerja Evaluator (0 - 100)</span>
                <span className="text-blue-600 font-extrabold">{score} / 100</span>
              </label>
              <input
                id="grade-score"
                type="range"
                min="0"
                max="100"
                value={score}
                onChange={(e) => setScore(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer h-2 bg-slate-100 rounded-lg appearance-none"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-black uppercase tracking-wider">
                <span className="text-rose-500">Kurang (0)</span>
                <span className="text-amber-500">Cukup (75)</span>
                <span className="text-emerald-500">Sangat Baik (100)</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setGradingReport(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
              >
                Simpan Penilaian
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 1. REPORTS WAITING APPROVAL FROM KHK */}
      {pendingList.length > 0 && (
        <div className="bg-amber-500/[0.03] rounded-2xl border border-amber-500/20 p-6 space-y-4 animate-fade-in">
          <h3 className="font-extrabold text-amber-800 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4.5 h-4.5 text-amber-500" />
            Menunggu Verifikasi & Persetujuan KHK ({pendingList.length} Laporan)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pendingList.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl p-5 border border-slate-200/60 shadow-xs space-y-4 flex flex-col justify-between">
                
                <div className="space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-[9px] uppercase font-black tracking-widest px-2.5 py-0.5 bg-amber-50 text-amber-700 rounded-md border border-amber-100/60">
                      {r.activityType}
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold font-mono">{r.date}</span>
                  </div>
                  <h4 className="font-extrabold text-slate-800 text-sm leading-tight">{r.title}</h4>
                  
                  <div className="text-xs text-slate-500 space-y-1.5 font-medium">
                    <p>📍 Lokasi: <span className="font-bold text-slate-800">{r.targetName} ({r.targetType})</span></p>
                    <p>👤 Pelaksana: <span className="font-bold text-slate-800">{r.phkName}</span></p>
                    {r.notes && <p className="text-slate-400 italic bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-[11px] mt-1">"{r.notes}"</p>}
                  </div>
                </div>

                {/* File Attachment Pill */}
                <div className="flex items-center justify-between p-2.5 bg-blue-50/40 rounded-xl border border-blue-100/50 text-xs mt-2">
                  <div className="flex items-center gap-2 text-blue-600 truncate mr-2 font-bold text-[11px]">
                    <FileText className="w-4 h-4 shrink-0 text-blue-500" />
                    <span className="truncate">{r.fileName}</span>
                  </div>
                  {r.fileUrl && r.fileUrl !== '#local-fallback-preview' ? (
                    <a
                      href={r.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] text-blue-600 hover:text-blue-800 font-black uppercase tracking-wider"
                    >
                      Buka Drive <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[9px] bg-slate-100 text-slate-400 border border-slate-200/50 px-1.5 py-0.5 rounded font-bold uppercase">Lokal</span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 mt-2 shrink-0">
                  {role === UserRole.PHK && (
                    <>
                      <button
                        onClick={() => handleStartEdit(r)}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Hapus laporan ini?')) onDeleteReport(r.id);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-rose-50 text-rose-600 rounded-lg text-xs font-bold transition"
                      >
                        <Trash className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </>
                  )}

                  {(role === UserRole.KHK || role === UserRole.ADMIN || role === UserRole.FASILITATOR) && (
                    <>
                      {/* Premium emerald-styled verify button as requested in design instructions */}
                      <button
                        onClick={() => handleApprove(r)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 bg-[#dcfce7] hover:bg-[#bbf7d0] text-[#166534] rounded-lg text-xs font-extrabold transition shadow-xs border border-[#bbf7d0]"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3px]" />
                        Setujui Laporan
                      </button>
                      <button
                        onClick={() => handleStartEdit(r)}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Hapus laporan ini?')) onDeleteReport(r.id);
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


      {/* 2. APPROVED/VERIFIED REPORTS LIST */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xs">
        <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2 border-b pb-4 border-slate-100 shrink-0">
          <ShieldCheck className="w-4.5 h-4.5 text-emerald-500" />
          Laporan Kegiatan Terverifikasi & Siap Dinilai
        </h3>

        {approvedList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-2">
            <FileText className="w-12 h-12 opacity-30" />
            <p className="text-xs font-semibold">Belum ada laporan yang disetujui oleh Koordinator KHK.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-200/50">
                  <th className="py-3.5 px-4 rounded-l-xl">Laporan Kegiatan</th>
                  <th className="py-3.5 px-4">Tanggal / Lokasi</th>
                  <th className="py-3.5 px-4">Pelaksana (PHK)</th>
                  <th className="py-3.5 px-4">Berkas Laporan</th>
                  <th className="py-3.5 px-4">Evaluasi / Kinerja</th>
                  <th className="py-3.5 px-4 text-right rounded-r-xl">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {approvedList.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                    
                    <td className="py-4 px-4 font-medium">
                      <span className="font-extrabold text-slate-900 block leading-snug">{r.title}</span>
                      <span className="text-[10px] text-slate-400 font-mono mt-1 inline-block bg-slate-100 px-2 py-0.5 rounded">
                        {r.activityType}
                      </span>
                    </td>
                    
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-800 block font-mono">{r.date}</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{r.targetName} ({r.targetType})</span>
                    </td>
                    
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-700 block">{r.phkName}</span>
                      <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">KHK: {r.khkName}</span>
                    </td>
                    
                    <td className="py-4 px-4">
                      {r.fileUrl && r.fileUrl !== '#local-fallback-preview' ? (
                        <a
                          href={r.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold"
                        >
                          <FileText className="w-4 h-4 text-blue-500" />
                          <span>Lihat File</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <div className="flex items-center gap-1 text-slate-400 italic">
                          <FileText className="w-4 h-4 text-slate-300" />
                          <span>Pointer Lokal</span>
                        </div>
                      )}
                    </td>
                    
                    <td className="py-4 px-4">
                      <div className="space-y-1.5">
                        <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-full font-black text-[10px] uppercase tracking-wider inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          KHK Disetujui
                        </span>
                        {r.score !== undefined ? (
                          <div className="flex items-center gap-1 text-[11px] text-amber-600 font-black bg-amber-500/[0.08] px-2 py-0.5 rounded border border-amber-500/15 max-w-max">
                            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
                            <span>Bobot Nilai: {r.score}</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 block font-semibold italic">Menunggu Evaluasi</span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        {/* Fasilitator can evaluate reports */}
                        {(role === UserRole.FASILITATOR || role === UserRole.ADMIN) && (
                          <button
                            onClick={() => {
                              setGradingReport(r);
                              setScore(r.score || 85);
                              setIsAdding(false);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold text-[10px] transition shadow-xs"
                            title="Nilai Kinerja Lapangan"
                          >
                            <Star className="w-3 h-3 text-white fill-white" />
                            <span>Beri Nilai</span>
                          </button>
                        )}

                        {/* Admin or Fasilitator can delete report */}
                        {(role === UserRole.ADMIN || role === UserRole.FASILITATOR) && (
                          <button
                            onClick={() => {
                              if (window.confirm('Hapus laporan kegiatan terverifikasi ini?')) onDeleteReport(r.id);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Hapus Laporan"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>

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
