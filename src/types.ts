export enum UserRole {
  ADMIN = 'Admin',
  FASILITATOR = 'FASILITATOR PEMERINTAHAN',
  KHK = 'KHK',
  PHK = 'PHK'
}

export interface Pokja {
  id: string;
  khkName: string; // Koordinator
  phkList: {
    name: string;
    schools: string[];
    kampungs: string[];
  }[];
}

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  pokjaId?: string; // If KHK or PHK, maps to KHK's name
  khkName?: string; // If PHK, who is their KHK
}

export interface TargetLocation {
  id: string;
  type: 'Kampung' | 'Sekolah';
  name: string;
  phkName: string;
  khkName: string;
}

export interface ActivitySchedule {
  id: string;
  phkName: string;
  khkName: string;
  title: string;
  date: string; // YYYY-MM-DD
  activityType: string;
  targetType: 'Kampung' | 'Sekolah';
  targetName: string;
  status: 'Pending' | 'Approved';
  notes: string;
  createdAt: string;
}

export interface ActivityReport {
  id: string;
  scheduleId?: string; // optional link
  phkName: string;
  khkName: string;
  title: string;
  date: string;
  activityType: string;
  targetType: 'Kampung' | 'Sekolah';
  targetName: string;
  status: 'Pending' | 'Approved';
  notes: string;
  fileName: string;
  fileId?: string; // Google Drive File ID
  fileUrl?: string; // Google Drive URL or local fallback URL
  score?: number; // Fasilitator's grade
  createdAt: string;
}

export const ACTIVITY_TYPES = [
  'Sambang Kampung',
  'Menindaklanjuti Aduan',
  'Penumbuhan Forum Pantib For School',
  'Pencanangan Gerakan Pantib For School',
  'Rembug Forum Kampung Panca Tertib usaha ( Pondokan)',
  'Penumbuhan GKPT',
  'Pencanangan Gerakan Kampung Panca Tertib',
  'Sambang Sekolah',
  'Sambang Daycare/Pesntren/lainnya yg sejenis'
];
