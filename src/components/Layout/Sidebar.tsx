import {
  BookOpen,
  ClipboardList,
  FilePlus2,
  Settings,
  Stethoscope,
  Users,
} from 'lucide-react';
import type { AppView } from '../../types/medical';

interface SidebarProps {
  activeView: AppView;
  clinicName: string;
  doctorName: string;
  waitingCount: number;
  isConnected: boolean;
  onNavigate: (view: AppView) => void;
  onStartNewSoap: () => void;
}

export function Sidebar({
  activeView,
  clinicName,
  doctorName,
  waitingCount,
  isConnected,
  onNavigate,
  onStartNewSoap,
}: SidebarProps) {
  const navItems: {
    id: AppView;
    label: string;
    icon: typeof ClipboardList;
    badge?: number;
  }[] = [
    {
      id: 'queue',
      label: 'Antrean & Report Hari Ini',
      icon: ClipboardList,
      badge: waitingCount > 0 ? waitingCount : undefined,
    },
    { id: 'patients', label: 'Daftar Pasien', icon: Users },
    { id: 'master_points', label: 'Master Titik WHO', icon: BookOpen },
    { id: 'settings', label: 'Pengaturan & n8n', icon: Settings },
  ];

  return (
    <aside className="no-print flex w-full shrink-0 flex-col border-b border-[#E2E8F0] bg-white lg:w-60 lg:border-b-0 lg:border-r">
      {/* Brand / Clinic Identity */}
      <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] px-4 py-3.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0F766E] text-white">
          <Stethoscope className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-[#0F172A]">
            {clinicName || 'Praktik Sp.Ak'}
          </p>
          <p className="truncate text-[11px] text-[#475569]">
            {doctorName || 'Dokter Spesialis Akupunktur'}
          </p>
        </div>
      </div>

      {/* Quick Action: Input SOAP */}
      <div className="p-3">
        <button
          type="button"
          onClick={onStartNewSoap}
          disabled={!isConnected}
          className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#0F766E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-50"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          Input Kunjungan / SOAP
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex flex-row gap-1 overflow-x-auto px-2 pb-2 lg:flex-1 lg:flex-col lg:px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            activeView === item.id ||
            (item.id === 'patients' && activeView === 'patient_profile');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex shrink-0 items-center justify-between gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#F0FDFA] font-semibold text-[#0F766E]'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span className="rounded bg-[#0F766E] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Connection Indicator Footer */}
      <div className="hidden border-t border-[#E2E8F0] px-4 py-3 lg:block">
        <div className="flex items-center gap-2 text-[11px]">
          <span
            className={`h-2 w-2 rounded-full ${
              isConnected ? 'bg-[#15803D]' : 'bg-[#DC2626]'
            }`}
          />
          <span className="font-medium text-[#475569]">
            {isConnected ? 'Google Sheet Terhubung' : 'Sheet Belum Terhubung'}
          </span>
        </div>
      </div>
    </aside>
  );
}
