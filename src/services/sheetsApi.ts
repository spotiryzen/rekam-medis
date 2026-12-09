import type {
  ClinicSettings,
  ConnectionTestResult,
  InitDatabaseResult,
  MasterPoint,
  Patient,
  QueueItem,
  QueueReportResponse,
  QueueStatus,
  VisitSOAP,
} from '../types/medical';
import { normalizeWhatsApp } from '../utils/formatters';

const SETTINGS_STORAGE_KEY = 'spak_emr_clinic_settings_v1';

export const DEFAULT_CLINIC_SETTINGS: ClinicSettings = {
  gas_url: '',
  api_secret: '',
  n8n_webhook_url: '',
  doctor_name: 'dr. Nama Dokter, Sp.Ak',
  sip_number: '',
  clinic_name: 'Praktik Dokter Spesialis Akupunktur Medik',
  clinic_address: '',
  clinic_phone: '',
  doctor_wa: '',
};

export function loadLocalSettings(): ClinicSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CLINIC_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ClinicSettings>;
    return { ...DEFAULT_CLINIC_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_CLINIC_SETTINGS };
  }
}

export function saveLocalSettings(settings: ClinicSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function isGasConfigured(settings?: ClinicSettings): boolean {
  const cfg = settings || loadLocalSettings();
  return Boolean(cfg.gas_url && cfg.gas_url.trim().startsWith('http'));
}

interface GasEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
  server_time?: string;
}

async function callGas<T>(
  action: string,
  payload: Record<string, unknown> = {},
  overrideConfig?: { gas_url?: string; api_secret?: string }
): Promise<T> {
  const cfg = loadLocalSettings();
  const url = (overrideConfig?.gas_url ?? cfg.gas_url).trim();
  const secret = (overrideConfig?.api_secret ?? cfg.api_secret).trim();

  if (!url) {
    throw new Error(
      'URL Google Apps Script belum dikonfigurasi. Buka menu Pengaturan untuk menghubungkan Google Sheet.'
    );
  }

  // Use text/plain to avoid CORS preflight OPTIONS failure on Google Apps Script Web Apps
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action,
        secret,
        ...payload,
      }),
    });
  } catch (err) {
    throw new Error(
      `Gagal terhubung ke Google Apps Script. Pastikan URL Web App benar dan akses diset "Anyone". (${
        err instanceof Error ? err.message : 'Network error'
      })`
    );
  }

  if (!response.ok) {
    throw new Error(`HTTP Error ${response.status} dari Google Apps Script.`);
  }

  let json: GasEnvelope<T>;
  try {
    json = (await response.json()) as GasEnvelope<T>;
  } catch {
    throw new Error(
      'Respons Google Apps Script bukan JSON valid. Pastikan deploy sebagai Web App ("Anyone") dan bukan halaman login Google.'
    );
  }

  if (!json.ok) {
    throw new Error(json.error || `Gagal menjalankan aksi "${action}" di Google Sheets.`);
  }

  return json.data as T;
}

export const sheetsApi = {
  testConnection(overrideConfig?: { gas_url?: string; api_secret?: string }) {
    return callGas<ConnectionTestResult>('testConnection', {}, overrideConfig);
  },

  initDatabase(overrideConfig?: { gas_url?: string; api_secret?: string }) {
    return callGas<InitDatabaseResult>('initDatabase', {}, overrideConfig);
  },

  // --- Patients ---
  getPatients(q = '') {
    return callGas<Patient[]>('getPatients', { q });
  },

  createPatient(data: Omit<Patient, 'id_pasien' | 'created_at' | 'updated_at'> & { id_pasien?: string }) {
    return callGas<Patient>('createPatient', {
      data: {
        ...data,
        no_wa: normalizeWhatsApp(data.no_wa),
      },
    });
  },

  updatePatient(data: Partial<Patient> & { id_pasien: string }) {
    return callGas<Patient>('updatePatient', {
      data: {
        ...data,
        no_wa: data.no_wa !== undefined ? normalizeWhatsApp(data.no_wa) : undefined,
      },
    });
  },

  deletePatient(id_pasien: string) {
    return callGas<{ deleted: boolean; id_pasien: string }>('deletePatient', { id_pasien });
  },

  // --- Queue ---
  getQueueReport(tanggal: string) {
    return callGas<QueueReportResponse>('getQueueReport', { tanggal });
  },

  addWalkInQueue(data: {
    id_pasien?: string;
    nama_pasien: string;
    no_wa: string;
    keluhan_singkat: string;
    tanggal?: string;
    tanggal_lahir?: string;
    jenis_kelamin?: string;
  }) {
    return callGas<{
      queue: QueueItem;
      no_antrean: string;
      id_antrean: string;
      id_pasien: string;
      is_new_patient: boolean;
      sisa_antrean_di_depan: number;
      reply_text: string;
    }>('addQueue', {
      data: {
        ...data,
        no_wa: normalizeWhatsApp(data.no_wa),
        sumber_daftar: 'Walk-in Klinik',
      },
    });
  },

  updateQueueStatus(id_antrean: string, status_antrean: QueueStatus) {
    return callGas<QueueItem>('updateQueueStatus', {
      data: { id_antrean, status_antrean },
    });
  },

  // --- Visits / SOAP ---
  getVisits(id_pasien = '') {
    return callGas<VisitSOAP[]>('getVisits', { id_pasien });
  },

  createVisit(data: Omit<VisitSOAP, 'id_kunjungan' | 'created_at'>) {
    return callGas<VisitSOAP>('createVisit', { data });
  },

  updateVisit(data: VisitSOAP) {
    return callGas<VisitSOAP>('updateVisit', { data });
  },

  // --- Master Acupoints ---
  getMasterPoints() {
    return callGas<MasterPoint[]>('getMasterPoints');
  },

  createMasterPoint(data: Omit<MasterPoint, 'id_titik'>) {
    return callGas<MasterPoint>('createMasterPoint', { data });
  },

  updateMasterPoint(data: MasterPoint) {
    return callGas<MasterPoint>('updateMasterPoint', { data });
  },

  deleteMasterPoint(id_titik: string) {
    return callGas<{ deleted: boolean; id_titik: string }>('deleteMasterPoint', { id_titik });
  },

  // --- Clinic Settings in Sheet ---
  getRemoteSettings() {
    return callGas<Record<string, string>>('getSettings');
  },

  saveRemoteSettings(settings: ClinicSettings) {
    return callGas<Record<string, string>>('saveSettings', {
      data: {
        doctor_name: settings.doctor_name,
        sip_number: settings.sip_number,
        clinic_name: settings.clinic_name,
        clinic_address: settings.clinic_address,
        clinic_phone: settings.clinic_phone,
        n8n_webhook_url: settings.n8n_webhook_url,
        doctor_wa: normalizeWhatsApp(settings.doctor_wa),
      },
    });
  },
};
