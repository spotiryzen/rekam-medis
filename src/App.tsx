import { useCallback, useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import type {
  AppView,
  ClinicSettings,
  MasterPoint,
  Patient,
  QueueItem,
  QueueReportResponse,
  VisitSOAP,
} from './types/medical';
import {
  isGasConfigured,
  loadLocalSettings,
  saveLocalSettings,
  sheetsApi,
} from './services/sheetsApi';
import { n8nWebhook } from './services/n8nWebhook';
import {
  formatTimeNow,
  formatWhatsAppDisplay,
  getTodayDateString,
  normalizeWhatsApp,
} from './utils/formatters';
import { Sidebar } from './components/Layout/Sidebar';
import { Header } from './components/Layout/Header';
import { QueueDashboard } from './components/Queue/QueueDashboard';
import { WalkInModal } from './components/Queue/WalkInModal';
import { PatientList } from './components/Patients/PatientList';
import { PatientFormModal } from './components/Patients/PatientFormModal';
import { PatientProfile } from './components/Patients/PatientProfile';
import { SoapForm } from './components/SOAP/SoapForm';
import { MasterPointsPage } from './components/MasterPoints/MasterPointsPage';
import { SettingsPage } from './components/Settings/SettingsPage';
import { MedicalResumePrint } from './components/Print/MedicalResumePrint';
import { ToastContainer, type ToastMessage } from './components/Common/Toast';

export default function App() {
  const [settings, setSettings] = useState<ClinicSettings>(() => loadLocalSettings());
  const isConnected = isGasConfigured(settings);

  const [activeView, setActiveView] = useState<AppView>('queue');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateString());

  // Core data from Google Sheets (zero fake/dummy data)
  const [queueReport, setQueueReport] = useState<QueueReportResponse | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [masterPoints, setMasterPoints] = useState<MasterPoint[]>([]);
  const [patientVisits, setPatientVisits] = useState<VisitSOAP[]>([]);

  // Active selections
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [activeQueueForSoap, setActiveQueueForSoap] = useState<QueueItem | null>(null);
  const [editingVisit, setEditingVisit] = useState<VisitSOAP | null>(null);
  const [printVisit, setPrintVisit] = useState<VisitSOAP | null>(null);

  // Modals
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [soapPickerOpen, setSoapPickerOpen] = useState(false);
  const [soapPickerQuery, setSoapPickerQuery] = useState('');

  // Loading & Sync states
  const [syncing, setSyncing] = useState(false);
  const [loadingVisits, setLoadingVisits] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [sendingReport, setSendingReport] = useState(false);
  const [autoPoll, setAutoPoll] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState('');

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load core tables (Queue + Patients + Master Points)
  const syncCoreData = useCallback(
    async (silent = false) => {
      if (!isGasConfigured(settings)) return;
      if (!silent) setSyncing(true);
      try {
        const [qRes, pRes, mpRes] = await Promise.all([
          sheetsApi.getQueueReport(selectedDate),
          sheetsApi.getPatients(),
          sheetsApi.getMasterPoints(),
        ]);
        setQueueReport(qRes);
        setPatients(pRes);
        setMasterPoints(mpRes);
        setLastSyncedAt(formatTimeNow());

        // Keep selectedPatient fresh if open
        setSelectedPatient((curr) =>
          curr ? pRes.find((p) => p.id_pasien === curr.id_pasien) || curr : null
        );
      } catch (err) {
        if (!silent) {
          notify(
            'error',
            'Gagal Sinkronisasi Google Sheet',
            err instanceof Error ? err.message : 'Periksa URL & API Secret di Pengaturan.'
          );
        }
      } finally {
        if (!silent) setSyncing(false);
      }
    },
    [selectedDate, settings, notify]
  );

  // Initial load & date change
  useEffect(() => {
    if (isConnected) {
      syncCoreData(false);
    }
  }, [isConnected, selectedDate, syncCoreData]);

  // Auto-polling every 20 seconds on Queue / Patients view
  useEffect(() => {
    if (!isConnected || !autoPoll) return;
    if (activeView !== 'queue' && activeView !== 'patients') return;

    const timer = setInterval(() => {
      syncCoreData(true);
    }, 20000);

    return () => clearInterval(timer);
  }, [isConnected, autoPoll, activeView, syncCoreData]);

  // Load visits for a specific patient
  const loadPatientVisits = useCallback(
    async (idPasien: string) => {
      setLoadingVisits(true);
      try {
        const list = await sheetsApi.getVisits(idPasien);
        setPatientVisits(list);
      } catch (err) {
        notify(
          'error',
          'Gagal Memuat Riwayat SOAP',
          err instanceof Error ? err.message : undefined
        );
      } finally {
        setLoadingVisits(false);
      }
    },
    [notify]
  );

  // --- Queue Handlers ---
  const handleAddWalkIn = async (payload: {
    id_pasien?: string;
    nama_pasien: string;
    no_wa: string;
    keluhan_singkat: string;
    tanggal: string;
  }) => {
    setSubmitting(true);
    try {
      const res = await sheetsApi.addWalkInQueue(payload);
      notify(
        'success',
        `Antrean ${res.no_antrean} Dibuat`,
        `${res.queue.nama_pasien} (${res.id_pasien})`
      );
      await syncCoreData(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCallPatient = async (item: QueueItem) => {
    setActionBusyId(item.id_antrean);
    try {
      await sheetsApi.updateQueueStatus(item.id_antrean, 'Dipanggil');
      const whRes = await n8nWebhook.notifyQueueCalled(item);
      if (whRes.sent) {
        notify(
          'success',
          `Antrean ${item.no_antrean} Dipanggil`,
          `Notifikasi WhatsApp dikirim ke ${item.nama_pasien} via n8n.`
        );
      } else if (whRes.skipped) {
        notify(
          'info',
          `Antrean ${item.no_antrean} Dipanggil`,
          'Status Sheet diperbarui. Atur n8n Webhook URL di Pengaturan agar WA otomatis terkirim.'
        );
      } else {
        notify('warning', `Antrean ${item.no_antrean} Dipanggil (WA Gagal)`, whRes.message);
      }
      await syncCoreData(true);
    } catch (err) {
      notify(
        'error',
        'Gagal Memanggil Antrean',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCancelQueue = async (item: QueueItem) => {
    if (!window.confirm(`Batalkan antrean ${item.no_antrean} (${item.nama_pasien})?`)) {
      return;
    }
    setActionBusyId(item.id_antrean);
    try {
      await sheetsApi.updateQueueStatus(item.id_antrean, 'Batal');
      notify('info', `Antrean ${item.no_antrean} Dibatalkan`);
      await syncCoreData(true);
    } catch (err) {
      notify(
        'error',
        'Gagal Membatalkan Antrean',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handleOpenSoapFromQueue = async (item: QueueItem) => {
    setActionBusyId(item.id_antrean);
    try {
      await sheetsApi.updateQueueStatus(item.id_antrean, 'Dalam Tindakan');
      let patient =
        patients.find((p) => p.id_pasien === item.id_pasien) ||
        patients.find((p) => item.no_wa && p.no_wa === item.no_wa) ||
        null;

      // If row was added directly by n8n Google Sheets Node without creating Pasien row yet
      if (!patient) {
        patient = await sheetsApi.createPatient({
          nama_lengkap: item.nama_pasien || 'Pasien WhatsApp',
          tanggal_lahir: '',
          jenis_kelamin: '',
          no_wa: item.no_wa,
          alamat: '',
          riwayat_alergi: '',
          penyakit_penyerta: '',
          konsumsi_antikoagulan: '',
          pengguna_pacemaker: '',
          status_hamil_menyusui: '',
          sumber_daftar: item.sumber_daftar || 'WhatsApp n8n',
          catatan_khusus: '',
        });
        setPatients((prev) => [patient!, ...prev]);
      }

      setSelectedPatient(patient);
      setActiveQueueForSoap(item);
      setEditingVisit(null);
      await loadPatientVisits(patient.id_pasien);
      setActiveView('soap_form');
    } catch (err) {
      notify(
        'error',
        'Gagal Membuka Form SOAP',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSendDailyReport = async () => {
    if (!queueReport) return;
    setSendingReport(true);
    try {
      const res = await n8nWebhook.sendDailyQueueReport(queueReport);
      notify(
        res.sent ? 'success' : res.skipped ? 'warning' : 'error',
        'Report Harian WhatsApp (n8n)',
        res.message
      );
    } finally {
      setSendingReport(false);
    }
  };

  // --- Patient Handlers ---
  const handleOpenPatientProfile = async (patientOrId: Patient | string) => {
    const p =
      typeof patientOrId === 'string'
        ? patients.find((x) => x.id_pasien === patientOrId)
        : patientOrId;
    if (!p) {
      notify('warning', 'Pasien tidak ditemukan di daftar lokal. Klik Refresh.');
      return;
    }
    setSelectedPatient(p);
    setActiveView('patient_profile');
    await loadPatientVisits(p.id_pasien);
  };

  const handleSavePatient = async (
    data: Omit<Patient, 'id_pasien' | 'created_at' | 'updated_at'> & {
      id_pasien?: string;
    }
  ) => {
    setSubmitting(true);
    try {
      if (data.id_pasien) {
        const updated = await sheetsApi.updatePatient({
          ...data,
          id_pasien: data.id_pasien,
        });
        setPatients((prev) =>
          prev.map((p) => (p.id_pasien === updated.id_pasien ? updated : p))
        );
        if (selectedPatient?.id_pasien === updated.id_pasien) {
          setSelectedPatient(updated);
        }
        notify('success', 'Data Pasien Diperbarui', updated.nama_lengkap);
      } else {
        const created = await sheetsApi.createPatient(data);
        setPatients((prev) => [created, ...prev]);
        notify(
          'success',
          'Pasien Baru Terdaftar',
          `${created.nama_lengkap} (${created.id_pasien})`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickSaveScreening = async (
    patch: Partial<Patient> & { id_pasien: string }
  ) => {
    const updated = await sheetsApi.updatePatient(patch);
    setPatients((prev) =>
      prev.map((p) => (p.id_pasien === updated.id_pasien ? updated : p))
    );
    setSelectedPatient(updated);
    notify('success', 'Skrining Keamanan Klinis Disimpan', updated.nama_lengkap);
  };

  // --- SOAP Handlers ---
  const handleStartSoapForPatient = async (patient: Patient) => {
    setSelectedPatient(patient);
    setActiveQueueForSoap(null);
    setEditingVisit(null);
    await loadPatientVisits(patient.id_pasien);
    setActiveView('soap_form');
  };

  const handleSaveVisit = async (
    payload: Omit<VisitSOAP, 'id_kunjungan' | 'created_at'>,
    editingId?: string
  ) => {
    setSubmitting(true);
    try {
      if (editingId) {
        await sheetsApi.updateVisit({
          ...payload,
          id_kunjungan: editingId,
        });
        notify('success', 'Rekam Medis SOAP Diperbarui');
      } else {
        await sheetsApi.createVisit(payload);
        notify(
          'success',
          'Rekam Medis SOAP Tersimpan',
          payload.id_antrean
            ? 'Status antrean otomatis diubah menjadi Selesai.'
            : undefined
        );
      }
      await loadPatientVisits(payload.id_pasien);
      await syncCoreData(true);
      setActiveQueueForSoap(null);
      setEditingVisit(null);
      setActiveView('patient_profile');
    } finally {
      setSubmitting(false);
    }
  };

  // --- Master Points Handlers ---
  const handleCreatePoint = async (data: Omit<MasterPoint, 'id_titik'>) => {
    const created = await sheetsApi.createMasterPoint(data);
    setMasterPoints((prev) => [...prev, created]);
    notify('success', `Titik ${created.kode_titik} Ditambahkan`);
  };

  const handleUpdatePoint = async (data: MasterPoint) => {
    const updated = await sheetsApi.updateMasterPoint(data);
    setMasterPoints((prev) =>
      prev.map((pt) => (pt.id_titik === updated.id_titik ? updated : pt))
    );
    notify('success', `Titik ${updated.kode_titik} Diperbarui`);
  };

  const handleDeletePoint = async (id_titik: string) => {
    if (!window.confirm('Hapus titik ini dari Master_Titik?')) return;
    await sheetsApi.deleteMasterPoint(id_titik);
    setMasterPoints((prev) => prev.filter((pt) => pt.id_titik !== id_titik));
    notify('info', 'Master titik dihapus');
  };

  // --- Settings Handler ---
  const handleSaveSettings = async (next: ClinicSettings) => {
    saveLocalSettings(next);
    setSettings(next);
    if (isGasConfigured(next)) {
      try {
        await sheetsApi.saveRemoteSettings(next);
        notify(
          'success',
          'Pengaturan Disimpan',
          'Konfigurasi tersimpan di browser & tab Pengaturan_Klinik Google Sheet.'
        );
      } catch {
        notify(
          'info',
          'Pengaturan Disimpan Lokal',
          'Tersimpan di browser. Klik "Inisialisasi Struktur Sheet" jika tab Pengaturan_Klinik belum ada.'
        );
      }
    } else {
      notify('success', 'Pengaturan Lokal Disimpan');
    }
  };

  const waitingCount =
    (queueReport?.summary.menunggu || 0) + (queueReport?.summary.dipanggil || 0);

  const pickerMatches = soapPickerQuery.trim()
    ? patients.filter((p) => {
        const q = soapPickerQuery.trim().toLowerCase();
        const qd = normalizeWhatsApp(q);
        return (
          p.nama_lengkap.toLowerCase().includes(q) ||
          p.id_pasien.toLowerCase().includes(q) ||
          (qd ? p.no_wa.includes(qd) : false)
        );
      })
    : patients.slice(0, 8);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] lg:flex-row">
      <Sidebar
        activeView={activeView}
        clinicName={settings.clinic_name}
        doctorName={settings.doctor_name}
        waitingCount={waitingCount}
        isConnected={isConnected}
        onNavigate={(view) => setActiveView(view)}
        onStartNewSoap={() => {
          setSoapPickerQuery('');
          setSoapPickerOpen(true);
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          lastSyncedAt={lastSyncedAt}
          syncing={syncing}
          autoPoll={autoPoll}
          isConnected={isConnected}
          onToggleAutoPoll={() => setAutoPoll((v) => !v)}
          onManualRefresh={() => syncCoreData(false)}
        />

        <main className="no-print flex-1 p-4 lg:p-6">
          <div className="mx-auto max-w-6xl">
            {activeView === 'queue' && (
              <QueueDashboard
                isConnected={isConnected}
                loading={syncing}
                selectedDate={selectedDate}
                onDateChange={setSelectedDate}
                report={queueReport}
                patients={patients}
                actionBusyId={actionBusyId}
                sendingReport={sendingReport}
                onOpenWalkIn={() => setWalkInOpen(true)}
                onOpenSettings={() => setActiveView('settings')}
                onCallPatient={handleCallPatient}
                onHandleSoap={handleOpenSoapFromQueue}
                onCancelQueue={handleCancelQueue}
                onOpenPatientProfile={(id) => handleOpenPatientProfile(id)}
                onSendDailyReport={handleSendDailyReport}
              />
            )}

            {activeView === 'patients' && (
              <PatientList
                isConnected={isConnected}
                loading={syncing}
                patients={patients}
                onAddPatient={() => {
                  setEditingPatient(null);
                  setPatientModalOpen(true);
                }}
                onSelectPatient={(p) => handleOpenPatientProfile(p)}
                onQuickSoap={(p) => handleStartSoapForPatient(p)}
                onOpenSettings={() => setActiveView('settings')}
              />
            )}

            {activeView === 'patient_profile' && selectedPatient && (
              <PatientProfile
                patient={selectedPatient}
                visits={patientVisits}
                loadingVisits={loadingVisits}
                onBack={() => setActiveView('patients')}
                onEditPatient={() => {
                  setEditingPatient(selectedPatient);
                  setPatientModalOpen(true);
                }}
                onNewSoap={() => handleStartSoapForPatient(selectedPatient)}
                onEditSoap={(visit) => {
                  setEditingVisit(visit);
                  setActiveQueueForSoap(null);
                  setActiveView('soap_form');
                }}
                onPrintResume={(visit) => setPrintVisit(visit)}
              />
            )}

            {activeView === 'soap_form' && selectedPatient && (
              <SoapForm
                patient={selectedPatient}
                linkedQueue={activeQueueForSoap}
                previousVisits={patientVisits}
                editingVisit={editingVisit}
                masterPoints={masterPoints}
                saving={submitting}
                onCancel={() => {
                  setActiveQueueForSoap(null);
                  setEditingVisit(null);
                  setActiveView(activeQueueForSoap ? 'queue' : 'patient_profile');
                }}
                onSaveVisit={handleSaveVisit}
                onQuickSaveScreening={handleQuickSaveScreening}
              />
            )}

            {activeView === 'master_points' && (
              <MasterPointsPage
                isConnected={isConnected}
                loading={syncing}
                points={masterPoints}
                onCreate={handleCreatePoint}
                onUpdate={handleUpdatePoint}
                onDelete={handleDeletePoint}
                onOpenSettings={() => setActiveView('settings')}
              />
            )}

            {activeView === 'settings' && (
              <SettingsPage
                settings={settings}
                onSaveSettings={handleSaveSettings}
                onNotify={notify}
                onDatabaseInitialized={() => syncCoreData(false)}
              />
            )}
          </div>
        </main>
      </div>

      {/* Walk-in Queue Modal */}
      <WalkInModal
        open={walkInOpen}
        tanggal={selectedDate}
        patients={patients}
        submitting={submitting}
        onClose={() => setWalkInOpen(false)}
        onSubmit={handleAddWalkIn}
      />

      {/* Add / Edit Patient Modal */}
      <PatientFormModal
        open={patientModalOpen}
        initialPatient={editingPatient}
        submitting={submitting}
        onClose={() => setPatientModalOpen(false)}
        onSave={handleSavePatient}
      />

      {/* Quick Patient Picker for Direct SOAP Entry */}
      {soapPickerOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Pilih Pasien untuk Input SOAP
              </h2>
              <button
                type="button"
                onClick={() => setSoapPickerOpen(false)}
                className="rounded p-1 text-[#475569] hover:bg-[#F8FAFC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
                <input
                  type="text"
                  autoFocus
                  value={soapPickerQuery}
                  onChange={(e) => setSoapPickerQuery(e.target.value)}
                  placeholder="Cari nama, No. RM, atau No. WA..."
                  className="w-full rounded-md border border-[#E2E8F0] py-2 pl-8 pr-3 text-xs focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div className="max-h-64 divide-y divide-[#E2E8F0] overflow-y-auto rounded-md border border-[#E2E8F0]">
                {pickerMatches.length === 0 ? (
                  <p className="p-4 text-center text-xs text-[#475569]">
                    Belum ada pasien ditemukan.
                  </p>
                ) : (
                  pickerMatches.map((p) => (
                    <button
                      key={p.id_pasien}
                      type="button"
                      onClick={() => {
                        setSoapPickerOpen(false);
                        handleStartSoapForPatient(p);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs hover:bg-[#F0FDFA]"
                    >
                      <div>
                        <p className="font-semibold text-[#0F172A]">
                          {p.nama_lengkap}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-[#475569]">
                          {p.id_pasien}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-[11px] text-[#475569]">
                        {formatWhatsAppDisplay(p.no_wa)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print-Ready A4 Medical Resume */}
      <MedicalResumePrint
        open={Boolean(printVisit)}
        patient={selectedPatient}
        visit={printVisit}
        settings={settings}
        onClose={() => setPrintVisit(null)}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
