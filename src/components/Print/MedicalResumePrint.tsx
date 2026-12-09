import { Printer, X } from 'lucide-react';
import type { ClinicSettings, Patient, VisitSOAP } from '../../types/medical';
import {
  calculateAge,
  formatDateIndo,
  formatWhatsAppDisplay,
  getPatientSafetyAlerts,
} from '../../utils/formatters';

interface MedicalResumePrintProps {
  open: boolean;
  patient: Patient | null;
  visit: VisitSOAP | null;
  settings: ClinicSettings;
  onClose: () => void;
}

export function MedicalResumePrint({
  open,
  patient,
  visit,
  settings,
  onClose,
}: MedicalResumePrintProps) {
  if (!open || !patient || !visit) return null;

  const alerts = getPatientSafetyAlerts(patient);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 p-4 print:static print:bg-white print:p-0">
      {/* Toolbar (hidden on print) */}
      <div className="no-print mx-auto mb-3 flex max-w-[210mm] items-center justify-between rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5">
        <span className="text-xs font-semibold text-[#0F172A]">
          Pratinjau Cetak Resume Medis (A4)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59]"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak / Simpan PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#E2E8F0] bg-white p-1.5 text-[#475569] hover:bg-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <div className="print-container mx-auto max-w-[210mm] rounded-lg border border-[#E2E8F0] bg-white p-8 text-[#0F172A] shadow-sm">
        {/* Letterhead / Kop Praktik */}
        <div className="border-b-2 border-[#0F172A] pb-3.5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold uppercase tracking-tight text-[#0F172A]">
                {settings.clinic_name || 'Praktik Dokter Spesialis Akupunktur Medik'}
              </h1>
              <p className="mt-0.5 text-sm font-semibold text-[#0F766E]">
                {settings.doctor_name || 'dr. Nama Dokter, Sp.Ak'}
              </p>
              {settings.sip_number && (
                <p className="font-mono-tabular text-xs text-[#475569]">
                  SIP: {settings.sip_number}
                </p>
              )}
            </div>
            <div className="text-right text-xs text-[#475569]">
              {settings.clinic_address && <p>{settings.clinic_address}</p>}
              {settings.clinic_phone && (
                <p className="font-mono-tabular">Telp/WA: {settings.clinic_phone}</p>
              )}
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="my-4 text-center">
          <h2 className="text-sm font-bold uppercase tracking-widest text-[#0F172A]">
            RESUME MEDIS &amp; RINGKASAN TERAPI AKUPUNKTUR MEDIK
          </h2>
          <p className="mt-0.5 font-mono-tabular text-xs text-[#475569]">
            No. Kunjungan: {visit.id_kunjungan} • Tanggal:{' '}
            {formatDateIndo(visit.tanggal_kunjungan)} • Sesi {visit.sesi_ke}/
            {visit.target_sesi}
          </p>
        </div>

        {/* Patient Identity Box */}
        <div className="avoid-break rounded border border-[#CBD5E1] p-3 text-xs">
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">No. Rekam Medis</span>
              <span className="font-mono-tabular font-bold">{patient.id_pasien}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">Tanggal Lahir / Usia</span>
              <span className="font-mono-tabular">
                {formatDateIndo(patient.tanggal_lahir)} ({calculateAge(patient.tanggal_lahir)})
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">Nama Pasien</span>
              <span className="font-bold">{patient.nama_lengkap}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">Jenis Kelamin</span>
              <span>
                {patient.jenis_kelamin === 'L'
                  ? 'Laki-laki'
                  : patient.jenis_kelamin === 'P'
                    ? 'Perempuan'
                    : '-'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">No. WhatsApp</span>
              <span className="font-mono-tabular">
                {formatWhatsAppDisplay(patient.no_wa)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">Alamat</span>
              <span className="text-right">{patient.alamat || '-'}</span>
            </div>
          </div>

          {alerts.length > 0 && (
            <div className="mt-2.5 border-t border-[#FECACA] pt-2 text-[11px] text-[#DC2626]">
              <strong>Perhatian Klinis: </strong>
              {alerts.map((a) => `${a.label} (${a.detail})`).join(' • ')}
            </div>
          )}
        </div>

        {/* SOAP Summary */}
        <div className="mt-4 space-y-3 text-xs">
          <div className="avoid-break">
            <h3 className="border-b border-[#E2E8F0] pb-1 font-bold uppercase text-[#0F766E]">
              S — Subjective
            </h3>
            <p className="mt-1.5">
              <strong>Keluhan Utama:</strong> {visit.keluhan_utama}
            </p>
            {visit.anamnesis_rps && (
              <p className="mt-1 whitespace-pre-line text-[#334155]">
                <strong>Anamnesis / RPS:</strong> {visit.anamnesis_rps}
              </p>
            )}
          </div>

          <div className="avoid-break">
            <h3 className="border-b border-[#E2E8F0] pb-1 font-bold uppercase text-[#0F766E]">
              O — Objective
            </h3>
            <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 font-mono-tabular">
              <span>
                TD:{' '}
                <strong>
                  {visit.td_sistolik || '-'}/{visit.td_diastolik || '-'} mmHg
                </strong>
              </span>
              <span>
                Nadi: <strong>{visit.nadi || '-'} x/mnt</strong>
              </span>
              <span>
                Suhu: <strong>{visit.suhu || '-'} °C</strong>
              </span>
              <span>
                Skor Nyeri (VAS):{' '}
                <strong>
                  {visit.skor_nyeri_awal}/10 → {visit.skor_nyeri_akhir}/10
                </strong>
              </span>
            </div>
            {visit.pemeriksaan_fisik && (
              <p className="mt-1 whitespace-pre-line text-[#334155]">
                <strong>Pemeriksaan Fisik:</strong> {visit.pemeriksaan_fisik}
              </p>
            )}
          </div>

          <div className="avoid-break">
            <h3 className="border-b border-[#E2E8F0] pb-1 font-bold uppercase text-[#0F766E]">
              A — Assessment
            </h3>
            <p className="mt-1.5">
              {visit.diagnosis_icd10 && (
                <span className="mr-2 rounded border border-[#CBD5E1] px-1.5 py-0.5 font-mono-tabular font-bold">
                  {visit.diagnosis_icd10}
                </span>
              )}
              <span className="font-semibold">{visit.diagnosis_kerja || '-'}</span>
            </p>
          </div>

          <div className="avoid-break">
            <h3 className="border-b border-[#E2E8F0] pb-1 font-bold uppercase text-[#0F766E]">
              P — Plan &amp; Tindakan Akupunktur Medik
            </h3>
            <p className="mt-1.5">
              <strong>Modalitas Terapi:</strong>{' '}
              {visit.modalitas_terapi.length > 0
                ? visit.modalitas_terapi.join(', ')
                : '-'}
            </p>
            {visit.parameter_ea && (
              <p className="mt-1 font-mono-tabular text-[11px] text-[#334155]">
                <strong>Parameter EA:</strong> Gelombang {visit.parameter_ea.gelombang},{' '}
                {visit.parameter_ea.frekuensi_hz} Hz, {visit.parameter_ea.durasi_menit}{' '}
                menit ({visit.parameter_ea.intensitas})
              </p>
            )}

            {visit.titik_akupunktur.length > 0 && (
              <table className="mt-2 w-full border-collapse border border-[#CBD5E1] text-[11px]">
                <thead>
                  <tr className="bg-[#F8FAFC] text-left">
                    <th className="border border-[#CBD5E1] px-2 py-1">Kode Titik</th>
                    <th className="border border-[#CBD5E1] px-2 py-1">Nama WHO</th>
                    <th className="border border-[#CBD5E1] px-2 py-1">Sisi</th>
                    <th className="border border-[#CBD5E1] px-2 py-1">
                      Kedalaman / Teknik
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visit.titik_akupunktur.map((t, i) => (
                    <tr key={i}>
                      <td className="border border-[#CBD5E1] px-2 py-1 font-mono-tabular font-bold">
                        {t.kode_titik}
                      </td>
                      <td className="border border-[#CBD5E1] px-2 py-1">
                        {t.nama_titik}
                      </td>
                      <td className="border border-[#CBD5E1] px-2 py-1">{t.sisi}</td>
                      <td className="border border-[#CBD5E1] px-2 py-1">
                        {t.kedalaman_teknik || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div className="mt-2.5 grid grid-cols-1 gap-1.5">
              <p>
                <strong>Edukasi / Home Program:</strong> {visit.edukasi_pasien || '-'}
              </p>
              <p>
                <strong>Rencana Kontrol Berikutnya:</strong>{' '}
                <span className="font-mono-tabular font-semibold">
                  {visit.rencana_kontrol ? formatDateIndo(visit.rencana_kontrol) : '-'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Doctor Signature */}
        <div className="avoid-break mt-10 flex justify-end">
          <div className="w-64 text-center text-xs">
            <p className="text-[#475569]">
              Dokter Penanggung Jawab Pelayanan,
            </p>
            <div className="h-16" />
            <p className="border-b border-[#0F172A] pb-0.5 font-bold">
              {settings.doctor_name || 'dr. Nama Dokter, Sp.Ak'}
            </p>
            {settings.sip_number && (
              <p className="mt-0.5 font-mono-tabular text-[11px] text-[#475569]">
                SIP: {settings.sip_number}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
