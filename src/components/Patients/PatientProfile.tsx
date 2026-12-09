import { useMemo } from 'react';
import {
  ArrowLeft,
  Calendar,
  Edit3,
  FilePlus2,
  Printer,
  AlertCircle,
  Activity,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Patient, VisitSOAP } from '../../types/medical';
import {
  calculateAge,
  formatDateIndo,
  formatWhatsAppDisplay,
  isScreeningIncomplete,
} from '../../utils/formatters';
import { SafetyBadges } from '../Common/SafetyBadges';

interface PatientProfileProps {
  patient: Patient;
  visits: VisitSOAP[];
  loadingVisits: boolean;
  onBack: () => void;
  onEditPatient: () => void;
  onNewSoap: () => void;
  onEditSoap: (visit: VisitSOAP) => void;
  onPrintResume: (visit: VisitSOAP) => void;
}

export function PatientProfile({
  patient,
  visits,
  loadingVisits,
  onBack,
  onEditPatient,
  onNewSoap,
  onEditSoap,
  onPrintResume,
}: PatientProfileProps) {
  const incomplete = isScreeningIncomplete(patient);

  // Chronological chart data (oldest -> newest)
  const chartData = useMemo(() => {
    return [...visits]
      .sort((a, b) =>
        (a.tanggal_kunjungan + (a.created_at || '')).localeCompare(
          b.tanggal_kunjungan + (b.created_at || '')
        )
      )
      .map((v) => ({
        label: `Sesi ${v.sesi_ke} (${formatDateIndo(v.tanggal_kunjungan)})`,
        shortLabel: `S${v.sesi_ke}`,
        vasAwal: v.skor_nyeri_awal,
        vasAkhir: v.skor_nyeri_akhir,
      }));
  }, [visits]);

  return (
    <div className="space-y-4">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Daftar Pasien
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onEditPatient}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Identitas &amp; Skrining
          </button>
          <button
            type="button"
            onClick={onNewSoap}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59]"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Input Kunjungan / SOAP Baru
          </button>
        </div>
      </div>

      {/* Patient Clinical Header Card */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#0F766E]/25 bg-[#F0FDFA] px-2 py-0.5 font-mono-tabular text-xs font-bold text-[#0F766E]">
                {patient.id_pasien}
              </span>
              <h1 className="text-lg font-bold text-[#0F172A]">
                {patient.nama_lengkap}
              </h1>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569]">
              <span>
                Usia:{' '}
                <strong className="font-mono-tabular text-[#0F172A]">
                  {calculateAge(patient.tanggal_lahir)}
                </strong>{' '}
                ({patient.tanggal_lahir ? formatDateIndo(patient.tanggal_lahir) : 'Tgl lahir belum diisi'})
              </span>
              <span>
                Jenis Kelamin:{' '}
                <strong className="text-[#0F172A]">
                  {patient.jenis_kelamin === 'L'
                    ? 'Laki-laki'
                    : patient.jenis_kelamin === 'P'
                      ? 'Perempuan'
                      : '-'}
                </strong>
              </span>
              <span>
                WhatsApp:{' '}
                <strong className="font-mono-tabular text-[#0F172A]">
                  {formatWhatsAppDisplay(patient.no_wa)}
                </strong>
              </span>
            </div>
            {(patient.alamat || patient.penyakit_penyerta || patient.catatan_khusus) && (
              <div className="mt-2 grid grid-cols-1 gap-1.5 border-t border-[#E2E8F0] pt-2 text-xs text-[#475569] sm:grid-cols-3">
                <div>
                  <span className="font-medium text-[#0F172A]">Alamat: </span>
                  {patient.alamat || '-'}
                </div>
                <div>
                  <span className="font-medium text-[#0F172A]">Komorbid: </span>
                  {patient.penyakit_penyerta || '-'}
                </div>
                <div>
                  <span className="font-medium text-[#0F172A]">Catatan: </span>
                  {patient.catatan_khusus || '-'}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Safety Alerts */}
        <div className="mt-3 space-y-2">
          <SafetyBadges patient={patient} />
          {incomplete && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-xs text-[#B45309]">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>
                  Pasien ini belum memiliki data skrining keamanan lengkap (tanggal lahir, antikoagulan, pacemaker, atau status kehamilan).
                </span>
              </div>
              <button
                type="button"
                onClick={onEditPatient}
                className="rounded bg-[#B45309] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#92400E]"
              >
                Lengkapi Sekarang
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Pain Progression Chart (Recharts) */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#0F766E]" />
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Grafik Perkembangan Skor Nyeri (VAS / NRS 0–10)
            </h2>
          </div>
          <span className="font-mono-tabular text-xs text-[#475569]">
            {visits.length} kunjungan tercatat
          </span>
        </div>

        {chartData.length === 0 ? (
          <div className="rounded border border-dashed border-[#E2E8F0] bg-[#F8FAFC] py-8 text-center text-xs text-[#475569]">
            Grafik perkembangan VAS Awal vs VAS Akhir akan tampil otomatis setelah kunjungan SOAP pertama disimpan.
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  domain={[0, 10]}
                  ticks={[0, 2, 4, 6, 8, 10]}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  contentStyle={{
                    fontSize: '12px',
                    borderColor: '#E2E8F0',
                    borderRadius: '6px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="vasAwal"
                  name="VAS Awal (Pre-Terapi)"
                  stroke="#DC2626"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="vasAkhir"
                  name="VAS Akhir (Post-Terapi)"
                  stroke="#0F766E"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Visit History Timeline */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Riwayat Kunjungan &amp; Terapi Akupunktur (SOAP)
          </h2>
        </div>

        {loadingVisits ? (
          <div className="py-8 text-center text-xs text-[#475569]">
            Memuat riwayat kunjungan...
          </div>
        ) : visits.length === 0 ? (
          <div className="rounded border border-dashed border-[#E2E8F0] bg-[#F8FAFC] py-8 text-center text-xs text-[#475569]">
            Belum ada riwayat kunjungan SOAP untuk pasien ini.
          </div>
        ) : (
          <div className="space-y-3">
            {visits.map((v) => (
              <div
                key={v.id_kunjungan}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#0F766E] px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-white">
                      Sesi {v.sesi_ke}/{v.target_sesi}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-xs font-medium text-[#0F172A]">
                      <Calendar className="h-3 w-3 text-[#475569]" />
                      {formatDateIndo(v.tanggal_kunjungan)}
                    </span>
                    {v.diagnosis_icd10 && (
                      <span className="rounded border border-[#CBD5E1] bg-white px-1.5 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#0F172A]">
                        {v.diagnosis_icd10}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-[#0F172A]">
                      {v.diagnosis_kerja || v.keluhan_utama}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditSoap(v)}
                      className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#475569] hover:text-[#0F172A]"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onPrintResume(v)}
                      className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F766E] hover:border-[#0F766E]"
                    >
                      <Printer className="h-3 w-3" />
                      Cetak Resume Medis
                    </button>
                  </div>
                </div>

                {/* Vitals & VAS Strip */}
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tabular text-[11px] text-[#475569]">
                  <span>
                    VAS: <strong className="text-[#DC2626]">{v.skor_nyeri_awal}</strong> →{' '}
                    <strong className="text-[#0F766E]">{v.skor_nyeri_akhir}</strong>
                  </span>
                  {(v.td_sistolik || v.td_diastolik) && (
                    <span>
                      TD: <strong className="text-[#0F172A]">{v.td_sistolik}/{v.td_diastolik}</strong> mmHg
                    </span>
                  )}
                  {v.nadi !== '' && (
                    <span>
                      Nadi: <strong className="text-[#0F172A]">{v.nadi}</strong> x/mnt
                    </span>
                  )}
                  {v.suhu !== '' && (
                    <span>
                      Suhu: <strong className="text-[#0F172A]">{v.suhu}</strong> °C
                    </span>
                  )}
                </div>

                {/* Modalities & Acupoints */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {v.modalitas_terapi.map((m) => (
                    <span
                      key={m}
                      className="rounded border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 text-[11px] font-medium text-[#0F766E]"
                    >
                      {m}
                    </span>
                  ))}
                  {v.titik_akupunktur.map((t, idx) => (
                    <span
                      key={`${t.kode_titik}-${idx}`}
                      className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono-tabular text-[11px] text-[#0F172A]"
                    >
                      <strong>{t.kode_titik}</strong> ({t.sisi.slice(0, 3)})
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
