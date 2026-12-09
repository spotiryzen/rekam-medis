import type { ReactNode } from 'react';
import { Database, Settings, Plus } from 'lucide-react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  isDisconnected?: boolean;
  onOpenSettings?: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  isDisconnected = false,
  onOpenSettings,
  primaryActionLabel,
  onPrimaryAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
        {icon || <Database className="h-5 w-5" />}
      </div>
      <h3 className="mt-3.5 text-sm font-semibold text-[#0F172A]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#475569]">
        {description}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {isDisconnected && onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115E59]"
          >
            <Settings className="h-3.5 w-3.5" />
            Setup Koneksi Google Sheet &amp; n8n
          </button>
        )}
        {!isDisconnected && primaryActionLabel && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115E59]"
          >
            <Plus className="h-3.5 w-3.5" />
            {primaryActionLabel}
          </button>
        )}
        {!isDisconnected && onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
          >
            <Settings className="h-3.5 w-3.5" />
            Cek Pengaturan Sheet
          </button>
        )}
      </div>
    </div>
  );
}
