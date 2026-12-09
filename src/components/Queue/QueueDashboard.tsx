import { useMemo, useState } from 'react';
import {
  BellRing,
  Calendar,
  FileText,
  MessageCircle,
  Plus,
  Send,
  UserCheck,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import type { Patient, QueueItem, QueueReportResponse, QueueStatus } from '../../types/medical';
import {
  formatWhatsAppDisplay,
  isScreeningIncomplete,
  isWhatsAppSource,
} from '../../utils/formatters';
import { EmptyState } from '../Common/EmptyState';
import { SafetyBadges } from '../Common/SafetyBadges';

interface QueueDashboardProps {
  isConnected: boolean;
  loading: boolean;
  selectedDate: string;
  onDateChange: (date: string) => void;
  report: QueueReportResponse | null;
  patients: Patient[];
  actionBusyId: string | null;
  sendingReport: boolean;
  onOpenWalkIn: () => void;
  onOpenSettings: () => void;
  onCallPatient: (item: QueueItem) => void;
  onHandleSoap: (item: QueueItem) => void;
  onCancelQueue: (item: QueueItem) => void;
  onOpenPatientProfile: (idPasien: string) => void;
  onSendDailyReport: () => void;
}

const STATUS_STYLES: Record<QueueStatus, string> = {
  Menunggu: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]',
  Dipanggil: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  'Dalam Tindakan': 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
  Selesai: 'border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]',
  Batal: 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]',
};

