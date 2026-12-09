import { Pause, Play, RefreshCw } from 'lucide-react';

interface HeaderProps {
  lastSyncedAt: string;
  syncing: boolean;
  autoPoll: boolean;
  isConnected: boolean;
  onToggleAutoPoll: () => void;
  onManualRefresh: () => void;
}

export function Header({
  lastSyncedAt,
  syncing,
  autoPoll,
  isConnected,
  onToggleAutoPoll,
  onManualRefresh,
}: HeaderProps) {
  return (
    <header className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-4 py-2.5 lg:px-6">
      <div className="flex items-center gap-2 text-xs text-[#475569]">
        <span className="font-semibold text-[#0F172A]">Workspace Klinis Sp.Ak</span>
        <span className="text-[#CBD5E1]">|</span>
        <span className="font-mono-tabular text-[11px]">
          {lastSyncedAt
            ? `Sinkron terakhir: ${lastSyncedAt}`
            : isConnected
              ? 'Menunggu sinkronisasi...'
              : 'Belum terhubung ke Google Sheets'}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!isConnected}
          onClick={onToggleAutoPoll}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-50 ${
            autoPoll
              ? 'border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]'
              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
          }`}
          title="Auto-polling Google Sheets setiap 20 detik"
        >
          {autoPoll ? (
            <>
              <Pause className="h-3 w-3" />
              Live Sync 20d (Aktif)
            </>
          ) : (
            <>
              <Play className="h-3 w-3" />
              Live Sync (Dijeda)
            </>
          )}
        </button>

        <button
          type="button"
          disabled={!isConnected || syncing}
          onClick={onManualRefresh}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>
    </header>
  );
}
