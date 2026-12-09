import { useMemo, useState } from 'react';
import { BookOpen, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import type { MasterPoint } from '../../types/medical';
import { EmptyState } from '../Common/EmptyState';

interface MasterPointsPageProps {
  isConnected: boolean;
  loading: boolean;
  points: MasterPoint[];
  onCreate: (data: Omit<MasterPoint, 'id_titik'>) => Promise<void>;
  onUpdate: (data: MasterPoint) => Promise<void>;
  onDelete: (id_titik: string) => Promise<void>;
  onOpenSettings: () => void;
}

export function MasterPointsPage({
  isConnected,
  loading,
  points,
  onCreate,
  onUpdate,
  onDelete,
  onOpenSettings,
}: MasterPointsPageProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MasterPoint | null>(null);
  const [kode, setKode] = useState('');
  const [nama, setNama] = useState('');
  const [indikasi, setIndikasi] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return points;
    return points.filter(
      (p) =>
        p.kode_titik.toLowerCase().includes(q) ||
        p.nama_anatomi_who.toLowerCase().includes(q) ||
        p.indikasi_klinis_singkat.toLowerCase().includes(q)
    );
  }, [points, search]);

  const openAdd = () => {
    setEditing(null);
    setKode('');
    setNama('');
    setIndikasi('');
    setModalOpen(true);
  };

  const openEdit = (pt: MasterPoint) => {
    setEditing(pt);
    setKode(pt.kode_titik);
    setNama(pt.nama_anatomi_who);
    setIndikasi(pt.indikasi_klinis_singkat);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kode.trim()) return;
    setSubmitting(true);
    try {
      if (editing) {
        await onUpdate({
          id_titik: editing.id_titik,
          kode_titik: kode.trim().toUpperCase(),
          nama_anatomi_who: nama.trim(),
          indikasi_klinis_singkat: indikasi.trim(),
        });
      } else {
        await onCreate({
          kode_titik: kode.trim().toUpperCase(),
          nama_anatomi_who: nama.trim(),
          indikasi_klinis_singkat: indikasi.trim(),
        });
      }
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#0F172A]">
            Master Titik Akupunktur (WHO)
          </h1>
          <p className="text-xs text-[#475569]">
            Referensi autocomplete untuk Acupoint Builder di form SOAP
          </p>
        </div>

        <button
          type="button"
          disabled={!isConnected}
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah Titik Baru
        </button>
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode (LI4, ST36, GV20), nama WHO, atau indikasi..."
            className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs focus:border-[#0F766E] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {!isConnected ? (
        <EmptyState
          isDisconnected
          icon={<BookOpen className="h-5 w-5" />}
          title="Master Titik Belum Terhubung"
          description="Hubungkan Google Sheet dan jalankan Inisialisasi Struktur Sheet untuk mengisi ~32 titik akupunktur medik standar WHO secara otomatis."
          onOpenSettings={onOpenSettings}
        />
      ) : loading && points.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-xs text-[#475569]">
          Memuat daftar master titik...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="Master Titik Kosong"
          description="Jalankan Inisialisasi Struktur Sheet di Pengaturan untuk seed 32 titik standar WHO, atau tambahkan titik secara manual."
          primaryActionLabel="Tambah Titik Pertama"
          onPrimaryAction={openAdd}
          onOpenSettings={onOpenSettings}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                <th className="px-3.5 py-2.5">Kode Titik</th>
                <th className="px-3.5 py-2.5">Nama Anatomi WHO</th>
                <th className="px-3.5 py-2.5">Indikasi Klinis Singkat</th>
                <th className="px-3.5 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.map((pt) => (
                <tr key={pt.id_titik} className="hover:bg-[#F8FAFC]/80">
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono-tabular font-bold text-[#0F766E]">
                    {pt.kode_titik}
                  </td>
                  <td className="px-3.5 py-2.5 font-medium text-[#0F172A]">
                    {pt.nama_anatomi_who}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#475569]">
                    {pt.indikasi_klinis_singkat}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(pt)}
                        className="rounded p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                        title="Edit titik"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(pt.id_titik)}
                        className="rounded p-1.5 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        title="Hapus titik"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Add / Edit Point */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                {editing ? `Edit Titik ${editing.kode_titik}` : 'Tambah Titik Akupunktur'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-[#475569] hover:bg-[#F8FAFC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 p-5">
              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Kode Titik WHO <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={kode}
                  onChange={(e) => setKode(e.target.value.toUpperCase())}
                  placeholder="Contoh: LI4, ST36, EX-HN3"
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs uppercase focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Nama Anatomi WHO
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Hegu (Large Intestine 4)"
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Indikasi Klinis Singkat
                </label>
                <textarea
                  rows={2}
                  value={indikasi}
                  onChange={(e) => setIndikasi(e.target.value)}
                  placeholder="Contoh: Analgesik umum, nyeri kepala, nyeri wajah..."
                  className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#475569]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Titik'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
