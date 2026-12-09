import { useEffect, useState } from 'react';
import { X, ShieldAlert } from 'lucide-react';
import type { Gender, Patient } from '../../types/medical';
import { normalizeWhatsApp } from '../../utils/formatters';

interface PatientFormModalProps {
  open: boolean;
  initialPatient: Patient | null;
  submitting: boolean;
  onClose: () => void;
  onSave: (
    data: Omit<Patient, 'id_pasien' | 'created_at' | 'updated_at'> & {
      id_pasien?: string;
    }
  ) => Promise<void>;
}

const EMPTY_FORM = {
  nama_lengkap: '',
  tanggal_lahir: '',
  jenis_kelamin: '' as Gender,
  no_wa: '',
  alamat: '',
  riwayat_alergi: '',
  penyakit_penyerta: '',
  konsumsi_antikoagulan: 'Tidak',
  antikoagulan_obat: '',
  pengguna_pacemaker: 'Tidak',
  status_hamil_menyusui: 'Tidak',
  sumber_daftar: 'Klinik',
  catatan_khusus: '',
};

export function PatientFormModal({
  open,
  initialPatient,
  submitting,
  onClose,
  onSave,
}: PatientFormModalProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialPatient) {
      const antiRaw = initialPatient.konsumsi_antikoagulan || '';
      const isAntiYa = antiRaw.toLowerCase().startsWith('ya');
      const antiDetail = isAntiYa
        ? antiRaw.replace(/^ya\s*[-:,]?\s*/i, '').trim()
        : '';

      setForm({
        nama_lengkap: initialPatient.nama_lengkap || '',
        tanggal_lahir: initialPatient.tanggal_lahir || '',
        jenis_kelamin: initialPatient.jenis_kelamin || '',
        no_wa: initialPatient.no_wa || '',
        alamat: initialPatient.alamat || '',
        riwayat_alergi: initialPatient.riwayat_alergi || '',
        penyakit_penyerta: initialPatient.penyakit_penyerta || '',
        konsumsi_antikoagulan: isAntiYa ? 'Ya' : antiRaw || 'Tidak',
        antikoagulan_obat: antiDetail,
        pengguna_pacemaker: initialPatient.pengguna_pacemaker || 'Tidak',
        status_hamil_menyusui: initialPatient.status_hamil_menyusui || 'Tidak',
        sumber_daftar: initialPatient.sumber_daftar || 'Klinik',
        catatan_khusus: initialPatient.catatan_khusus || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, initialPatient]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.nama_lengkap.trim()) {
      setError('Nama lengkap pasien wajib diisi.');
      return;
    }

    const antikoagulanVal =
      form.konsumsi_antikoagulan === 'Ya' && form.antikoagulan_obat.trim()
        ? `Ya - ${form.antikoagulan_obat.trim()}`
        : form.konsumsi_antikoagulan;

    try {
      await onSave({
        id_pasien: initialPatient?.id_pasien,
        nama_lengkap: form.nama_lengkap.trim(),
        tanggal_lahir: form.tanggal_lahir,
        jenis_kelamin: form.jenis_kelamin,
        no_wa: normalizeWhatsApp(form.no_wa),
        alamat: form.alamat.trim(),
        riwayat_alergi: form.riwayat_alergi.trim(),
        penyakit_penyerta: form.penyakit_penyerta.trim(),
        konsumsi_antikoagulan: antikoagulanVal,
        pengguna_pacemaker: form.pengguna_pacemaker,
        status_hamil_menyusui: form.status_hamil_menyusui,
        sumber_daftar: form.sumber_daftar || 'Klinik',
        catatan_khusus: form.catatan_khusus.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data pasien.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-lg border border-[#E2E8F0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              {initialPatient
                ? `Edit Data Pasien (${initialPatient.id_pasien})`
                : 'Registrasi Pasien Baru'}
            </h2>
            <p className="text-[11px] text-[#475569]">
              Data identitas dan skrining kontraindikasi akupunktur medik
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#475569] hover:bg-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
          {/* Identity */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Nama Lengkap <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.nama_lengkap}
                onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Nomor WhatsApp
              </label>
              <input
                type="text"
                value={form.no_wa}
                onChange={(e) => setForm({ ...form, no_wa: e.target.value })}
                placeholder="0812... / 62812..."
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Tanggal Lahir
              </label>
              <input
                type="date"
                value={form.tanggal_lahir}
                onChange={(e) => setForm({ ...form, tanggal_lahir: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Jenis Kelamin
              </label>
              <select
                value={form.jenis_kelamin}
                onChange={(e) =>
                  setForm({ ...form, jenis_kelamin: e.target.value as Gender })
                }
                className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
              >
                <option value="">— Pilih —</option>
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0F172A]">
              Alamat Domisili
            </label>
            <input
              type="text"
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          {/* Clinical Safety Screening */}
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2]/50 p-3.5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#DC2626]">
              <ShieldAlert className="h-4 w-4" />
              Skrining Keamanan Klinis Akupunktur Medik
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Konsumsi Antikoagulan
                </label>
                <select
                  value={form.konsumsi_antikoagulan}
                  onChange={(e) =>
                    setForm({ ...form, konsumsi_antikoagulan: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                >
                  <option value="Tidak">Tidak</option>
                  <option value="Ya">Ya (Sebutkan obat)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Pengguna Pacemaker / ICD
                </label>
                <select
                  value={form.pengguna_pacemaker}
                  onChange={(e) =>
                    setForm({ ...form, pengguna_pacemaker: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                >
                  <option value="Tidak">Tidak</option>
                  <option value="Ya">Ya (Kontraindikasi EA)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Status Hamil / Menyusui
                </label>
                <select
                  value={form.status_hamil_menyusui}
                  onChange={(e) =>
                    setForm({ ...form, status_hamil_menyusui: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                >
                  <option value="Tidak">Tidak</option>
                  <option value="Ya">Ya</option>
                </select>
              </div>
            </div>

            {form.konsumsi_antikoagulan === 'Ya' && (
              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Nama Obat Antikoagulan / Antiplatelet
                </label>
                <input
                  type="text"
                  value={form.antikoagulan_obat}
                  onChange={(e) =>
                    setForm({ ...form, antikoagulan_obat: e.target.value })
                  }
                  placeholder="Contoh: Warfarin, Aspilet, Clopidogrel, Rivaroxaban"
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Riwayat Alergi (Obat / Logam / Plester)
                </label>
                <input
                  type="text"
                  value={form.riwayat_alergi}
                  onChange={(e) =>
                    setForm({ ...form, riwayat_alergi: e.target.value })
                  }
                  placeholder="Kosongkan atau isi 'Tidak ada'"
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Penyakit Penyerta (Komorbid)
                </label>
                <input
                  type="text"
                  value={form.penyakit_penyerta}
                  onChange={(e) =>
                    setForm({ ...form, penyakit_penyerta: e.target.value })
                  }
                  placeholder="Contoh: DM tipe 2, Hipertensi, Hemofilia"
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0F172A]">
              Catatan Khusus
            </label>
            <textarea
              rows={2}
              value={form.catatan_khusus}
              onChange={(e) =>
                setForm({ ...form, catatan_khusus: e.target.value })
              }
              placeholder="Catatan klinis tambahan (misal: riwayat vasovagal syncope / takut jarum)"
              className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#DC2626]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#E2E8F0] pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Data Pasien'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
