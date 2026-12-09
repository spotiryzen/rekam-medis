import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Copy,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import {
  THERAPY_MODALITIES,
  type AcupointEntry,
  type EaParameters,
  type EaWaveform,
  type Laterality,
  type MasterPoint,
  type Patient,
  type QueueItem,
  type VisitSOAP,
  type VisitStatus,
} from '../../types/medical';
import {
  calculateAge,
  formatWhatsAppDisplay,
  getTodayDateString,
  isScreeningIncomplete,
  isYesFlag,
} from '../../utils/formatters';
import { SafetyBadges } from '../Common/SafetyBadges';

interface SoapFormProps {
  patient: Patient;
  linkedQueue?: QueueItem | null;
  previousVisits: VisitSOAP[];
  editingVisit?: VisitSOAP | null;
  masterPoints: MasterPoint[];
  saving: boolean;
  onCancel: () => void;
  onSaveVisit: (
    payload: Omit<VisitSOAP, 'id_kunjungan' | 'created_at'>,
    editingId?: string
  ) => Promise<void>;
  onQuickSaveScreening: (patch: Partial<Patient> & { id_pasien: string }) => Promise<void>;
}

const DEFAULT_EA: EaParameters = {
  gelombang: 'Dense-Disperse',
  frekuensi_hz: '2/100',
  intensitas: 'Toleransi nyaman pasien (kontraksi fasikulasi ringan)',
  durasi_menit: 20,
};

