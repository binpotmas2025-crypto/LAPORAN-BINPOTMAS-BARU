import { ActivitySchedule, ActivityReport, UserProfile, TargetLocation } from '../types';
import { getInitialUsers, getInitialTargets } from './masterData';
import { saveValuesToSheet } from './googleWorkspace';

// Local storage keys
const STORAGE_PREFIX = 'panca_tertib_';
const KEYS = {
  USERS: `${STORAGE_PREFIX}users`,
  TARGETS: `${STORAGE_PREFIX}targets`,
  SCHEDULES: `${STORAGE_PREFIX}schedules`,
  REPORTS: `${STORAGE_PREFIX}reports`,
  SPREADSHEET_ID: `${STORAGE_PREFIX}spreadsheet_id`,
};

// 1. Initialize local DB with default master data if empty
export const initializeLocalDB = () => {
  if (!localStorage.getItem(KEYS.USERS)) {
    localStorage.setItem(KEYS.USERS, JSON.stringify(getInitialUsers()));
  }
  if (!localStorage.getItem(KEYS.TARGETS)) {
    localStorage.setItem(KEYS.TARGETS, JSON.stringify(getInitialTargets()));
  }
  if (!localStorage.getItem(KEYS.SCHEDULES)) {
    localStorage.setItem(KEYS.SCHEDULES, JSON.stringify([]));
  }
  if (!localStorage.getItem(KEYS.REPORTS)) {
    localStorage.setItem(KEYS.REPORTS, JSON.stringify([]));
  }
};

// 2. Getters
export const getLocalUsers = (): UserProfile[] => {
  initializeLocalDB();
  return JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
};

export const getLocalTargets = (): TargetLocation[] => {
  initializeLocalDB();
  return JSON.parse(localStorage.getItem(KEYS.TARGETS) || '[]');
};

export const getLocalSchedules = (): ActivitySchedule[] => {
  initializeLocalDB();
  return JSON.parse(localStorage.getItem(KEYS.SCHEDULES) || '[]');
};

export const getLocalReports = (): ActivityReport[] => {
  initializeLocalDB();
  return JSON.parse(localStorage.getItem(KEYS.REPORTS) || '[]');
};

export const getSpreadsheetId = (): string | null => {
  return localStorage.getItem(KEYS.SPREADSHEET_ID);
};

export const saveSpreadsheetId = (id: string | null) => {
  if (id) {
    localStorage.setItem(KEYS.SPREADSHEET_ID, id);
  } else {
    localStorage.removeItem(KEYS.SPREADSHEET_ID);
  }
};

// 3. Setters & Cloud Syncers
export const saveUsers = async (
  users: UserProfile[],
  token?: string | null,
  spreadsheetId?: string | null
) => {
  localStorage.setItem(KEYS.USERS, JSON.stringify(users));
  if (token && spreadsheetId) {
    const headers = ['ID', 'Nama', 'Role', 'Email', 'Pokja ID', 'Nama KHK'];
    const rows = users.map((u) => [
      u.id,
      u.name,
      u.role,
      u.email,
      u.pokjaId || '',
      u.khkName || '',
    ]);
    try {
      await saveValuesToSheet(token, spreadsheetId, 'Users', [headers, ...rows]);
    } catch (err) {
      console.error('Gagal sinkronisasi Users ke Google Sheets:', err);
    }
  }
};

export const saveTargets = async (
  targets: TargetLocation[],
  token?: string | null,
  spreadsheetId?: string | null
) => {
  localStorage.setItem(KEYS.TARGETS, JSON.stringify(targets));
  if (token && spreadsheetId) {
    const headers = ['ID', 'Tipe', 'Nama Tempat', 'Nama PHK', 'Nama KHK'];
    const rows = targets.map((t) => [
      t.id,
      t.type,
      t.name,
      t.phkName,
      t.khkName,
    ]);
    try {
      await saveValuesToSheet(token, spreadsheetId, 'Targets', [headers, ...rows]);
    } catch (err) {
      console.error('Gagal sinkronisasi Targets ke Google Sheets:', err);
    }
  }
};

export const saveSchedules = async (
  schedules: ActivitySchedule[],
  token?: string | null,
  spreadsheetId?: string | null
) => {
  localStorage.setItem(KEYS.SCHEDULES, JSON.stringify(schedules));
  if (token && spreadsheetId) {
    const headers = [
      'ID',
      'Nama PHK',
      'Nama KHK',
      'Judul Kegiatan',
      'Tanggal',
      'Jenis Kegiatan',
      'Tipe Target',
      'Nama Tempat',
      'Status',
      'Catatan',
      'Tanggal Dibuat',
    ];
    const rows = schedules.map((s) => [
      s.id,
      s.phkName,
      s.khkName,
      s.title,
      s.date,
      s.activityType,
      s.targetType,
      s.targetName,
      s.status,
      s.notes,
      s.createdAt,
    ]);
    try {
      await saveValuesToSheet(token, spreadsheetId, 'Schedules', [headers, ...rows]);
    } catch (err) {
      console.error('Gagal sinkronisasi Schedules ke Google Sheets:', err);
    }
  }
};

export const saveReports = async (
  reports: ActivityReport[],
  token?: string | null,
  spreadsheetId?: string | null
) => {
  localStorage.setItem(KEYS.REPORTS, JSON.stringify(reports));
  if (token && spreadsheetId) {
    const headers = [
      'ID',
      'ID Jadwal',
      'Nama PHK',
      'Nama KHK',
      'Judul Laporan',
      'Tanggal',
      'Jenis Kegiatan',
      'Tipe Target',
      'Nama Tempat',
      'Status',
      'Catatan',
      'Nama File',
      'ID File Drive',
      'Link File',
      'Nilai',
      'Tanggal Dibuat',
    ];
    const rows = reports.map((r) => [
      r.id,
      r.scheduleId || '',
      r.phkName,
      r.khkName,
      r.title,
      r.date,
      r.activityType,
      r.targetType,
      r.targetName,
      r.status,
      r.notes,
      r.fileName,
      r.fileId || '',
      r.fileUrl || '',
      r.score !== undefined ? String(r.score) : '',
      r.createdAt,
    ]);
    try {
      await saveValuesToSheet(token, spreadsheetId, 'Reports', [headers, ...rows]);
    } catch (err) {
      console.error('Gagal sinkronisasi Reports ke Google Sheets:', err);
    }
  }
};

// 4. Overwrite local storage from Google Sheet values (after pulling from cloud)
export const overwriteLocalDBWithCloud = (
  users: UserProfile[],
  targets: TargetLocation[],
  schedules: ActivitySchedule[],
  reports: ActivityReport[]
) => {
  localStorage.setItem(KEYS.USERS, JSON.stringify(users));
  localStorage.setItem(KEYS.TARGETS, JSON.stringify(targets));
  localStorage.setItem(KEYS.SCHEDULES, JSON.stringify(schedules));
  localStorage.setItem(KEYS.REPORTS, JSON.stringify(reports));
};
