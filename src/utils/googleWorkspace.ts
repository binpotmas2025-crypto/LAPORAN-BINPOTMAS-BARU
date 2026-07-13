import { ActivitySchedule, ActivityReport, UserProfile, TargetLocation, UserRole } from '../types';
import { getInitialUsers, getInitialTargets } from './masterData';

const SPREADSHEET_NAME = 'Database Panca Tertib Satpol PP';

// Helper to check response or throw
const checkRes = async (res: Response, message: string) => {
  if (!res.ok) {
    const text = await res.text();
    console.error(`API Error details: ${text}`);
    throw new Error(`${message}: ${res.statusText} (${res.status})`);
  }
};

// 1. Search for spreadsheet in Drive
export const findSpreadsheet = async (token: string): Promise<string | null> => {
  const q = encodeURIComponent(`name='${SPREADSHEET_NAME}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`);
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }
  return null;
};

// 2. Create new spreadsheet
export const createSpreadsheet = async (token: string): Promise<string> => {
  const res = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: SPREADSHEET_NAME,
      mimeType: 'application/vnd.google-apps.spreadsheet',
    }),
  });
  await checkRes(res, 'Gagal membuat Google Spreadsheet');
  const data = await res.json();
  return data.id;
};

// 3. Initialize Spreadsheet Tabs & Headers
export const initializeSpreadsheetTabs = async (token: string, spreadsheetId: string): Promise<void> => {
  // Get current sheets
  const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  await checkRes(metaRes, 'Gagal mengambil metadata Spreadsheet');
  const metaData = await metaRes.json();
  const existingTitles = metaData.sheets?.map((s: any) => s.properties.title) || [];

  const requiredSheets = ['Schedules', 'Reports', 'Users', 'Targets'];
  const requests: any[] = [];

  requiredSheets.forEach((title) => {
    if (!existingTitles.includes(title)) {
      requests.push({
        addSheet: {
          properties: { title },
        },
      });
    }
  });

  // If there are sheets to add, batchUpdate
  if (requests.length > 0) {
    const updateRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requests }),
    });
    await checkRes(updateRes, 'Gagal menambahkan tab pada Google Spreadsheet');
  }

  // Set up default headers & initial data if sheets are empty
  await writeHeadersAndDefaultData(token, spreadsheetId);
};

// 4. Helper to write headers and initial master data
const writeHeadersAndDefaultData = async (token: string, spreadsheetId: string): Promise<void> => {
  // Check if Sheets are empty. If they are, initialize them.
  const checks = ['Users', 'Targets', 'Schedules', 'Reports'];
  for (const sheetName of checks) {
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName + '!A1:B2')}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      const hasValues = data.values && data.values.length > 0;
      if (!hasValues) {
        if (sheetName === 'Users') {
          const headers = ['ID', 'Nama', 'Role', 'Email', 'Pokja ID', 'Nama KHK'];
          const initialRows = getInitialUsers().map((u) => [
            u.id,
            u.name,
            u.role,
            u.email,
            u.pokjaId || '',
            u.khkName || '',
          ]);
          await saveValuesToSheet(token, spreadsheetId, 'Users', [headers, ...initialRows]);
        } else if (sheetName === 'Targets') {
          const headers = ['ID', 'Tipe', 'Nama Tempat', 'Nama PHK', 'Nama KHK'];
          const initialRows = getInitialTargets().map((t) => [
            t.id,
            t.type,
            t.name,
            t.phkName,
            t.khkName,
          ]);
          await saveValuesToSheet(token, spreadsheetId, 'Targets', [headers, ...initialRows]);
        } else if (sheetName === 'Schedules') {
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
          await saveValuesToSheet(token, spreadsheetId, 'Schedules', [headers]);
        } else if (sheetName === 'Reports') {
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
          await saveValuesToSheet(token, spreadsheetId, 'Reports', [headers]);
        }
      }
    }
  }
};

