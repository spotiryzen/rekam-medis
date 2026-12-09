import type { Patient } from '../types/medical';

/**
 * Normalizes any Indonesian phone / WhatsApp JID format to 628...
 * Examples:
 * - "0812-3456-7890" -> "6281234567890"
 * - "+62 812 3456 7890" -> "6281234567890"
 * - "6281234567890@s.whatsapp.net" -> "6281234567890"
 */
export function normalizeWhatsApp(raw: string | undefined | null): string {
  if (!raw) return '';
  const cleaned = String(raw).trim().replace(/@.*$/, '');
  const digits = cleaned.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  if (digits.startsWith('620')) return '62' + digits.slice(3);
  return digits;
}

export function formatWhatsAppDisplay(raw: string | undefined | null): string {
  const norm = normalizeWhatsApp(raw);
  if (!norm) return '-';
  if (norm.startsWith('62') && norm.length >= 10) {
    return `+${norm.slice(0, 2)} ${norm.slice(2, 5)}-${norm.slice(5, 9)}-${norm.slice(9)}`;
  }
  return norm;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatDateIndo(dateStr: string | undefined): string {
  if (!dateStr) return '-';
  const parts = dateStr.slice(0, 10).split('-');
  if (parts.length !== 3) return dateStr;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  const mIdx = parseInt(parts[1], 10) - 1;
  return `${parseInt(parts[2], 10)} ${months[mIdx] || parts[1]} ${parts[0]}`;
}

export function calculateAge(dob: string | undefined): string {
  if (!dob) return '-';
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return '-';
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? `${age} thn` : '-';
}

export function isYesFlag(val: string | undefined | null): boolean {
  if (!val) return false;
  const norm = val.trim().toLowerCase();
  return norm === 'ya' || norm.startsWith('ya ') || norm.startsWith('ya-') || norm.startsWith('ya,') || norm.startsWith('ya:');
}

export function hasAllergy(patient: Pick<Patient, 'riwayat_alergi'>): boolean {
  const val = (patient.riwayat_alergi || '').trim().toLowerCase();
  return Boolean(val && val !== '-' && val !== 'tidak' && val !== 'tidak ada' && val !== 'none');
}

export interface SafetyAlert {
  key: 'pacemaker' | 'antikoagulan' | 'hamil' | 'alergi';
  label: string;
  detail: string;
}

export function getPatientSafetyAlerts(patient: Patient | null | undefined): SafetyAlert[] {
  if (!patient) return [];
  const alerts: SafetyAlert[] = [];
  if (isYesFlag(patient.pengguna_pacemaker)) {
    alerts.push({
      key: 'pacemaker',
      label: 'Pacemaker',
      detail: 'Kontraindikasi Elektroakupunktur (EA)',
    });
  }
  if (isYesFlag(patient.konsumsi_antikoagulan)) {
    alerts.push({
      key: 'antikoagulan',
      label: 'Antikoagulan',
      detail: patient.konsumsi_antikoagulan,
    });
  }
  if (isYesFlag(patient.status_hamil_menyusui)) {
    alerts.push({
      key: 'hamil',
      label: 'Hamil / Menyusui',
      detail: 'Hindari titik kontraindikasi kehamilan (LI4, SP6, GB21, lumbosakral/abdomen)',
    });
  }
  if (hasAllergy(patient)) {
    alerts.push({
      key: 'alergi',
      label: 'Alergi',
      detail: patient.riwayat_alergi,
    });
  }
  return alerts;
}

/**
 * Checks if a patient (typically newly registered via WhatsApp n8n)
 * is missing baseline clinical safety screening data.
 */
export function isScreeningIncomplete(patient: Patient | null | undefined): boolean {
  if (!patient) return false;
  return (
    !patient.konsumsi_antikoagulan?.trim() ||
    !patient.pengguna_pacemaker?.trim() ||
    !patient.status_hamil_menyusui?.trim() ||
    !patient.tanggal_lahir?.trim()
  );
}

export function isWhatsAppSource(source: string | undefined | null): boolean {
  return Boolean(source && source.toLowerCase().includes('whatsapp'));
}