export function QueueDashboard({
  isConnected,
  loading,
  selectedDate,
  onDateChange,
  report,
  patients,
  actionBusyId,
  sendingReport,
  onOpenWalkIn,
  onOpenSettings,
  onCallPatient,
  onHandleSoap,
  onCancelQueue,
  onOpenPatientProfile,
  onSendDailyReport,
}: QueueDashboardProps) {
  const [sourceFilter, setSourceFilter] = useState<'Semua' | 'WhatsApp n8n' | 'Walk-in Klinik'>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | QueueStatus>('Semua');

  const patientMap = useMemo(() => {
    const map = new Map<string, Patient>();
    patients.forEach((p) => {
      map.set(p.id_pasien, p);
      if (p.no_wa) map.set(`wa:${p.no_wa}`, p);
    });
    return map;
  }, [patients]);

  const items = report?.items || [];
  const summary = report?.summary || {
    tanggal: selectedDate,
    total: 0,
    whatsapp_n8n: 0,
    walk_in: 0,
    menunggu: 0,
    dipanggil: 0,
    dalam_tindakan: 0,
    selesai: 0,
    batal: 0,
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (sourceFilter === 'WhatsApp n8n' && !isWhatsAppSource(item.sumber_daftar)) {
        return false;
      }
      if (sourceFilter === 'Walk-in Klinik' && isWhatsAppSource(item.sumber_daftar)) {
        return false;
      }
      if (statusFilter !== 'Semua' && item.status_antrean !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [items, sourceFilter, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#0F172A]">
            Report Antrean &amp; Pendaftaran Harian
          </h1>
          <p className="text-xs text-[#475569]">
            Sinkronisasi langsung dengan Google Sheets &amp; Chatbot WhatsApp n8n
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!isConnected || sendingReport}
            onClick={onSendDailyReport}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5 text-[#15803D]" />
            {sendingReport ? 'Mengirim...' : 'Kirim Report Harian ke WA (n8n)'}
          </button>

          <button
            type="button"
            disabled={!isConnected}
            onClick={onOpenWalkIn}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Daftar Walk-in
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <MetricCard label="Total Antrean" value={summary.total} />
        <MetricCard
          label="Via WhatsApp n8n"
          value={summary.whatsapp_n8n}
          accent="wa"
        />
        <MetricCard label="Walk-in Klinik" value={summary.walk_in} />
        <MetricCard
          label="Sedang Menunggu"
          value={summary.menunggu + summary.dipanggil}
          sub={summary.dipanggil > 0 ? `${summary.dipanggil} dipanggil` : undefined}
        />
        <MetricCard
          label="Selesai Tindakan"
          value={summary.selesai}
          accent="teal"
          sub={
            summary.dalam_tindakan > 0
              ? `${summary.dalam_tindakan} dalam tindakan`
              : undefined
          }
        />
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-3">
          {/* Date selector */}
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#475569]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono-tabular text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          {/* Source Filter */}
          <div className="flex items-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-xs">
            {(['Semua', 'WhatsApp n8n', 'Walk-in Klinik'] as const).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={`rounded px-2.5 py-1 font-medium transition-colors ${
                  sourceFilter === src
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {src === 'WhatsApp n8n' ? 'WhatsApp' : src === 'Walk-in Klinik' ? 'Walk-in' : 'Semua'}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'Semua' | QueueStatus)}
            className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
          >
            <option value="Semua">Semua Status</option>
            <option value="Menunggu">Menunggu</option>
            <option value="Dipanggil">Dipanggil</option>
            <option value="Dalam Tindakan">Dalam Tindakan</option>
            <option value="Selesai">Selesai</option>
            <option value="Batal">Batal</option>
          </select>
        </div>

        <div className="font-mono-tabular text-xs text-[#475569]">
          Menampilkan <span className="font-semibold text-[#0F172A]">{filteredItems.length}</span> dari{' '}
          {items.length} antrean
        </div>
      </div>

      {/* Queue Table or Empty State */}
      {!isConnected ? (
        <EmptyState
          isDisconnected
          title="Google Sheet & n8n Belum Terhubung"
          description="Hubungkan URL Google Apps Script Web App dan API Secret Anda agar antrean dari Chatbot WhatsApp n8n dan pendaftaran klinik tersinkronisasi secara real-time."
          onOpenSettings={onOpenSettings}
        />
      ) : loading && items.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-xs text-[#475569]">
          Memuat daftar antrean dari Google Sheets...
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title={
            items.length === 0
              ? `Belum Ada Antrean pada ${selectedDate}`
              : 'Tidak Ada Antrean Sesuai Filter'
          }
          description={
            items.length === 0
              ? 'Pasien yang mendaftar lewat Chatbot WhatsApp n8n akan muncul otomatis di sini setiap 20 detik, atau Anda dapat menambahkan pasien walk-in sekarang.'
              : 'Ubah filter sumber daftar atau status antrean untuk melihat pasien lainnya.'
          }
          primaryActionLabel="Tambah Antrean Walk-in Pertama"
          onPrimaryAction={onOpenWalkIn}
          onOpenSettings={onOpenSettings}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                <th className="px-3.5 py-2.5">Antrean</th>
                <th className="px-3.5 py-2.5">Pasien &amp; No. WA</th>
                <th className="px-3.5 py-2.5">Keluhan Singkat</th>
                <th className="px-3.5 py-2.5">Sumber</th>
                <th className="px-3.5 py-2.5">Status</th>
                <th className="px-3.5 py-2.5 text-right">Aksi Klinis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredItems.map((item) => {
                const matchedPatient =
                  patientMap.get(item.id_pasien) ||
                  (item.no_wa ? patientMap.get(`wa:${item.no_wa}`) : undefined);
                const isWa = isWhatsAppSource(item.sumber_daftar);
                const incomplete = isScreeningIncomplete(matchedPatient);
                const busy = actionBusyId === item.id_antrean;

                return (
                  <tr
                    key={item.id_antrean}
                    className="hover:bg-[#F8FAFC]/80 transition-colors"
                  >
                    {/* Queue Number + Time */}
                    <td className="whitespace-nowrap px-3.5 py-3 align-top">
                      <span className="inline-block rounded border border-[#0F766E]/25 bg-[#F0FDFA] px-2 py-0.5 font-mono-tabular text-xs font-bold text-[#0F766E]">
                        {item.no_antrean}
                      </span>
                      {item.waktu_daftar && (
                        <div className="mt-1 font-mono-tabular text-[11px] text-[#475569]">
                          {item.waktu_daftar.slice(0, 5)}
                        </div>
                      )}
                    </td>

                    {/* Patient Name, RM, WA, Safety */}
                    <td className="px-3.5 py-3 align-top">
                      <div className="flex items-center gap-1.5">
                        {item.id_pasien && item.id_pasien.toUpperCase() !== 'BARU' ? (
                          <button
                            type="button"
                            onClick={() => onOpenPatientProfile(item.id_pasien)}
                            className="font-semibold text-[#0F172A] hover:text-[#0F766E] hover:underline"
                          >
                            {item.nama_pasien || '(Tanpa Nama)'}
                          </button>
                        ) : (
                          <span className="font-semibold text-[#0F172A]">
                            {item.nama_pasien || '(Tanpa Nama)'}
                          </span>
                        )}
                        {incomplete && (
                          <span
                            title="Skrining keamanan klinis (alergi/antikoagulan/pacemaker) belum lengkap"
                            className="inline-flex items-center gap-0.5 rounded border border-[#FDE68A] bg-[#FFFBEB] px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309]"
                          >
                            <AlertCircle className="h-2.5 w-2.5" />
                            Skrining
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono-tabular text-[11px] text-[#475569]">
                        <span>{item.id_pasien || 'BARU'}</span>
                        <span>•</span>
                        <span>{formatWhatsAppDisplay(item.no_wa)}</span>
                      </div>
                      {matchedPatient && (
                        <div className="mt-1">
                          <SafetyBadges patient={matchedPatient} compact />
                        </div>
                      )}
                    </td>

                    {/* Complaint */}
                    <td className="max-w-xs px-3.5 py-3 align-top text-[#0F172A]">
                      {item.keluhan_singkat ? (
                        <p className="line-clamp-2 leading-relaxed">
                          {item.keluhan_singkat}
                        </p>
                      ) : (
                        <span className="text-[#94A3B8]">—</span>
                      )}
                    </td>

                    {/* Source Badge */}
                    <td className="whitespace-nowrap px-3.5 py-3 align-top">
                      {isWa ? (
                        <span className="inline-flex items-center gap-1 rounded border border-[#BBF7D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                          <MessageCircle className="h-3 w-3" />
                          WhatsApp n8n
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                          <UserCheck className="h-3 w-3" />
                          Walk-in
                        </span>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="whitespace-nowrap px-3.5 py-3 align-top">
                      <span
                        className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${
                          STATUS_STYLES[item.status_antrean] || STATUS_STYLES.Menunggu
                        }`}
                      >
                        {item.status_antrean}
                      </span>
                      {item.waktu_selesai && (
                        <div className="mt-1 font-mono-tabular text-[10px] text-[#475569]">
                          Selesai {item.waktu_selesai.slice(0, 5)}
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="whitespace-nowrap px-3.5 py-3 text-right align-top">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {item.status_antrean !== 'Selesai' &&
                          item.status_antrean !== 'Batal' && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => onCallPatient(item)}
                                title="Panggil pasien & kirim notifikasi WhatsApp via n8n"
                                className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] disabled:opacity-50"
                              >
                                <BellRing className="h-3 w-3" />
                                Panggil
                              </button>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => onHandleSoap(item)}
                                className="inline-flex items-center gap-1 rounded bg-[#0F766E] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#115E59] disabled:opacity-50"
                              >
                                <FileText className="h-3 w-3" />
                                Tangani / SOAP
                              </button>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => onCancelQueue(item)}
                                title="Batalkan antrean"
                                className="rounded p-1.5 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] disabled:opacity-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        {item.status_antrean === 'Selesai' && item.id_pasien && (
                          <button
                            type="button"
                            onClick={() => onOpenPatientProfile(item.id_pasien)}
                            className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#475569] hover:text-[#0F766E]"
                          >
                            Lihat Profil
                          </button>
                        )}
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

function MetricCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: number;
  sub?: string;
  accent?: 'wa' | 'teal';
}) {
  const valueColor =
    accent === 'wa'
      ? 'text-[#15803D]'
      : accent === 'teal'
        ? 'text-[#0F766E]'
        : 'text-[#0F172A]';

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-3">
      <p className="text-[11px] font-medium text-[#475569]">{label}</p>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className={`font-mono-tabular text-2xl font-bold ${valueColor}`}>
          {value}
        </span>
        {sub && <span className="text-[11px] text-[#475569]">{sub}</span>}
      </div>
    </div>
  );
}