export function SoapForm({
  patient,
  linkedQueue,
  previousVisits,
  editingVisit,
  masterPoints,
  saving,
  onCancel,
  onSaveVisit,
  onQuickSaveScreening,
}: SoapFormProps) {
  const latestPrevVisit = useMemo(() => {
    if (previousVisits.length === 0) return null;
    return [...previousVisits].sort((a, b) =>
      (b.tanggal_kunjungan + (b.created_at || '')).localeCompare(
        a.tanggal_kunjungan + (a.created_at || '')
      )
    )[0];
  }, [previousVisits]);

  // Form State
  const [tanggal, setTanggal] = useState(
    editingVisit?.tanggal_kunjungan || getTodayDateString()
  );
  const [sesiKe, setSesiKe] = useState<number>(
    editingVisit?.sesi_ke || (latestPrevVisit ? latestPrevVisit.sesi_ke + 1 : 1)
  );
  const [targetSesi, setTargetSesi] = useState<number>(
    editingVisit?.target_sesi || latestPrevVisit?.target_sesi || 6
  );

  // S - Subjective
  const [keluhanUtama, setKeluhanUtama] = useState(
    editingVisit?.keluhan_utama || linkedQueue?.keluhan_singkat || ''
  );
  const [anamnesisRps, setAnamnesisRps] = useState(editingVisit?.anamnesis_rps || '');
  const [vasAwal, setVasAwal] = useState<number>(editingVisit?.skor_nyeri_awal ?? 5);

  // O - Objective
  const [tdSistolik, setTdSistolik] = useState<string>(
    editingVisit?.td_sistolik !== undefined && editingVisit?.td_sistolik !== ''
      ? String(editingVisit.td_sistolik)
      : ''
  );
  const [tdDiastolik, setTdDiastolik] = useState<string>(
    editingVisit?.td_diastolik !== undefined && editingVisit?.td_diastolik !== ''
      ? String(editingVisit.td_diastolik)
      : ''
  );
  const [nadi, setNadi] = useState<string>(
    editingVisit?.nadi !== undefined && editingVisit?.nadi !== ''
      ? String(editingVisit.nadi)
      : ''
  );
  const [suhu, setSuhu] = useState<string>(
    editingVisit?.suhu !== undefined && editingVisit?.suhu !== ''
      ? String(editingVisit.suhu)
      : ''
  );
  const [pemeriksaanFisik, setPemeriksaanFisik] = useState(
    editingVisit?.pemeriksaan_fisik || ''
  );

  // A - Assessment
  const [diagnosisIcd10, setDiagnosisIcd10] = useState(
    editingVisit?.diagnosis_icd10 || latestPrevVisit?.diagnosis_icd10 || ''
  );
  const [diagnosisKerja, setDiagnosisKerja] = useState(
    editingVisit?.diagnosis_kerja || latestPrevVisit?.diagnosis_kerja || ''
  );

  // P - Plan & Acupuncture
  const [modalitas, setModalitas] = useState<string[]>(
    editingVisit?.modalitas_terapi || ['Manual Akupunktur']
  );
  const [eaParams, setEaParams] = useState<EaParameters>(
    editingVisit?.parameter_ea || DEFAULT_EA
  );
  const [acupoints, setAcupoints] = useState<AcupointEntry[]>(
    editingVisit?.titik_akupunktur && editingVisit.titik_akupunktur.length > 0
      ? editingVisit.titik_akupunktur
      : [{ kode_titik: '', nama_titik: '', sisi: 'Bilateral', kedalaman_teknik: '' }]
  );
  const [vasAkhir, setVasAkhir] = useState<number>(editingVisit?.skor_nyeri_akhir ?? 2);
  const [edukasi, setEdukasi] = useState(editingVisit?.edukasi_pasien || '');
  const [rencanaKontrol, setRencanaKontrol] = useState(
    editingVisit?.rencana_kontrol || ''
  );
  const [statusKunjungan, setStatusKunjungan] = useState<VisitStatus>(
    editingVisit?.status_kunjungan || 'Selesai'
  );

  // Autocomplete dropdown state per row
  const [activeRowIdx, setActiveRowIdx] = useState<number | null>(null);

  // Inline quick screening state for incomplete WhatsApp patients
  const incompleteScreening = isScreeningIncomplete(patient);
  const [showQuickScreen, setShowQuickScreen] = useState(false);
  const [qsDob, setQsDob] = useState(patient.tanggal_lahir || '');
  const [qsAlergi, setQsAlergi] = useState(patient.riwayat_alergi || '');
  const [qsAnti, setQsAnti] = useState(patient.konsumsi_antikoagulan || 'Tidak');
  const [qsPacemaker, setQsPacemaker] = useState(patient.pengguna_pacemaker || 'Tidak');
  const [qsHamil, setQsHamil] = useState(patient.status_hamil_menyusui || 'Tidak');
  const [savingQs, setSavingQs] = useState(false);

  const [formError, setFormError] = useState('');

  useEffect(() => {
    setQsDob(patient.tanggal_lahir || '');
    setQsAlergi(patient.riwayat_alergi || '');
    setQsAnti(patient.konsumsi_antikoagulan || 'Tidak');
    setQsPacemaker(patient.pengguna_pacemaker || 'Tidak');
    setQsHamil(patient.status_hamil_menyusui || 'Tidak');
  }, [patient]);

  const hasEa = modalitas.includes('Elektroakupunktur (EA)');
  const hasPacemaker = isYesFlag(patient.pengguna_pacemaker);
  const eaPacemakerConflict = hasEa && hasPacemaker;

  const toggleModality = (mod: string) => {
    setModalitas((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const handleCopyPreviousPoints = () => {
    if (!latestPrevVisit || latestPrevVisit.titik_akupunktur.length === 0) return;
    setAcupoints(
      latestPrevVisit.titik_akupunktur.map((t) => ({ ...t }))
    );
    if (latestPrevVisit.modalitas_terapi.length > 0) {
      setModalitas([...latestPrevVisit.modalitas_terapi]);
    }
    if (latestPrevVisit.parameter_ea) {
      setEaParams({ ...latestPrevVisit.parameter_ea });
    }
  };

  const addAcupointRow = () => {
    setAcupoints((prev) => [
      ...prev,
      { kode_titik: '', nama_titik: '', sisi: 'Bilateral', kedalaman_teknik: '' },
    ]);
  };

  const removeAcupointRow = (idx: number) => {
    setAcupoints((prev) =>
      prev.length <= 1
        ? [{ kode_titik: '', nama_titik: '', sisi: 'Bilateral', kedalaman_teknik: '' }]
        : prev.filter((_, i) => i !== idx)
    );
  };

  const updateAcupointRow = (
    idx: number,
    field: keyof AcupointEntry,
    value: string
  ) => {
    setAcupoints((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const selectMasterPoint = (idx: number, mp: MasterPoint) => {
    setAcupoints((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              kode_titik: mp.kode_titik,
              nama_titik: mp.nama_anatomi_who,
            }
          : row
      )
    );
    setActiveRowIdx(null);
  };

  const handleSaveQuickScreen = async () => {
    setSavingQs(true);
    try {
      await onQuickSaveScreening({
        id_pasien: patient.id_pasien,
        tanggal_lahir: qsDob,
        riwayat_alergi: qsAlergi.trim() || 'Tidak ada',
        konsumsi_antikoagulan: qsAnti,
        pengguna_pacemaker: qsPacemaker,
        status_hamil_menyusui: qsHamil,
      });
      setShowQuickScreen(false);
    } finally {
      setSavingQs(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!keluhanUtama.trim()) {
      setFormError('Keluhan utama wajib diisi.');
      return;
    }

    if (eaPacemakerConflict) {
      setFormError(
        'KONTRAINDIKASI ABSOLUT: Pasien menggunakan Pacemaker/ICD. Hapus centang Elektroakupunktur (EA) sebelum menyimpan tindakan.'
      );
      return;
    }

    const cleanedPoints = acupoints.filter(
      (p) => p.kode_titik.trim() || p.nama_titik.trim()
    );

    try {
      await onSaveVisit(
        {
          id_pasien: patient.id_pasien,
          id_antrean: editingVisit?.id_antrean || linkedQueue?.id_antrean || '',
          tanggal_kunjungan: tanggal,
          sesi_ke: Number(sesiKe) || 1,
          target_sesi: Number(targetSesi) || 6,
          keluhan_utama: keluhanUtama.trim(),
          anamnesis_rps: anamnesisRps.trim(),
          td_sistolik: tdSistolik === '' ? '' : Number(tdSistolik),
          td_diastolik: tdDiastolik === '' ? '' : Number(tdDiastolik),
          nadi: nadi === '' ? '' : Number(nadi),
          suhu: suhu === '' ? '' : Number(suhu),
          skor_nyeri_awal: vasAwal,
          skor_nyeri_akhir: vasAkhir,
          pemeriksaan_fisik: pemeriksaanFisik.trim(),
          diagnosis_icd10: diagnosisIcd10.trim().toUpperCase(),
          diagnosis_kerja: diagnosisKerja.trim(),
          modalitas_terapi: modalitas,
          parameter_ea: hasEa ? eaParams : null,
          titik_akupunktur: cleanedPoints,
          edukasi_pasien: edukasi.trim(),
          rencana_kontrol: rencanaKontrol,
          status_kunjungan: statusKunjungan,
        },
        editingVisit?.id_kunjungan
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan SOAP.');
    }
  };

  return (
    <div className="space-y-4 pb-10">
      {/* Sticky Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-[#E2E8F0] p-1.5 text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
            title="Kembali"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#0F766E]/25 bg-[#F0FDFA] px-2 py-0.5 font-mono-tabular text-xs font-bold text-[#0F766E]">
                {patient.id_pasien}
              </span>
              <h1 className="text-sm font-bold text-[#0F172A]">
                {patient.nama_lengkap}
              </h1>
              {linkedQueue && (
                <span className="rounded border border-[#BBF7D0] bg-[#ECFDF5] px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#15803D]">
                  Antrean {linkedQueue.no_antrean}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              {patient.jenis_kelamin || '-'} • {calculateAge(patient.tanggal_lahir)} •{' '}
              <span className="font-mono-tabular">
                {formatWhatsAppDisplay(patient.no_wa)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <label className="text-[#475569]">Tgl:</label>
            <input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono-tabular text-xs"
            />
          </div>
          <div className="flex items-center gap-1 text-xs">
            <label className="text-[#475569]">Sesi:</label>
            <input
              type="number"
              min={1}
              value={sesiKe}
              onChange={(e) => setSesiKe(Number(e.target.value))}
              className="w-12 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-1 text-center font-mono-tabular text-xs font-semibold"
            />
            <span className="text-[#475569]">/</span>
            <input
              type="number"
              min={1}
              value={targetSesi}
              onChange={(e) => setTargetSesi(Number(e.target.value))}
              className="w-12 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-1 text-center font-mono-tabular text-xs"
            />
          </div>
        </div>
      </div>

      {/* Patient Safety Banner */}
      <SafetyBadges patient={patient} />

      {/* Inline Quick Screening Reminder for WhatsApp New Patients */}
      {incompleteScreening && (
        <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#B45309]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span className="font-semibold">
                Skrining Keamanan Klinis Pasien Baru Belum Lengkap (Alergi / Antikoagulan / Pacemaker / Hamil).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowQuickScreen((v) => !v)}
              className="rounded bg-[#B45309] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#92400E]"
            >
              {showQuickScreen ? 'Tutup Form Skrining' : 'Lengkapi di Tempat'}
            </button>
          </div>

          {showQuickScreen && (
            <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#FDE68A] pt-3 sm:grid-cols-5">
              <div>
                <label className="block text-[11px] font-medium text-[#0F172A]">
                  Tgl Lahir
                </label>
                <input
                  type="date"
                  value={qsDob}
                  onChange={(e) => setQsDob(e.target.value)}
                  className="mt-0.5 w-full rounded border border-[#E2E8F0] bg-white px-2 py-1.5 font-mono-tabular text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#0F172A]">
                  Antikoagulan
                </label>
                <select
                  value={qsAnti.startsWith('Ya') ? 'Ya' : qsAnti || 'Tidak'}
                  onChange={(e) => setQsAnti(e.target.value)}
                  className="mt-0.5 w-full rounded border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs"
                >
                  <option value="Tidak">Tidak</option>
                  <option value="Ya">Ya</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#0F172A]">
                  Pacemaker
                </label>
                <select
                  value={qsPacemaker || 'Tidak'}
                  onChange={(e) => setQsPacemaker(e.target.value)}
                  className="mt-0.5 w-full rounded border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs"
                >
                  <option value="Tidak">Tidak</option>
                  <option value="Ya">Ya</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#0F172A]">
                  Hamil / Menyusui
                </label>
                <select
                  value={qsHamil || 'Tidak'}
                  onChange={(e) => setQsHamil(e.target.value)}
                  className="mt-0.5 w-full rounded border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs"
                >
                  <option value="Tidak">Tidak</option>
                  <option value="Ya">Ya</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#0F172A]">
                  Riwayat Alergi
                </label>
                <input
                  type="text"
                  value={qsAlergi}
                  onChange={(e) => setQsAlergi(e.target.value)}
                  placeholder="Tidak ada / ..."
                  className="mt-0.5 w-full rounded border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs"
                />
              </div>
              <div className="sm:col-span-5 flex justify-end">
                <button
                  type="button"
                  disabled={savingQs}
                  onClick={handleSaveQuickScreen}
                  className="inline-flex items-center gap-1 rounded bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {savingQs ? 'Menyimpan...' : 'Simpan Skrining ke Profil Pasien'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* S & O Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* S - Subjective */}
          <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-[#0F766E] text-[11px] text-white">
                S
              </span>
              Subjective (Anamnesis &amp; Nyeri Awal)
            </h2>

            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Keluhan Utama <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={keluhanUtama}
                onChange={(e) => setKeluhanUtama(e.target.value)}
                placeholder="Keluhan utama kunjungan ini..."
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Anamnesis / Riwayat Penyakit Sekarang (RPS)
              </label>
              <textarea
                rows={3}
                value={anamnesisRps}
                onChange={(e) => setAnamnesisRps(e.target.value)}
                placeholder="Onset, lokasi, penjalaran, faktor pemberat/peringan, respons terapi sesi sebelumnya..."
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F172A]">
                  Skor Nyeri Awal (VAS / NRS Pre-Terapi)
                </span>
                <span className="rounded bg-[#FEF2F2] px-2 py-0.5 font-mono-tabular text-sm font-bold text-[#DC2626]">
                  {vasAwal} / 10
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={vasAwal}
                onChange={(e) => setVasAwal(Number(e.target.value))}
                className="vas-slider mt-2 w-full"
              />
              <div className="mt-1 flex justify-between font-mono-tabular text-[10px] text-[#475569]">
                <span>0 (Tidak nyeri)</span>
                <span>5 (Sedang)</span>
                <span>10 (Nyeri tak tertahankan)</span>
              </div>
            </div>
          </section>

          {/* O - Objective & A - Assessment */}
          <div className="space-y-4">
            <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-[#0F766E] text-[11px] text-white">
                  O
                </span>
                Objective (Tanda Vital &amp; Pemeriksaan Fisik)
              </h2>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] font-medium text-[#475569]">
                    TD Sistolik
                  </label>
                  <input
                    type="number"
                    value={tdSistolik}
                    onChange={(e) => setTdSistolik(e.target.value)}
                    placeholder="120"
                    className="mt-1 w-full rounded-md border border-[#E2E8F0] px-2.5 py-1.5 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#475569]">
                    TD Diastolik
                  </label>
                  <input
                    type="number"
                    value={tdDiastolik}
                    onChange={(e) => setTdDiastolik(e.target.value)}
                    placeholder="80"
                    className="mt-1 w-full rounded-md border border-[#E2E8F0] px-2.5 py-1.5 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#475569]">
                    Nadi (x/mnt)
                  </label>
                  <input
                    type="number"
                    value={nadi}
                    onChange={(e) => setNadi(e.target.value)}
                    placeholder="76"
                    className="mt-1 w-full rounded-md border border-[#E2E8F0] px-2.5 py-1.5 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#475569]">
                    Suhu (°C)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={suhu}
                    onChange={(e) => setSuhu(e.target.value)}
                    placeholder="36.5"
                    className="mt-1 w-full rounded-md border border-[#E2E8F0] px-2.5 py-1.5 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Pemeriksaan Fisik Terfokus
                </label>
                <textarea
                  rows={2}
                  value={pemeriksaanFisik}
                  onChange={(e) => setPemeriksaanFisik(e.target.value)}
                  placeholder="ROM, palpasi myofascial trigger point, tes provokasi (SLR, Spurling, Phalen), neurologis lokal..."
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </section>

            {/* A - Assessment */}
            <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-[#0F766E] text-[11px] text-white">
                  A
                </span>
                Assessment (Diagnosis Kerja &amp; ICD-10)
              </h2>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A]">
                    Kode ICD-10
                  </label>
                  <input
                    type="text"
                    value={diagnosisIcd10}
                    onChange={(e) => setDiagnosisIcd10(e.target.value)}
                    placeholder="M54.5"
                    className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs uppercase focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#0F172A]">
                    Diagnosis Kerja
                  </label>
                  <input
                    type="text"
                    value={diagnosisKerja}
                    onChange={(e) => setDiagnosisKerja(e.target.value)}
                    placeholder="Contoh: Low Back Pain et causa Myofascial Pain Syndrome"
                    className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* P - Plan & Medical Acupuncture Procedure */}
        <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-[#0F766E] text-[11px] text-white">
                P
              </span>
              Plan &amp; Tindakan Akupunktur Medik
            </h2>

            {latestPrevVisit && latestPrevVisit.titik_akupunktur.length > 0 && (
              <button
                type="button"
                onClick={handleCopyPreviousPoints}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#0F766E]/30 bg-[#F0FDFA] px-3 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-[#CCFBF1]"
              >
                <Copy className="h-3.5 w-3.5" />
                Salin Titik dari Sesi Sebelumnya (Sesi {latestPrevVisit.sesi_ke})
              </button>
            )}
          </div>

          {/* Modalities Multi-select */}
          <div>
            <label className="block text-xs font-medium text-[#0F172A]">
              Modalitas Terapi (Pilih satu atau lebih)
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {THERAPY_MODALITIES.map((mod) => {
                const selected = modalitas.includes(mod);
                const isDanger = mod === 'Elektroakupunktur (EA)' && hasPacemaker;
                return (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => toggleModality(mod)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? isDanger
                          ? 'border-[#DC2626] bg-[#DC2626] text-white'
                          : 'border-[#0F766E] bg-[#0F766E] text-white'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0F766E]/50'
                    }`}
                  >
                    {mod}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hard Pacemaker + EA Warning */}
          {eaPacemakerConflict && (
            <div className="flex items-start gap-2.5 rounded-lg border-2 border-[#DC2626] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
              <div>
                <p className="font-bold text-[#DC2626]">
                  KONTRAINDIKASI ABSOLUT: ELEKTROAKUPUNKTUR PADA PENGGUNA PACEMAKER
                </p>
                <p className="mt-0.5">
                  Pasien tercatat sebagai pengguna Pacemaker / ICD. Stimulasi listrik (EA) dapat mengganggu fungsi alat pacu jantung. Harap batalkan pilihan Elektroakupunktur dan gunakan modalitas non-elektrik (Manual Akupunktur / Laserpunktur).
                </p>
              </div>
            </div>
          )}

          {/* Dynamic EA Parameters Panel */}
          {hasEa && !eaPacemakerConflict && (
            <div className="rounded-lg border border-[#99F6E4] bg-[#F0FDFA]/70 p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                <Zap className="h-3.5 w-3.5" />
                Parameter Elektroakupunktur (EA)
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] font-medium text-[#0F172A]">
                    Gelombang
                  </label>
                  <select
                    value={eaParams.gelombang}
                    onChange={(e) =>
                      setEaParams({
                        ...eaParams,
                        gelombang: e.target.value as EaWaveform,
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="Continuous">Continuous</option>
                    <option value="Dense-Disperse">Dense-Disperse (DD)</option>
                    <option value="Intermittent">Intermittent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#0F172A]">
                    Frekuensi (Hz)
                  </label>
                  <input
                    type="text"
                    value={eaParams.frekuensi_hz}
                    onChange={(e) =>
                      setEaParams({ ...eaParams, frekuensi_hz: e.target.value })
                    }
                    placeholder="2/100 Hz"
                    className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-mono-tabular text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#0F172A]">
                    Durasi (menit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={eaParams.durasi_menit}
                    onChange={(e) =>
                      setEaParams({
                        ...eaParams,
                        durasi_menit: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-mono-tabular text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#0F172A]">
                    Intensitas
                  </label>
                  <input
                    type="text"
                    value={eaParams.intensitas}
                    onChange={(e) =>
                      setEaParams({ ...eaParams, intensitas: e.target.value })
                    }
                    placeholder="Toleransi nyaman"
                    className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Dynamic Acupoint Builder */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#0F172A]">
                Daftar Titik Akupunktur (Acupoint Builder)
              </label>
              <button
                type="button"
                onClick={addAcupointRow}
                className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#0F766E] hover:border-[#0F766E]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Titik
              </button>
            </div>

            <div className="space-y-2">
              {acupoints.map((row, idx) => {
                const searchVal = row.kode_titik.trim().toLowerCase();
                const suggestions =
                  activeRowIdx === idx
                    ? masterPoints
                        .filter(
                          (mp) =>
                            !searchVal ||
                            mp.kode_titik.toLowerCase().includes(searchVal) ||
                            mp.nama_anatomi_who.toLowerCase().includes(searchVal) ||
                            mp.indikasi_klinis_singkat.toLowerCase().includes(searchVal)
                        )
                        .slice(0, 8)
                    : [];

                return (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 sm:grid-cols-12 sm:items-start"
                  >
                    {/* Kode Titik + Autocomplete */}
                    <div className="relative sm:col-span-2">
                      <label className="block text-[10px] font-medium uppercase text-[#475569]">
                        Kode Titik
                      </label>
                      <input
                        type="text"
                        value={row.kode_titik}
                        onFocus={() => setActiveRowIdx(idx)}
                        onBlur={() => setTimeout(() => setActiveRowIdx(null), 180)}
                        onChange={(e) =>
                          updateAcupointRow(idx, 'kode_titik', e.target.value.toUpperCase())
                        }
                        placeholder="LI4, ST36..."
                        className="mt-0.5 w-full rounded border border-[#E2E8F0] bg-white px-2 py-1.5 font-mono-tabular text-xs font-semibold uppercase focus:border-[#0F766E] focus:outline-none"
                      />
                      {suggestions.length > 0 && (
                        <div className="absolute left-0 top-full z-30 mt-1 max-h-48 w-72 overflow-y-auto rounded-md border border-[#CBD5E1] bg-white shadow-md">
                          {suggestions.map((mp) => (
                            <button
                              key={mp.id_titik}
                              type="button"
                              onMouseDown={() => selectMasterPoint(idx, mp)}
                              className="block w-full border-b border-[#F1F5F9] px-2.5 py-1.5 text-left hover:bg-[#F0FDFA]"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono-tabular text-xs font-bold text-[#0F766E]">
                                  {mp.kode_titik}
                                </span>
                                <span className="truncate text-[11px] font-medium text-[#0F172A]">
                                  {mp.nama_anatomi_who}
                                </span>
                              </div>
                              <p className="truncate text-[10px] text-[#475569]">
                                {mp.indikasi_klinis_singkat}
                              </p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Nama Titik */}
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-medium uppercase text-[#475569]">
                        Nama Anatomi WHO
                      </label>
                      <input
                        type="text"
                        value={row.nama_titik}
                        onChange={(e) =>
                          updateAcupointRow(idx, 'nama_titik', e.target.value)
                        }
                        placeholder="Hegu / Zusanli..."
                        className="mt-0.5 w-full rounded border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs focus:border-[#0F766E] focus:outline-none"
                      />
                    </div>

                    {/* Laterality */}
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-medium uppercase text-[#475569]">
                        Sisi / Lateralitas
                      </label>
                      <select
                        value={row.sisi}
                        onChange={(e) =>
                          updateAcupointRow(idx, 'sisi', e.target.value as Laterality)
                        }
                        className="mt-0.5 w-full rounded border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs focus:border-[#0F766E] focus:outline-none"
                      >
                        <option value="Bilateral">Bilateral</option>
                        <option value="Dextra">Dextra</option>
                        <option value="Sinistra">Sinistra</option>
                      </select>
                    </div>

                    {/* Depth / Technique */}
                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-medium uppercase text-[#475569]">
                        Kedalaman &amp; Teknik Penusukan
                      </label>
                      <input
                        type="text"
                        value={row.kedalaman_teknik}
                        onChange={(e) =>
                          updateAcupointRow(idx, 'kedalaman_teknik', e.target.value)
                        }
                        placeholder="0.5–1 cun, tegak lurus, retensi 20 mnt"
                        className="mt-0.5 w-full rounded border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs focus:border-[#0F766E] focus:outline-none"
                      />
                    </div>

                    {/* Remove button */}
                    <div className="flex justify-end sm:col-span-1 sm:pt-4">
                      <button
                        type="button"
                        onClick={() => removeAcupointRow(idx)}
                        className="rounded p-1.5 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        title="Hapus titik"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Post-Therapy VAS & Education */}
          <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 lg:grid-cols-2">
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F172A]">
                  Skor Nyeri Akhir (VAS / NRS Post-Terapi)
                </span>
                <span className="rounded bg-[#ECFDF5] px-2 py-0.5 font-mono-tabular text-sm font-bold text-[#0F766E]">
                  {vasAkhir} / 10
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={vasAkhir}
                onChange={(e) => setVasAkhir(Number(e.target.value))}
                className="vas-slider mt-2 w-full"
              />
              <div className="mt-1 flex justify-between font-mono-tabular text-[10px] text-[#475569]">
                <span>Delta: {vasAkhir - vasAwal > 0 ? `+${vasAkhir - vasAwal}` : vasAkhir - vasAwal}</span>
                <span>0 = Bebas Nyeri</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Rencana Tanggal Kontrol
                </label>
                <input
                  type="date"
                  value={rencanaKontrol}
                  onChange={(e) => setRencanaKontrol(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Status Kunjungan
                </label>
                <select
                  value={statusKunjungan}
                  onChange={(e) =>
                    setStatusKunjungan(e.target.value as VisitStatus)
                  }
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                >
                  <option value="Selesai">Selesai</option>
                  <option value="Observasi">Observasi</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0F172A]">
              Edukasi Pasien &amp; Home Program
            </label>
            <textarea
              rows={2}
              value={edukasi}
              onChange={(e) => setEdukasi(e.target.value)}
              placeholder="Kompres hangat, peregangan ringan, hindari angkat beban berat, istirahat cukup..."
              className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
            />
          </div>
        </section>

        {formError && (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#DC2626]">
            {formError}
          </div>
        )}

        {/* Footer Submit Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-4 py-3">
          <p className="text-xs text-[#475569]">
            {linkedQueue
              ? `Menyimpan SOAP ini akan otomatis mengubah status antrean ${linkedQueue.no_antrean} menjadi "Selesai".`
              : 'Rekam medis SOAP akan disimpan langsung ke tab Kunjungan_SOAP di Google Sheets.'}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || eaPacemakerConflict}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Menyimpan ke Google Sheet...' : 'Simpan Rekam Medis SOAP'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
