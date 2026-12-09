import { useMemo, useState } from 'react';
import {
  AlertCircle,
  FileText,
  MessageCircle,
  Plus,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import type { Patient } from '../../types/medical';
import {
  calculateAge,
  formatWhatsAppDisplay,
  isScreeningIncomplete,
  isWhatsAppSource,
  normalizeWhatsApp,
} from '../../utils/formatters';
import { EmptyState } from '../Common/EmptyState';
import { SafetyBadges } from '../Common/SafetyBadges';

interface PatientListProps {
  isConnected: boolean;
  loading: boolean;
  patients: Patient[];
  onAddPatient: () => void;
  onSelectPatient: (patient: Patient) => void;
  onQuickSoap: (patient: Patient) => void;
  onOpenSettings: () => void;
}

export function PatientList({
  isConnected,
  loading,
  patients,
  onAddPatient,
  onSelectPatient,
  onQuickSoap,
  onOpenSettings,
}: PatientListProps) {
  const [query, setQuery] = useState('');
  const [onlyIncompleteWa, setOnlyIncompleteWa] = useState(false);

  const incompleteCount = useMemo(
    () =>
      patients.filter(
        (p) => isWhatsAppSource(p.sumber_daftar) && isScreeningIncomplete(p)
      ).length,
    [patients]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = normalizeWhatsApp(q);
    return patients.filter((p) => {
      if (onlyIncompleteWa) {
        if (!isWhatsAppSource(p.sumber_daftar) || !isScreeningIncomplete(p)) {
          return false;
        }
      }
      if (!q) return true;
      return (
        p.id_pasien.toLowerCase().includes(q) ||
        p.nama_lengkap.toLowerCase().includes(q) ||
        p.no_wa.includes(q) ||
        (qDigits ? p.no_wa.includes(qDigits) : false)
      );
    });
  }, [patients, query, onlyIncompleteWa]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#0F172A]">
            Daftar Pasien &amp; Rekam Medis
          </h1>
          <p className="text-xs text-[#475569]">
            Pencarian instan berdasarkan No. RM, Nama, atau Nomor WhatsApp
          </p>
        </div>

        <button
          type="button"
          disabled={!isConnected}
          onClick={onAddPatient}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah Pasien Baru
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari No. RM (RM-2026...), Nama Lengkap, atau No. WA..."
            className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#0F766E] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setOnlyIncompleteWa((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
            onlyIncompleteWa
              ? 'border-[#B45309] bg-[#FFFBEB] text-[#B45309]'
              : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]'
          }`}
        >
          <AlertCircle className="h-3.5 w-3.5" />
          Pasien WA Belum Skrining
          <span className="rounded bg-black/5 px-1.5 py-0.5 font-mono-tabular text-[11px] font-bold">
            {incompleteCount}
          </span>
        </button>
      </div>

      {!isConnected ? (
        <EmptyState
          isDisconnected
          icon={<Users className="h-5 w-5" />}
          title="Database Pasien Belum Terhubung"
          description="Konfigurasikan URL Google Apps Script Web App di menu Pengaturan untuk mulai membaca dan menyimpan data pasien."
          onOpenSettings={onOpenSettings}
        />
      ) : loading && patients.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-xs text-[#475569]">
          Memuat daftar pasien dari Google Sheets...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={
            patients.length === 0
              ? 'Belum Ada Data Pasien'
              : 'Tidak Ada Pasien yang Cocok'
          }
          description={
            patients.length === 0
              ? 'Tambahkan pasien pertama secara manual atau tunggu pasien mendaftar melalui Chatbot WhatsApp n8n.'
              : 'Coba kata kunci lain atau matikan filter skrining belum lengkap.'
          }
          primaryActionLabel="Tambah Pasien Pertama"
          onPrimaryAction={onAddPatient}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                <th className="px-3.5 py-2.5">No. RM</th>
                <th className="px-3.5 py-2.5">Nama &amp; Usia</th>
                <th className="px-3.5 py-2.5">No. WhatsApp</th>
                <th className="px-3.5 py-2.5">Keamanan Klinis</th>
                <th className="px-3.5 py-2.5">Sumber</th>
                <th className="px-3.5 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.map((p) => {
                const isWa = isWhatsAppSource(p.sumber_daftar);
                const incomplete = isScreeningIncomplete(p);
                return (
                  <tr key={p.id_pasien} className="hover:bg-[#F8FAFC]/80">
                    <td className="whitespace-nowrap px-3.5 py-3 font-mono-tabular font-semibold text-[#0F766E]">
                      {p.id_pasien}
                    </td>
                    <td className="px-3.5 py-3">
                      <button
                        type="button"
                        onClick={() => onSelectPatient(p)}
                        className="font-semibold text-[#0F172A] hover:text-[#0F766E] hover:underline"
                      >
                        {p.nama_lengkap}
                      </button>
                      <div className="mt-0.5 text-[11px] text-[#475569]">
                        {p.jenis_kelamin || '-'} • {calculateAge(p.tanggal_lahir)}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-3 font-mono-tabular text-[#0F172A]">
                      {formatWhatsAppDisplay(p.no_wa)}
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <SafetyBadges patient={p} compact />
                        {incomplete ? (
                          <span className="inline-flex items-center gap-1 rounded border border-[#FDE68A] bg-[#FFFBEB] px-1.5 py-0.5 text-[11px] font-medium text-[#B45309]">
                            <AlertCircle className="h-3 w-3" />
                            Skrining Belum Lengkap
                          </span>
                        ) : (
                          !p.riwayat_alergi &&
                          p.konsumsi_antikoagulan === 'Tidak' &&
                          p.pengguna_pacemaker === 'Tidak' &&
                          p.status_hamil_menyusui === 'Tidak' && (
                            <span className="text-[11px] text-[#475569]">
                              Aman (Terskrining)
                            </span>
                          )
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-3">
                      {isWa ? (
                        <span className="inline-flex items-center gap-1 rounded border border-[#BBF7D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                          <MessageCircle className="h-3 w-3" />
                          WhatsApp n8n
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                          <UserCheck className="h-3 w-3" />
                          Klinik
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectPatient(p)}
                          className="rounded border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          Profil
                        </button>
                        <button
                          type="button"
                          onClick={() => onQuickSoap(p)}
                          className="inline-flex items-center gap-1 rounded bg-[#0F766E] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#115E59]"
                        >
                          <FileText className="h-3 w-3" />
                          SOAP
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
