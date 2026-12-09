export type Gender = 'L' | 'P' | '';

export type RegistrationSource = 'WhatsApp n8n' | 'Klinik' | 'Walk-in Klinik' | string;

export type QueueStatus =
  | 'Menunggu'
  | 'Dipanggil'
  | 'Dalam Tindakan'
  | 'Selesai'
  | 'Batal';

export type VisitStatus = 'Selesai' | 'Observasi';

export type Laterality = 'Bilateral' | 'Dextra' | 'Sinistra';

export type EaWaveform = 'Continuous' | 'Dense-Disperse' | 'Intermittent';

export const THERAPY_MODALITIES = [
  'Manual Akupunktur',
  'Elektroakupunktur (EA)',
  'Laserpunktur',
  'Tanam Benang',
  'Aurikuloterapi',
  'Dry Needling',
  'Moksibusi / Kop',
] as const;

export type TherapyModality = (typeof THERAPY_MODALITIES)[number];

export interface Patient {
  id_pasien: string;
  nama_lengkap: string;
  tanggal_lahir: string;
  jenis_kelamin: Gender;
  no_wa: string;
  alamat: string;
  riwayat_alergi: string;
  penyakit_penyerta: string;
  konsumsi_antikoagulan: string; // 'Ya' / 'Tidak' / 'Ya - Warfarin' / ''
  pengguna_pacemaker: string; // 'Ya' / 'Tidak' / ''
  status_hamil_menyusui: string; // 'Ya' / 'Tidak' / ''
  sumber_daftar: RegistrationSource;
  catatan_khusus: string;
  created_at?: string;
  updated_at?: string;
}

export interface QueueItem {
  id_antrean: string;
  tanggal: string;
  no_antrean: string;
  id_pasien: string;
  nama_pasien: string;
  no_wa: string;
  keluhan_singkat: string;
  sumber_daftar: RegistrationSource;
  status_antrean: QueueStatus;
  waktu_daftar: string;
  waktu_dipanggil: string;
  waktu_selesai: string;
}

export interface QueueSummary {
  tanggal: string;
  total: number;
  whatsapp_n8n: number;
  walk_in: number;
  menunggu: number;
  dipanggil: number;
  dalam_tindakan: number;
  selesai: number;
  batal: number;
}

export interface QueueReportResponse {
  summary: QueueSummary;
  items: QueueItem[];
  whatsapp_report_text: string;
}

export interface EaParameters {
  gelombang: EaWaveform;
  frekuensi_hz: string;
  intensitas: string;
  durasi_menit: number;
}

export interface AcupointEntry {
  kode_titik: string;
  nama_titik: string;
  sisi: Laterality;
  kedalaman_teknik: string;
}

export interface VisitSOAP {
  id_kunjungan: string;
  id_pasien: string;
  id_antrean: string;
  tanggal_kunjungan: string;
  sesi_ke: number;
  target_sesi: number;
  keluhan_utama: string;
  anamnesis_rps: string;
  td_sistolik: number | '';
  td_diastolik: number | '';
  nadi: number | '';
  suhu: number | '';
  skor_nyeri_awal: number;
  skor_nyeri_akhir: number;
  pemeriksaan_fisik: string;
  diagnosis_icd10: string;
  diagnosis_kerja: string;
  modalitas_terapi: string[];
  parameter_ea: EaParameters | null;
  titik_akupunktur: AcupointEntry[];
  edukasi_pasien: string;
  rencana_kontrol: string;
  status_kunjungan: VisitStatus;
  created_at?: string;
}

export interface MasterPoint {
  id_titik: string;
  kode_titik: string;
  nama_anatomi_who: string;
  indikasi_klinis_singkat: string;
}

export interface ClinicSettings {
  gas_url: string;
  api_secret: string;
  n8n_webhook_url: string;
  doctor_name: string;
  sip_number: string;
  clinic_name: string;
  clinic_address: string;
  clinic_phone: string;
  doctor_wa: string;
}

export interface ConnectionTestResult {
  connected: boolean;
  spreadsheet_name: string;
  spreadsheet_id: string;
  sheets_found: string[];
  missing_sheets: string[];
  initialized: boolean;
}

export interface InitDatabaseResult {
  spreadsheet_name: string;
  spreadsheet_id: string;
  created_sheets: string[];
  existing_sheets: string[];
  seeded_master_points: number;
}

export type AppView =
  | 'queue'
  | 'patients'
  | 'patient_profile'
  | 'soap_form'
  | 'master_points'
  | 'settings';
