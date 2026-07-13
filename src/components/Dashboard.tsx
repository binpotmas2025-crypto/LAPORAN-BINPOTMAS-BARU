import React from 'react';
import { UserProfile, UserRole, ActivitySchedule, ActivityReport, TargetLocation } from '../types';
import { ClipboardList, Calendar, Users, Building2, CheckCircle2, AlertCircle, Award, Target, ChevronRight, FileSpreadsheet, FolderOpen, ExternalLink, Database } from 'lucide-react';
import { getSpreadsheetId } from '../utils/localDB';

interface DashboardProps {
  currentUserProfile: UserProfile | null;
  schedules: ActivitySchedule[];
  reports: ActivityReport[];
  targets: TargetLocation[];
  allUsers: UserProfile[];
}

export const Dashboard: React.FC<DashboardProps> = ({
  currentUserProfile,
  schedules,
  reports,
  targets,
  allUsers,
}) => {
  if (!currentUserProfile) return null;

  const role = currentUserProfile.role;
  const myName = currentUserProfile.name;
  const myPokjaId = currentUserProfile.pokjaId;

  // Filter targets, schedules, and reports based on active role
  const getDampinganTargets = () => {
    if (role === UserRole.PHK) {
      return targets.filter((t) => t.phkName === myName);
    } else if (role === UserRole.KHK) {
      return targets.filter((t) => t.khkName === myName);
    }
    return targets;
  };

  const getSchedules = () => {
    if (role === UserRole.PHK) {
      return schedules.filter((s) => s.phkName === myName);
    } else if (role === UserRole.KHK) {
      return schedules.filter((s) => s.khkName === myName);
    }
    return schedules;
  };

  const getReports = () => {
    if (role === UserRole.PHK) {
      return reports.filter((r) => r.phkName === myName);
    } else if (role === UserRole.KHK) {
      return reports.filter((r) => r.khkName === myName);
    }
    return reports;
  };

  const myTargets = getDampinganTargets();
  const mySchedulesList = getSchedules();
  const myReportsList = getReports();

  // Stats computation
  const totalSchedules = mySchedulesList.length;
  const approvedSchedules = mySchedulesList.filter((s) => s.status === 'Approved').length;
  const pendingSchedules = mySchedulesList.filter((s) => s.status === 'Pending').length;

  const totalReports = myReportsList.length;
  const approvedReports = myReportsList.filter((r) => r.status === 'Approved').length;
  const pendingReports = myReportsList.filter((r) => r.status === 'Pending').length;

  // Coverage statistics: targets that have had at least one approved report
  const getTargetCoverage = (specificTargets: TargetLocation[], specificReports: ActivityReport[]) => {
    const reportedTargetNames = new Set(
      specificReports
        .filter((r) => r.status === 'Approved')
        .map((r) => r.targetName.toLowerCase().trim())
    );

    const total = specificTargets.length;
    const coveredTargets = specificTargets.filter((t) =>
      reportedTargetNames.has(t.name.toLowerCase().trim())
    );
    const coveredCount = coveredTargets.length;
    const percentage = total > 0 ? Math.round((coveredCount / total) * 100) : 0;

    return { total, coveredCount, percentage, coveredTargets };
  };

  const myCoverage = getTargetCoverage(myTargets, myReportsList);

  // Divide into Kampungs vs Sekolahs
  const myKampungTargets = myTargets.filter((t) => t.type === 'Kampung');
  const mySekolahTargets = myTargets.filter((t) => t.type === 'Sekolah');
  const kampungCoverage = getTargetCoverage(myKampungTargets, myReportsList);
  const sekolahCoverage = getTargetCoverage(mySekolahTargets, myReportsList);

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* 1. Welcome Header Card */}
      <div className="relative bg-slate-900 rounded-3xl p-6 md:p-8 text-white border border-slate-800 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_120%,rgba(59,130,246,0.1),transparent_50%)]" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-blue-400 font-extrabold px-3 py-1 bg-blue-500/10 rounded-full border border-blue-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
              {role === UserRole.FASILITATOR ? 'FASILITATOR PEMERINTAHAN' : role}
            </span>
            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              Selamat Datang, {myName}!
            </h2>
            <p className="text-xs md:text-sm text-slate-400 font-medium leading-relaxed">
              {role === UserRole.PHK && `Mendampingi ${myTargets.length} tempat (${myKampungTargets.length} Kampung & ${mySekolahTargets.length} Sekolah) di bawah bimbingan KHK ${currentUserProfile.khkName}.`}
              {role === UserRole.KHK && `Mengoordinasikan Kelompok Kerja (Pokja) Panca Tertib Yogyakarta dengan ${allUsers.filter(u => u.role === UserRole.PHK && u.pokjaId === myPokjaId).length} personel Pelaksana (PHK).`}
              {(role === UserRole.FASILITATOR || role === UserRole.ADMIN) && `Pusat Pemantauan, Evaluasi, dan Penilaian Kinerja Gerakan BERKAT & BERKAH seluruh wilayah Yogyakarta.`}
            </p>
          </div>

          <div className="bg-slate-850/80 backdrop-blur-md p-4 rounded-2xl border border-slate-700/50 text-center min-w-[150px] shadow-lg">
            <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Tanggal Hari Ini</p>
            <p className="text-base font-extrabold mt-1 text-blue-400 font-mono">12 Juli 2026</p>
            <span className="inline-flex items-center gap-1 text-[9px] text-emerald-400 font-bold mt-1">
              <span className="w-1 h-1 rounded-full bg-emerald-400"></span>
              Sistem Aktif
            </span>
          </div>

        </div>
      </div>

      {/* 2. STATS OVERVIEW SECTION */}
      {(role === UserRole.PHK || role === UserRole.KHK) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card 1: Laporan Diajukan */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex items-center justify-between">
            <div className="space-y-1.5">
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Laporan Diajukan</p>
              <p className="text-3xl font-black text-slate-900 tracking-tight">{totalReports}</p>
              <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {pendingReports} Menunggu KHK
              </span>
            </div>
            <div className="p-3.5 bg-blue-50 text-blue-600 rounded-xl">
              <ClipboardList className="w-6 h-6" />
            </div>
          </div>

          {/* Card 2: Laporan Disetujui */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex items-center justify-between">
            <div className="space-y-1.5">
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Laporan Disetujui KHK</p>
              <p className="text-3xl font-black text-slate-900 tracking-tight">{approvedReports}</p>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> {totalReports > 0 ? Math.round((approvedReports / totalReports) * 100) : 0}% Penyelesaian
              </span>
            </div>
            <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>

          {/* Card 3: Jadwal Rencana */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex items-center justify-between">
            <div className="space-y-1.5">
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Rencana Agenda Jadwal</p>
              <p className="text-3xl font-black text-slate-900 tracking-tight">{totalSchedules}</p>
              <span className="inline-flex items-center gap-1 text-[11px] text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                <Calendar className="w-3.5 h-3.5 shrink-0" /> {pendingSchedules} Menunggu Verifikasi
              </span>
            </div>
            <div className="p-3.5 bg-blue-50/70 text-blue-600 rounded-xl">
              <Calendar className="w-6 h-6" />
            </div>
          </div>

        </div>
      )}

      {/* 3. DETAILED PERFORMANCE DIAGRAMS & SEBARAN */}
      {(role === UserRole.PHK || role === UserRole.KHK) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left: Coverage Indicator (circular progress ring) */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs lg:col-span-1 flex flex-col justify-between">
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm tracking-tight border-b pb-3 border-slate-100">
                Cakupan Binaan Aktif
              </h3>
              
              <div className="flex flex-col items-center justify-center py-6">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="72"
                      cy="72"
                      r="60"
                      className="stroke-slate-100"
                      strokeWidth="11"
                      fill="transparent"
                    />
                    <circle
                      cx="72"
                      cy="72"
                      r="60"
                      className="stroke-blue-600 transition-all duration-700 ease-out"
                      strokeWidth="11"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 60}
                      strokeDashoffset={2 * Math.PI * 60 * (1 - myCoverage.percentage / 100)}
                    />
                  </svg>
                  <div className="absolute text-center">
                    <span className="text-3xl font-black text-slate-900 tracking-tight">{myCoverage.percentage}%</span>
                    <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Tingkat Sebaran</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500 font-semibold text-center mt-6 max-w-[200px] leading-relaxed">
                  <span className="font-black text-slate-900">{myCoverage.coveredCount}</span> dari <span className="font-black text-slate-900">{myCoverage.total}</span> lokasi binaan anda memiliki kegiatan terlaporkan.
                </p>
              </div>
            </div>

            {/* Sub progress items (Kampung vs Sekolah) */}
            <div className="space-y-4 pt-3 border-t border-slate-50">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-600 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span>
                    Kampung Dampingan ({kampungCoverage.coveredCount}/{kampungCoverage.total})
                  </span>
                  <span className="text-slate-900 font-extrabold">{kampungCoverage.percentage}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-500 h-full rounded-full transition-all duration-500" style={{ width: `${kampungCoverage.percentage}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-600 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                    Sekolah Dampingan ({sekolahCoverage.coveredCount}/{sekolahCoverage.total})
                  </span>
                  <span className="text-slate-900 font-extrabold">{sekolahCoverage.percentage}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: `${sekolahCoverage.percentage}%` }}></div>
                </div>
              </div>
            </div>

          </div>

          {/* Right: Location targets scrollable state */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs lg:col-span-2 flex flex-col h-[400px]">
            <div className="flex justify-between items-center border-b pb-3 border-slate-100 shrink-0">
              <h3 className="font-extrabold text-slate-900 text-sm tracking-tight">
                Status Wilayah Pendampingan
              </h3>
              <span className="text-[10px] text-blue-600 font-extrabold bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
                BERKAT & BERKAH
              </span>
            </div>

            <div className="overflow-y-auto flex-1 divide-y divide-slate-100 pr-1 mt-2 scrollbar-thin">
              {myTargets.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
                  <Building2 className="w-8 h-8 opacity-30" />
                  <p className="text-xs font-semibold">Belum ada lokasi dampingan terdaftar.</p>
                </div>
              ) : (
                myTargets.map((target) => {
                  const hasApprovedReport = reports.some(
                    (r) => r.targetName.toLowerCase().trim() === target.name.toLowerCase().trim() && r.status === 'Approved'
                  );
                  return (
                    <div key={target.id} className="py-3 flex items-center justify-between text-xs hover:bg-slate-50/50 px-2 rounded-xl transition-all">
                      <div className="min-w-0 flex-1 pr-4">
                        <p className="font-bold text-slate-900 truncate">{target.name}</p>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5 font-semibold">
                          <span className={`px-1.5 py-0.2 rounded font-extrabold uppercase ${target.type === 'Kampung' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                            {target.type}
                          </span>
                          {role === UserRole.KHK && (
                            <>
                              <span>|</span>
                              <span className="truncate">Pelaksana: {target.phkName}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0">
                        {hasApprovedReport ? (
                          <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-full font-black text-[10px] uppercase tracking-wider inline-flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            Terlaporkan
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-slate-50 border border-slate-100 text-slate-400 rounded-full font-extrabold text-[10px] uppercase tracking-wider inline-flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                            Belum Lapor
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>
      )}

      {/* 4. KHK SPECIFIC PHK BREAKDOWN */}
      {role === UserRole.KHK && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
          <div>
            <h3 className="font-extrabold text-slate-900 text-sm tracking-tight">
              Cakupan Wilayah Pelaksana (PHK) di Kelompok Kerja Anda
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium">Pemantauan khusus terhadap coverage area di bawah koordinasi Pokja Anda.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {allUsers
              .filter((u) => u.role === UserRole.PHK && u.pokjaId === myPokjaId)
              .map((phk) => {
                const phkTargets = targets.filter((t) => t.phkName === phk.name);
                const phkReports = reports.filter((r) => r.phkName === phk.name);
                const phkCoverage = getTargetCoverage(phkTargets, phkReports);
                return (
                  <div key={phk.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-black text-slate-800 text-xs tracking-tight">{phk.name}</h4>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Pelaksana Humas Ketertiban</p>
                      </div>
                      <span className="text-xs font-black text-blue-600 font-mono bg-blue-50 px-2 py-0.5 rounded border border-blue-100">{phkCoverage.percentage}%</span>
                    </div>
                    
                    <div className="space-y-1.5">
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-blue-500 h-full rounded-full transition-all duration-500" style={{ width: `${phkCoverage.percentage}%` }}></div>
                      </div>
                      <p className="text-[10px] text-slate-500 font-bold flex justify-between">
                        <span>Cakupan Lokasi:</span>
                        <span className="text-slate-700">{phkCoverage.coveredCount} / {phkCoverage.total} Tempat</span>
                      </p>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}


      {/* 5. FASILITATOR & ADMIN DASHBOARD VIEW */}
      {(role === UserRole.FASILITATOR || role === UserRole.ADMIN) && (
        <div className="space-y-8 animate-fade-in">
          
          {/* Grid row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Stat 1 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex items-center justify-between">
              <div className="space-y-1.5">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Total Laporan Masuk</p>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{reports.length}</p>
                <span className="inline-flex text-[10px] text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                  {reports.filter((r) => r.status === 'Pending').length} Menunggu Persetujuan
                </span>
              </div>
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <ClipboardList className="w-5.5 h-5.5" />
              </div>
            </div>

            {/* Stat 2 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex items-center justify-between">
              <div className="space-y-1.5">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Laporan Disetujui (KHK)</p>
                <p className="text-2xl font-black text-slate-900 tracking-tight">
                  {reports.filter((r) => r.status === 'Approved').length}
                </p>
                <span className="inline-flex text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                  Selesai Terverifikasi KHK
                </span>
              </div>
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle2 className="w-5.5 h-5.5" />
              </div>
            </div>

            {/* Stat 3 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex items-center justify-between">
              <div className="space-y-1.5">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Total Agenda Rencana</p>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{schedules.length}</p>
                <span className="inline-flex text-[10px] text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                  {schedules.filter((s) => s.status === 'Pending').length} Pending Verifikasi
                </span>
              </div>
              <div className="p-3 bg-blue-50/70 text-blue-600 rounded-xl">
                <Calendar className="w-5.5 h-5.5" />
              </div>
            </div>

            {/* Stat 4 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex items-center justify-between">
              <div className="space-y-1.5">
                <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Total Wilayah Binaan</p>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{targets.length}</p>
                <span className="inline-flex text-[10px] text-slate-500 font-bold bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                  {targets.filter(t => t.type === 'Kampung').length} Kampung | {targets.filter(t => t.type === 'Sekolah').length} Sekolah
                </span>
              </div>
              <div className="p-3 bg-slate-100 text-slate-600 rounded-xl">
                <Building2 className="w-5.5 h-5.5" />
              </div>
            </div>

          </div>

          {/* Google Workspace Quick Links Section */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm tracking-tight flex items-center gap-2">
                  <Database className="w-5 h-5 text-blue-500 shrink-0" />
                  Akses Cepat Google Workspace (Cloud Storage)
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5 font-semibold">
                  Akses langsung basis data Spreadsheet dan folder penyimpanan berkas lampiran laporan di Google Drive Anda.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto shrink-0">
                <a
                  href={
                    getSpreadsheetId()
                      ? `https://docs.google.com/spreadsheets/d/${getSpreadsheetId()}/edit`
                      : 'https://docs.google.com/spreadsheets'
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-md shadow-emerald-600/10 transition-all hover:-translate-y-0.5 active:translate-y-0"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span>Buka Google Sheet</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
                <a
                  href="https://drive.google.com/drive/search?q=Database%20Panca%20Tertib"
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl shadow-md shadow-blue-600/10 transition-all hover:-translate-y-0.5 active:translate-y-0"
                >
                  <FolderOpen className="w-4 h-4 shrink-0" />
                  <span>Buka Google Drive</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
              </div>
            </div>
          </div>

          {/* Detailed analysis breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Pokja performance table */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col">
              <div className="flex justify-between items-center border-b pb-4 border-slate-100 mb-4 shrink-0">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm tracking-tight">
                    Kinerja Laporan & Sebaran Pokja KHK
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-semibold">Tingkat coverage dan persetujuan laporan di level koordinator.</p>
                </div>
                <span className="text-[9px] bg-blue-50 text-blue-600 border border-blue-100 font-extrabold uppercase px-2 py-0.5 rounded tracking-wider">
                  Tingkat Pokja
                </span>
              </div>

              <div className="space-y-4 overflow-y-auto flex-1 max-h-[400px] pr-1">
                {allUsers
                  .filter((u) => u.role === UserRole.KHK)
                  .map((khk) => {
                    const khkTargets = targets.filter((t) => t.khkName === khk.name);
                    const khkReports = reports.filter((r) => r.khkName === khk.name);
                    const coverage = getTargetCoverage(khkTargets, khkReports);
                    const approvedCount = khkReports.filter((r) => r.status === 'Approved').length;

                    return (
                      <div key={khk.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/50 space-y-3 hover:bg-slate-50/80 transition-all">
                        <div className="flex justify-between items-center text-xs">
                          <div>
                            <span className="font-black text-slate-800 tracking-tight">{khk.name}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5 font-semibold">Koordinator Kelompok Kerja</span>
                          </div>
                          <div className="text-right">
                            <span className="font-extrabold text-emerald-600 font-mono text-xs">{approvedCount} Laporan</span>
                            <span className="text-[9px] text-slate-400 block font-bold uppercase tracking-widest mt-0.5 font-mono">Cakupan: {coverage.percentage}%</span>
                          </div>
                        </div>
                        
                        <div className="space-y-1.5">
                          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div className="bg-blue-600 h-full rounded-full transition-all duration-500" style={{ width: `${coverage.percentage}%` }}></div>
                          </div>
                          <div className="flex justify-between text-[10px] text-slate-400 font-bold">
                            <span>{coverage.coveredCount} dari {coverage.total} lokasi dampingan</span>
                            <span>{khkReports.length} laporan diajukan</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Leaderboard PHK Coverage ranking */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col h-[480px]">
              <div className="flex justify-between items-center border-b pb-4 border-slate-100 mb-4 shrink-0">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm tracking-tight">
                    Peringkat Cakupan Wilayah Pelaksana (PHK)
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-semibold">Leaderboard keaktifan pelaporan lokasi dampingan oleh PHK.</p>
                </div>
                <span className="text-[9px] bg-amber-50 text-amber-700 border border-amber-100 font-extrabold uppercase px-2 py-0.5 rounded tracking-wider">
                  Tingkat Pelaksana
                </span>
              </div>

              <div className="overflow-y-auto flex-1 divide-y divide-slate-150 pr-1 scrollbar-thin">
                {allUsers
                  .filter((u) => u.role === UserRole.PHK)
                  .map((phk) => {
                    const phkTargets = targets.filter((t) => t.phkName === phk.name);
                    const phkReports = reports.filter((r) => r.phkName === phk.name);
                    const coverage = getTargetCoverage(phkTargets, phkReports);
                    return { phk, coverage };
                  })
                  .sort((a, b) => b.coverage.percentage - a.coverage.percentage)
                  .map(({ phk, coverage }, idx) => (
                    <div key={phk.id} className="py-3 flex items-center justify-between text-xs hover:bg-slate-50/50 px-2 rounded-xl transition-all">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        
                        {/* Rank Badge */}
                        <div className={`w-6 h-6 rounded-full font-black text-[11px] flex items-center justify-center shrink-0 border ${
                          idx === 0 ? 'bg-amber-100 text-amber-800 border-amber-200' :
                          idx === 1 ? 'bg-slate-100 text-slate-800 border-slate-200' :
                          idx === 2 ? 'bg-orange-50 text-orange-800 border-orange-100' :
                          'bg-slate-50 text-slate-500 border-slate-150'
                        }`}>
                          {idx + 1}
                        </div>

                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{phk.name}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5 font-semibold">
                            KHK Pokja: {phk.khkName?.split(' ')[0]} | Dampingan: {coverage.total}
                          </p>
                        </div>

                      </div>

                      <div className="text-right flex items-center gap-4 shrink-0">
                        <div className="w-24 text-right hidden sm:block">
                          <div className="text-slate-900 font-black font-mono">{coverage.percentage}%</div>
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                            <div className="bg-blue-600 h-full rounded-full" style={{ width: `${coverage.percentage}%` }}></div>
                          </div>
                        </div>
                        <span className="px-2 py-1 bg-slate-50 border border-slate-200/60 text-slate-600 rounded-lg font-black font-mono text-[10px]">
                          {coverage.coveredCount}/{coverage.total}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};
