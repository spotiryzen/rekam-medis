import { useState } from 'react';
import { X, Search, UserPlus } from 'lucide-react';
import type { Patient } from '../../types/medical';
import { formatWhatsAppDisplay, normalizeWhatsApp } from '../../utils/formatters';

interface WalkInModalProps {
  open: boolean;
  tanggal: string;
  patients: Patient[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    id_pasien?: string;
    nama_pasien: string;
    no_wa: string;
    keluhan_singkat: string;
    tanggal: string;
  }) => Promise<void>;
}

export function WalkInModal({
  open,
  tanggal,
  patients,
  submitting,
  onClose,
  onSubmit,
}: WalkInModalProps) {
  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [namaPasien, setNamaPasien] = useState('');
  const [noWa, setNoWa] = useState('');
  const [keluhan, setKeluhan] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const q = search.trim().toLowerCase();
  const matches = q
    ? patients
        .filter(
          (p) =>
            p.nama_lengkap.toLowerCase().includes(q) ||
            p.id_pasien.toLowerCase().includes(q) ||
            p.no_wa.includes(normalizeWhatsApp(q) || q)
        )
        .slice(0, 5)
    : [];

  const handleSelectExisting = (p: Patient) => {
    setSelectedPatient(p);
    setNamaPasien(p.nama_lengkap);
    setNoWa(p.no_wa);
    setSearch('');
  };

  const handleClearSelected = () => {
    setSelectedPatient(null);
    setNamaPasien('');
    setNoWa('');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!namaPasien.trim()) {
      setError('Nama pasien wajib diisi.');
      return;
    }
    try {
      await onSubmit({
        id_pasien: selectedPatient?.id_pasien,
        nama_pasien: namaPasien.trim(),
        no_wa: normalizeWhatsApp(noWa),
        keluhan_singkat: keluhan.trim(),
        tanggal,
      });
      setSelectedPatient(null);
      setNamaPasien('');
      setNoWa('');
      setKeluhan('');
      setSearch('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah antrean.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-lg rounded-lg border border-[#E2E8F0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#0F766E]" />
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Daftar Antrean Walk-in ({tanggal})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#475569] hover:bg-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4 p-5">
          {/* Quick search existing patient */}
          {!selectedPatient ? (
            <div>
              <label className="block text-xs font-medium text-[#475569]">
                Cari Pasien Lama (Opsional — by Nama, No. RM, atau No. WA)
              </label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Ketik nama / RM-2026... / 0812..."
                  className="w-full rounded-md border border-[#E2E8F0] bg-white py-2 pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              {matches.length > 0 && (
                <div className="mt-1 divide-y divide-[#E2E8F0] rounded-md border border-[#E2E8F0] bg-[#F8FAFC]">
                  {matches.map((p) => (
                    <button
                      key={p.id_pasien}
                      type="button"
                      onClick={() => handleSelectExisting(p)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-white"
                    >
                      <div>
                        <span className="font-semibold text-[#0F172A]">
                          {p.nama_lengkap}
                        </span>
                        <span className="ml-2 font-mono-tabular text-[11px] text-[#475569]">
                          {p.id_pasien}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-[11px] text-[#475569]">
                        {formatWhatsAppDisplay(p.no_wa)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-md border border-[#0F766E]/30 bg-[#F0FDFA] px-3 py-2 text-xs">
              <div>
                <span className="font-semibold text-[#0F766E]">Pasien Terpilih: </span>
                <span className="font-semibold text-[#0F172A]">
                  {selectedPatient.nama_lengkap}
                </span>{' '}
                <span className="font-mono-tabular text-[#475569]">
                  ({selectedPatient.id_pasien})
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearSelected}
                className="text-xs font-medium text-[#0F766E] underline"
              >
                Ganti
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Nama Lengkap <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                value={namaPasien}
                onChange={(e) => setNamaPasien(e.target.value)}
                disabled={Boolean(selectedPatient)}
                placeholder="Nama lengkap pasien"
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none disabled:bg-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Nomor WhatsApp
              </label>
              <input
                type="text"
                value={noWa}
                onChange={(e) => setNoWa(e.target.value)}
                placeholder="0812... / 62812..."
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
              <p className="mt-0.5 text-[11px] text-[#475569]">
                Otomatis dinormalisasi ke format <code className="font-mono-tabular">628...</code>
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0F172A]">
              Keluhan Singkat
            </label>
            <textarea
              rows={2}
              value={keluhan}
              onChange={(e) => setKeluhan(e.target.value)}
              placeholder="Contoh: Nyeri pinggang menjalar ke tungkai kanan 2 minggu"
              className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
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
              {submitting ? 'Menyimpan...' : 'Buat Nomor Antrean'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
