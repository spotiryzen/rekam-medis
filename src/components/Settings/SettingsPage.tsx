import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Link2,
  MessageCircle,
  Save,
  Server,
  Wrench,
} from 'lucide-react';
import type { ClinicSettings } from '../../types/medical';
import { sheetsApi } from '../../services/sheetsApi';
import { n8nWebhook } from '../../services/n8nWebhook';
import { normalizeWhatsApp } from '../../utils/formatters';

interface SettingsPageProps {
  settings: ClinicSettings;
  onSaveSettings: (next: ClinicSettings) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void;
  onDatabaseInitialized: () => Promise<void>;
}

export function SettingsPage({
  settings,
  onSaveSettings,
  onNotify,
  onDatabaseInitialized,
}: SettingsPageProps) {
  const [form, setForm] = useState<ClinicSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [testingSheet, setTestingSheet] = useState(false);
  const [initLoading, setInitLoading] = useState(false);
  const [testingN8n, setTestingN8n] = useState(false);
  const [sheetStatus, setSheetStatus] = useState<string>('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const normalized: ClinicSettings = {
        ...form,
        gas_url: form.gas_url.trim(),
        api_secret: form.api_secret.trim(),
        n8n_webhook_url: form.n8n_webhook_url.trim(),
        doctor_wa: normalizeWhatsApp(form.doctor_wa),
      };
      await onSaveSettings(normalized);
    } finally {
      setSaving(false);
    }
  };

  const handleTestSheet = async () => {
    setTestingSheet(true);
    setSheetStatus('');
    try {
      const res = await sheetsApi.testConnection({
        gas_url: form.gas_url.trim(),
        api_secret: form.api_secret.trim(),
      });
      const msg = res.initialized
        ? `Terhubung ke "${res.spreadsheet_name}" (5/5 tab lengkap).`
        : `Terhubung ke "${res.spreadsheet_name}", namun tab belum lengkap: ${res.missing_sheets.join(', ')}. Klik "Inisialisasi Struktur Sheet".`;
      setSheetStatus(msg);
      onNotify(res.initialized ? 'success' : 'warning', 'Test Koneksi Google Sheet', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Koneksi gagal.';
      setSheetStatus(msg);
      onNotify('error', 'Koneksi Google Sheet Gagal', msg);
    } finally {
      setTestingSheet(false);
    }
  };

  const handleInitDb = async () => {
    setInitLoading(true);
    try {
      const res = await sheetsApi.initDatabase({
        gas_url: form.gas_url.trim(),
        api_secret: form.api_secret.trim(),
      });
      onNotify(
        'success',
        'Struktur Google Sheet Siap',
        `Spreadsheet "${res.spreadsheet_name}". Tab dibuat: ${
          res.created_sheets.length > 0 ? res.created_sheets.join(', ') : 'sudah lengkap'
        }. Seed Master Titik: ${res.seeded_master_points}.`
      );
      await onDatabaseInitialized();
    } catch (err) {
      onNotify(
        'error',
        'Gagal Inisialisasi Sheet',
        err instanceof Error ? err.message : 'Terjadi kesalahan.'
      );
    } finally {
      setInitLoading(false);
    }
  };

  const handleTestWebhook = async () => {
    setTestingN8n(true);
    try {
      const res = await n8nWebhook.testWebhook(
        form.n8n_webhook_url.trim(),
        form.doctor_wa
      );
      onNotify(
        res.sent ? 'success' : res.skipped ? 'warning' : 'error',
        'Test Webhook WhatsApp n8n',
        res.message
      );
    } finally {
      setTestingN8n(false);
    }
  };

  return (
    <div className="space-y-4 pb-10">
      <div>
        <h1 className="text-lg font-bold tracking-tight text-[#0F172A]">
          Pengaturan Koneksi Google Sheet, n8n &amp; Profil Klinik
        </h1>
        <p className="text-xs text-[#475569]">
          Single Source of Truth untuk Web App Rekam Medis &amp; Chatbot WhatsApp n8n
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Section 1: Google Apps Script Bridge */}
        <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
            <Database className="h-4 w-4 text-[#0F766E]" />
            <h2 className="text-sm font-semibold text-[#0F172A]">
              1. Koneksi Google Sheets (Google Apps Script Web App API)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-[#0F172A]">
                URL Google Apps Script Web App
              </label>
              <input
                type="url"
                value={form.gas_url}
                onChange={(e) => setForm({ ...form, gas_url: e.target.value })}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                API Secret Token
              </label>
              <input
                type="password"
                value={form.api_secret}
                onChange={(e) => setForm({ ...form, api_secret: e.target.value })}
                placeholder="Token rahasia sesuai Code.gs"
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>

          {sheetStatus && (
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]">
              {sheetStatus}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={!form.gas_url.trim() || testingSheet}
              onClick={handleTestSheet}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E] disabled:opacity-50"
            >
              <Link2 className="h-3.5 w-3.5" />
              {testingSheet ? 'Menguji...' : 'Test Koneksi Sheet'}
            </button>

            <button
              type="button"
              disabled={!form.gas_url.trim() || initLoading}
              onClick={handleInitDb}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#0F766E]/30 bg-[#F0FDFA] px-3 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-[#CCFBF1] disabled:opacity-50"
            >
              <Wrench className="h-3.5 w-3.5" />
              {initLoading ? 'Menginisialisasi...' : 'Inisialisasi Struktur Sheet (5 Tab + 32 Titik)'}
            </button>
          </div>
        </section>

        {/* Section 2: n8n Outbound WhatsApp Webhook */}
        <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
            <MessageCircle className="h-4 w-4 text-[#15803D]" />
            <h2 className="text-sm font-semibold text-[#0F172A]">
              2. Integrasi Outbound WhatsApp via n8n Webhook
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-[#0F172A]">
                n8n Outbound Webhook URL (POST)
              </label>
              <input
                type="url"
                value={form.n8n_webhook_url}
                onChange={(e) =>
                  setForm({ ...form, n8n_webhook_url: e.target.value })
                }
                placeholder="https://n8n.domain-anda.com/webhook/spak-wa-outbound"
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[#475569]">
                Dipicu saat tombol <strong>Panggil</strong> (event <code className="font-mono-tabular">queue_called</code>) atau{' '}
                <strong>Kirim Report Harian ke WA</strong> (event <code className="font-mono-tabular">daily_queue_report</code>).
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Nomor WA Dokter / Admin (Tujuan Report)
              </label>
              <input
                type="text"
                value={form.doctor_wa}
                onChange={(e) => setForm({ ...form, doctor_wa: e.target.value })}
                placeholder="0812... / 62812..."
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <button
              type="button"
              disabled={!form.n8n_webhook_url.trim() || testingN8n}
              onClick={handleTestWebhook}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#BBF7D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#15803D] hover:bg-[#D1FAE5] disabled:opacity-50"
            >
              <Server className="h-3.5 w-3.5" />
              {testingN8n ? 'Mengirim Tes...' : 'Test Webhook WhatsApp n8n'}
            </button>
          </div>
        </section>

        {/* Section 3: Clinic & Doctor Profile (for A4 Medical Resume) */}
        <section className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
            <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
            <h2 className="text-sm font-semibold text-[#0F172A]">
              3. Profil Praktik Dokter Sp.Ak (Untuk Kop Cetak Resume Medis)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Nama Dokter Sp.Ak
              </label>
              <input
                type="text"
                value={form.doctor_name}
                onChange={(e) => setForm({ ...form, doctor_name: e.target.value })}
                placeholder="dr. Nama Lengkap, Sp.Ak"
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Nomor SIP
              </label>
              <input
                type="text"
                value={form.sip_number}
                onChange={(e) => setForm({ ...form, sip_number: e.target.value })}
                placeholder="SIP. 440/..."
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Nama Klinik / Tempat Praktik
              </label>
              <input
                type="text"
                value={form.clinic_name}
                onChange={(e) => setForm({ ...form, clinic_name: e.target.value })}
                placeholder="Klinik Spesialis Akupunktur Medik"
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F172A]">
                Telepon / WA Klinik
              </label>
              <input
                type="text"
                value={form.clinic_phone}
                onChange={(e) => setForm({ ...form, clinic_phone: e.target.value })}
                placeholder="021-... / 0812..."
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 font-mono-tabular text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#0F172A]">
                Alamat Praktik
              </label>
              <input
                type="text"
                value={form.clinic_address}
                onChange={(e) =>
                  setForm({ ...form, clinic_address: e.target.value })
                }
                placeholder="Jl. ..."
                className="mt-1 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-xs focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>
    </div>
  );
}