// 5. Save values to a sheet (Overwrite mode)
export const saveValuesToSheet = async (
  token: string,
  spreadsheetId: string,
  sheetName: string,
  rows: any[][]
): Promise<void> => {
  // First clear the sheet to prevent leftover old data
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName + '!A1:Z1000')}:clear`, {
    method: 'POST',
    headers: { 
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({}),
  });

  const range = `${sheetName}!A1`;
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );
  await checkRes(res, `Gagal menyimpan data ke tab ${sheetName}`);
};

// 6. Fetch values from a sheet
export const getValuesFromSheet = async (
  token: string,
  spreadsheetId: string,
  sheetName: string
): Promise<any[][] | null> => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName + '!A1:Z1000')}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    console.error(`Gagal mengambil data dari tab ${sheetName}`);
    return null;
  }
  const data = await res.json();
  return data.values || null;
};

// 7. High level: load all tables from Sheets
export const loadDataFromSheets = async (
  token: string,
  spreadsheetId: string
): Promise<{
  users: UserProfile[];
  targets: TargetLocation[];
  schedules: ActivitySchedule[];
  reports: ActivityReport[];
} | null> => {
  try {
    const userRows = await getValuesFromSheet(token, spreadsheetId, 'Users');
    const targetRows = await getValuesFromSheet(token, spreadsheetId, 'Targets');
    const scheduleRows = await getValuesFromSheet(token, spreadsheetId, 'Schedules');
    const reportRows = await getValuesFromSheet(token, spreadsheetId, 'Reports');

    const users: UserProfile[] = [];
    if (userRows && userRows.length > 1) {
      for (let i = 1; i < userRows.length; i++) {
        const row = userRows[i];
        if (row[0]) {
          users.push({
            id: row[0],
            name: row[1] || '',
            role: row[2] as UserRole,
            email: row[3] || '',
            pokjaId: row[4] || undefined,
            khkName: row[5] || undefined,
          });
        }
      }
    }

    const targets: TargetLocation[] = [];
    if (targetRows && targetRows.length > 1) {
      for (let i = 1; i < targetRows.length; i++) {
        const row = targetRows[i];
        if (row[0]) {
          targets.push({
            id: row[0],
            type: (row[1] || 'Kampung') as 'Kampung' | 'Sekolah',
            name: row[2] || '',
            phkName: row[3] || '',
            khkName: row[4] || '',
          });
        }
      }
    }

    const schedules: ActivitySchedule[] = [];
    if (scheduleRows && scheduleRows.length > 1) {
      for (let i = 1; i < scheduleRows.length; i++) {
        const row = scheduleRows[i];
        if (row[0]) {
          schedules.push({
            id: row[0],
            phkName: row[1] || '',
            khkName: row[2] || '',
            title: row[3] || '',
            date: row[4] || '',
            activityType: row[5] || '',
            targetType: (row[6] || 'Kampung') as 'Kampung' | 'Sekolah',
            targetName: row[7] || '',
            status: (row[8] || 'Pending') as 'Pending' | 'Approved',
            notes: row[9] || '',
            createdAt: row[10] || '',
          });
        }
      }
    }

    const reports: ActivityReport[] = [];
    if (reportRows && reportRows.length > 1) {
      for (let i = 1; i < reportRows.length; i++) {
        const row = reportRows[i];
        if (row[0]) {
          reports.push({
            id: row[0],
            scheduleId: row[1] || undefined,
            phkName: row[2] || '',
            khkName: row[3] || '',
            title: row[4] || '',
            date: row[5] || '',
            activityType: row[6] || '',
            targetType: (row[7] || 'Kampung') as 'Kampung' | 'Sekolah',
            targetName: row[8] || '',
            status: (row[9] || 'Pending') as 'Pending' | 'Approved',
            notes: row[10] || '',
            fileName: row[11] || '',
            fileId: row[12] || undefined,
            fileUrl: row[13] || undefined,
            score: row[14] ? Number(row[14]) : undefined,
            createdAt: row[15] || '',
          });
        }
      }
    }

    return { users, targets, schedules, reports };
  } catch (error) {
    console.error('Gagal mengambil data dari Google Sheets:', error);
    return null;
  }
};

// 8. Upload PDF/Word to Google Drive
export const uploadFileToDrive = async (
  token: string,
  file: File
): Promise<{ fileId: string; fileUrl: string }> => {
  // Step 1: Upload media
  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=media',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': file.type || 'application/octet-stream',
      },
      body: file,
    }
  );
  await checkRes(uploadRes, 'Gagal mengunggah konten file ke Google Drive');
  const uploadData = await uploadRes.json();
  const fileId = uploadData.id;

  // Step 2: Update filename metadata
  const metadataRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: `Laporan_${Date.now()}_${file.name}`,
      }),
    }
  );
  await checkRes(metadataRes, 'Gagal menamai file di Google Drive');

  // Step 3: Set Anyone-with-Link can view permission
  try {
    await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
      }),
    });
  } catch (err) {
    console.warn('Gagal mengubah izin akses file di Drive (bukan masalah fatal):', err);
  }

  const fileUrl = `https://drive.google.com/file/d/${fileId}/view?usp=drivesdk`;
  return { fileId, fileUrl };
};
