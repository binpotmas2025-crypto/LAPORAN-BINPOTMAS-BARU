import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { UserProfile, UserRole, ActivitySchedule, ActivityReport, TargetLocation } from './types';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { Schedules } from './components/Schedules';
import { Reports } from './components/Reports';
import { AdminPanel } from './components/AdminPanel';
import { initAuth, setAccessToken } from './utils/auth';
import { findSpreadsheet, createSpreadsheet, initializeSpreadsheetTabs, loadDataFromSheets } from './utils/googleWorkspace';
import {
  getLocalUsers,
  getLocalTargets,
  getLocalSchedules,
  getLocalReports,
  getSpreadsheetId,
  saveSpreadsheetId,
  saveUsers,
  saveTargets,
  saveSchedules,
  saveReports,
  overwriteLocalDBWithCloud,
} from './utils/localDB';
import { LayoutDashboard, CalendarDays, FileCheck, ShieldAlert, Wifi, WifiOff, X, Building2, FileSpreadsheet, FolderOpen, ExternalLink, Lock, Unlock } from 'lucide-react';
import { CredentialModal } from './components/CredentialModal';

export default function App() {
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessTokenState] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [sheetsConnected, setSheetsConnected] = useState(false);

  // DB Data state
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [targets, setTargets] = useState<TargetLocation[]>([]);
  const [schedules, setSchedules] = useState<ActivitySchedule[]>([]);
  const [reports, setReports] = useState<ActivityReport[]>([]);

  // Selected simulated user role
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);

  // Selected view tab
  const [activeTab, setActiveTab] = useState<'dashboard' | 'schedules' | 'reports' | 'admin'>('dashboard');

  // Mobile menu visibility
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Credentials verification states
  const [isCredentialModalOpen, setIsCredentialModalOpen] = useState(false);
  const [pendingProfileToUnlock, setPendingProfileToUnlock] = useState<UserProfile | null>(null);
  const [unlockedUserIds, setUnlockedUserIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('panca_tertib_unlocked_ids') || '[]');
    } catch {
      return [];
    }
  });

  const handleCredentialSuccess = (profile: UserProfile) => {
    const updated = [...unlockedUserIds, profile.id];
    setUnlockedUserIds(updated);
    localStorage.setItem('panca_tertib_unlocked_ids', JSON.stringify(updated));
    setCurrentUserProfile(profile);
    setActiveTab('dashboard');
  };

  // Load initial local storage data
  useEffect(() => {
    const localUsers = getLocalUsers();
    setUsers(localUsers);
    setTargets(getLocalTargets());
    setSchedules(getLocalSchedules());
    setReports(getLocalReports());

    // By default, start with a PHK user (e.g. Eti Pujiastuti) so Admin and Fasilitator are locked
    const defaultPHK = localUsers.find((u) => u.role === UserRole.PHK);
    if (defaultPHK) {
      setCurrentUserProfile(defaultPHK);
    } else {
      const defaultAdmin = localUsers.find((u) => u.role === UserRole.ADMIN);
      if (defaultAdmin) {
        setCurrentUserProfile(defaultAdmin);
      }
    }
  }, []);

  // Initialize Firebase Auth Listener
  useEffect(() => {
    initAuth(
      (firebaseUser, token) => {
        setUser(firebaseUser);
        setAccessTokenState(token);
        setAccessToken(token);
        handleGoogleSheetsConnection(token);
      },
      () => {
        setUser(null);
        setAccessTokenState(null);
        setAccessToken(null);
        setSheetsConnected(false);
      }
    );
  }, []);

  // Auto-sync or create spreadsheet on Google auth
  const handleGoogleSheetsConnection = async (token: string) => {
    setIsSyncing(true);
    try {
      let spreadsheetId = getSpreadsheetId();
      if (!spreadsheetId) {
        console.log('Mencari database Google Sheets yang sudah ada...');
        spreadsheetId = await findSpreadsheet(token);
      }

      if (!spreadsheetId) {
        console.log('Membuat spreadsheet baru di Google Drive...');
        spreadsheetId = await createSpreadsheet(token);
        saveSpreadsheetId(spreadsheetId);
        await initializeSpreadsheetTabs(token, spreadsheetId);

        console.log('Mengunggah data awal ke Google Sheets...');
        const localUsers = getLocalUsers();
        const localTargets = getLocalTargets();
        const localSchedules = getLocalSchedules();
        const localReports = getLocalReports();

        await saveUsers(localUsers, token, spreadsheetId);
        await saveTargets(localTargets, token, spreadsheetId);
        await saveSchedules(localSchedules, token, spreadsheetId);
        await saveReports(localReports, token, spreadsheetId);
      } else {
        console.log('Menghubungkan ke Google Sheets...');
        saveSpreadsheetId(spreadsheetId);
        await initializeSpreadsheetTabs(token, spreadsheetId);

        console.log('Mengambil data terbaru dari Google Sheets...');
        const cloudData = await loadDataFromSheets(token, spreadsheetId);
        if (cloudData) {
          overwriteLocalDBWithCloud(
            cloudData.users,
            cloudData.targets,
            cloudData.schedules,
            cloudData.reports
          );
          setUsers(cloudData.users);
          setTargets(cloudData.targets);
          setSchedules(cloudData.schedules);
          setReports(cloudData.reports);

          if (currentUserProfile) {
            const freshProfile = cloudData.users.find((u) => u.id === currentUserProfile.id || u.email === currentUserProfile.email);
            if (freshProfile) {
              setCurrentUserProfile(freshProfile);
            }
          }
        }
      }
      setSheetsConnected(true);
    } catch (err) {
      console.error('Koneksi Google Sheets gagal:', err);
      alert('Koneksi Google Sheets gagal. Berjalan dalam mode Local-First Offline.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Manual trigger sync
  const triggerManualSync = () => {
    if (accessToken) {
      handleGoogleSheetsConnection(accessToken);
    } else {
      alert('Harap hubungkan akun Google terlebih dahulu!');
    }
  };

  // Google Login callbacks
  const handleLoginSuccess = (firebaseUser: User, token: string) => {
    setUser(firebaseUser);
    setAccessTokenState(token);
    setAccessToken(token);
    
    const matchedProfile = users.find((u) => u.email.toLowerCase() === firebaseUser.email?.toLowerCase());
    if (matchedProfile) {
      setCurrentUserProfile(matchedProfile);
    }

    handleGoogleSheetsConnection(token);
  };

  const handleLogoutSuccess = () => {
    setUser(null);
    setAccessTokenState(null);
    setAccessToken(null);
    setSheetsConnected(false);
    saveSpreadsheetId(null);
    alert('Akun Google berhasil diputuskan dari aplikasi.');
  };

  // Data mutation functions
  const handleAddSchedule = async (newSchedule: ActivitySchedule) => {
    const updated = [newSchedule, ...schedules];
    setSchedules(updated);
    await saveSchedules(updated, accessToken, getSpreadsheetId());
  };

  const handleUpdateSchedule = async (updatedSchedule: ActivitySchedule) => {
    const updated = schedules.map((s) => (s.id === updatedSchedule.id ? updatedSchedule : s));
    setSchedules(updated);
    await saveSchedules(updated, accessToken, getSpreadsheetId());
  };

  const handleDeleteSchedule = async (id: string) => {
    const updated = schedules.filter((s) => s.id !== id);
    setSchedules(updated);
    await saveSchedules(updated, accessToken, getSpreadsheetId());
  };

  const handleAddReport = async (newReport: ActivityReport) => {
    const updated = [newReport, ...reports];
    setReports(updated);
    await saveReports(updated, accessToken, getSpreadsheetId());
  };

  const handleUpdateReport = async (updatedReport: ActivityReport) => {
    const updated = reports.map((r) => (r.id === updatedReport.id ? updatedReport : r));
    setReports(updated);
    await saveReports(updated, accessToken, getSpreadsheetId());
  };

  const handleDeleteReport = async (id: string) => {
    const updated = reports.filter((r) => r.id !== id);
    setReports(updated);
    await saveReports(updated, accessToken, getSpreadsheetId());
  };

  const handleUpdateUsers = async (updatedUsers: UserProfile[]) => {
    setUsers(updatedUsers);
    await saveUsers(updatedUsers, accessToken, getSpreadsheetId());
  };

  const handleUpdateTargets = async (updatedTargets: TargetLocation[]) => {
    setTargets(updatedTargets);
    await saveTargets(updatedTargets, accessToken, getSpreadsheetId());
  };

  // Sidebar Tabs Config
  const tabs = [
    { id: 'dashboard', label: 'Dasbor Utama', icon: LayoutDashboard },
    { id: 'schedules', label: 'Jadwal Rencana', icon: CalendarDays },
    { id: 'reports', label: 'Laporan Kegiatan', icon: FileCheck },
  ];

  const isAuthorizedForAdmin = currentUserProfile && currentUserProfile.role !== UserRole.PHK;

  if (isAuthorizedForAdmin) {
    tabs.push({ id: 'admin', label: 'Manajemen Data', icon: ShieldAlert });
  }

  // Common Sidebar render function
  const renderSidebarContents = () => {
    const role = currentUserProfile?.role;
    const myName = currentUserProfile?.name;
    const myPokjaId = currentUserProfile?.pokjaId;

    // Filter pending indicators
    const pendingSchedulesCount = schedules.filter(s => {
      if (role === UserRole.PHK) return s.phkName === myName && s.status === 'Pending';
      if (role === UserRole.KHK) return s.khkName === myName && s.status === 'Pending';
      return s.status === 'Pending';
    }).length;

    const pendingReportsCount = reports.filter(r => {
      if (role === UserRole.PHK) return r.phkName === myName && r.status === 'Pending';
      if (role === UserRole.KHK) return r.khkName === myName && r.status === 'Pending';
      return r.status === 'Pending';
    }).length;

    return (
      <div className="flex flex-col h-full py-6 px-4">
        
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2 mb-8 border-b border-slate-800 pb-6 shrink-0">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-black text-white text-lg shadow-inner shrink-0">
            P
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-black text-white tracking-tight leading-tight">
              Panca Tertib
            </h1>
            <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest mt-0.5 truncate">
              Satpol PP Yogyakarta
            </p>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1.5 flex-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            let badgeCount = 0;
            if (tab.id === 'schedules') badgeCount = pendingSchedulesCount;
            if (tab.id === 'reports') badgeCount = pendingReportsCount;

            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full inline-flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all border-l-4 ${
                  isSelected
                    ? 'bg-blue-600/10 text-blue-400 border-blue-500 font-black'
                    : 'text-slate-400 border-transparent hover:bg-slate-850 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4.5 h-4.5" />
                  <span>{tab.label}</span>
                </div>
                {badgeCount > 0 && (
                  <span className="bg-amber-500 text-slate-950 font-black text-[9px] px-2 py-0.5 rounded-full shadow-sm">
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Google Workspace Quick Links for Admin & Facilitator */}
        {(role === UserRole.ADMIN || role === UserRole.FASILITATOR) && (
          <div className="mt-4 pt-4 border-t border-slate-850/60 shrink-0 space-y-2">
            <p className="text-[9px] text-slate-500 font-extrabold uppercase tracking-widest px-2">Akses Google Workspace</p>
            <div className="space-y-1">
              <a
                href={
                  getSpreadsheetId()
                    ? `https://docs.google.com/spreadsheets/d/${getSpreadsheetId()}/edit`
                    : 'https://docs.google.com/spreadsheets'
                }
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-between px-3 py-2 rounded-xl text-[11px] font-bold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 transition-all"
                title="Buka Google Sheet database secara langsung"
              >
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span>Google Sheet</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 opacity-60" />
              </a>

              <a
                href="https://drive.google.com/drive/search?q=Database%20Panca%20Tertib"
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-between px-3 py-2 rounded-xl text-[11px] font-bold text-blue-400 bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/20 transition-all"
                title="Buka folder Google Drive penyimpanan laporan"
              >
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 shrink-0" />
                  <span>Google Drive Folder</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 opacity-60" />
              </a>
            </div>
          </div>
        )}

        {/* Bottom Profile and Connection Section */}
        <div className="mt-auto pt-6 border-t border-slate-800 shrink-0 space-y-4">
          
          {/* Active Profile Info */}
          {currentUserProfile && (
            <div className="p-4 bg-slate-850/50 rounded-2xl border border-slate-800 text-xs space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center font-bold text-xs border border-blue-500/25 shrink-0">
                  {currentUserProfile.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-white truncate text-[12px]">{currentUserProfile.name}</p>
                  <p className="text-slate-400 text-[9px] truncate mt-0.5">{currentUserProfile.email}</p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider">Peran</span>
                <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[9px] font-black rounded border border-blue-500/15 uppercase tracking-wider">
                  {currentUserProfile.role === UserRole.FASILITATOR ? 'FASILITATOR' : currentUserProfile.role}
                </span>
              </div>
              {(currentUserProfile.role === UserRole.ADMIN || currentUserProfile.role === UserRole.FASILITATOR) && (
                <button
                  onClick={() => {
                    const updated = unlockedUserIds.filter(id => id !== currentUserProfile.id);
                    setUnlockedUserIds(updated);
                    localStorage.setItem('panca_tertib_unlocked_ids', JSON.stringify(updated));
                    const defaultPHK = users.find((u) => u.role === UserRole.PHK);
                    if (defaultPHK) {
                      setCurrentUserProfile(defaultPHK);
                    }
                    setActiveTab('dashboard');
                    alert(`Akses peran ${currentUserProfile.role === UserRole.ADMIN ? 'Admin' : 'Fasilitator'} berhasil dikunci kembali.`);
                  }}
                  className="w-full mt-2 inline-flex items-center justify-center gap-1.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-lg text-[10px] font-bold border border-slate-700/60 transition"
                  title="Lock role access"
                >
                  <Lock className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-slate-300">Kunci Akses Peran</span>
                </button>
              )}
            </div>
          )}

          {/* Connection State Badge */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 px-2">
            <span className="font-bold uppercase tracking-wider text-[9px]">Sistem:</span>
            {sheetsConnected ? (
              <span className="text-emerald-400 font-extrabold flex items-center gap-1">
                <Wifi className="w-3.5 h-3.5" /> GOOGLE SYNC
              </span>
            ) : (
              <span className="text-amber-500 font-extrabold flex items-center gap-1">
                <WifiOff className="w-3.5 h-3.5" /> LOCAL ONLY
              </span>
            )}
          </div>

        </div>

      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-row font-sans overflow-hidden">
      
      {/* 1. DESKTOP PERMANENT SIDEBAR */}
      <aside className="w-64 bg-slate-900 shrink-0 hidden md:flex flex-col border-r border-slate-800">
        {renderSidebarContents()}
      </aside>

      {/* 2. MOBILE SLIDE-OVER SIDEBAR DRAWER */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 flex flex-col text-slate-100 transition-transform duration-300 md:hidden ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <button 
          onClick={() => setIsMobileMenuOpen(false)}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
          title="Tutup Menu"
        >
          <X className="w-5 h-5" />
        </button>
        {renderSidebarContents()}
      </div>

      {/* 3. MAIN RIGHT HAND WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        
        {/* Dynamic header */}
        <Header
          user={user}
          currentUserProfile={currentUserProfile}
          allUsers={users}
          onUserProfileChange={(profile) => {
            if (profile.role === UserRole.ADMIN || profile.role === UserRole.FASILITATOR) {
              if (unlockedUserIds.includes(profile.id)) {
                setCurrentUserProfile(profile);
                setActiveTab('dashboard');
              } else {
                setPendingProfileToUnlock(profile);
                setIsCredentialModalOpen(true);
              }
            } else {
              setCurrentUserProfile(profile);
              setActiveTab('dashboard');
            }
          }}
          onLoginSuccess={handleLoginSuccess}
          onLogoutSuccess={handleLogoutSuccess}
          isSyncing={isSyncing}
          sheetsConnected={sheetsConnected}
          onSyncTrigger={triggerManualSync}
          activeTab={activeTab}
          onMobileMenuToggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        />

        {/* Scrollable page body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50">
          <div className="max-w-5xl mx-auto pb-16 md:pb-0">
            {activeTab === 'dashboard' && (
              <Dashboard
                currentUserProfile={currentUserProfile}
                schedules={schedules}
                reports={reports}
                targets={targets}
                allUsers={users}
              />
            )}

            {activeTab === 'schedules' && (
              <Schedules
                currentUserProfile={currentUserProfile}
                schedules={schedules}
                targets={targets}
                allUsers={users}
                onAddSchedule={handleAddSchedule}
                onUpdateSchedule={handleUpdateSchedule}
                onDeleteSchedule={handleDeleteSchedule}
              />
            )}

            {activeTab === 'reports' && (
              <Reports
                currentUserProfile={currentUserProfile}
                reports={reports}
                schedules={schedules}
                targets={targets}
                onAddReport={handleAddReport}
                onUpdateReport={handleUpdateReport}
                onDeleteReport={handleDeleteReport}
              />
            )}

            {activeTab === 'admin' && isAuthorizedForAdmin && (
              <AdminPanel
                currentUserProfile={currentUserProfile}
                allUsers={users}
                targets={targets}
                onUpdateUsers={handleUpdateUsers}
                onUpdateTargets={handleUpdateTargets}
              />
            )}
          </div>
        </main>

      </div>

      {pendingProfileToUnlock && (
        <CredentialModal
          isOpen={isCredentialModalOpen}
          onClose={() => {
            setIsCredentialModalOpen(false);
            setPendingProfileToUnlock(null);
          }}
          targetProfile={pendingProfileToUnlock}
          onSuccess={handleCredentialSuccess}
        />
      )}

    </div>
  );
}
