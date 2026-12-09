import { AlertTriangle, ShieldAlert } from 'lucide-react';
import type { Patient } from '../../types/medical';
import { getPatientSafetyAlerts } from '../../utils/formatters';

interface SafetyBadgesProps {
  patient: Patient | null | undefined;
  compact?: boolean;
}

export function SafetyBadges({ patient, compact = false }: SafetyBadgesProps) {
  const alerts = getPatientSafetyAlerts(patient);
  if (alerts.length === 0) return null;

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1">
        {alerts.map((a) => (
          <span
            key={a.key}
            title={a.detail}
            className="inline-flex items-center gap-1 rounded border border-[#FECACA] bg-[#FEF2F2] px-1.5 py-0.5 text-[11px] font-semibold text-[#DC2626]"
          >
            <AlertTriangle className="h-3 w-3 shrink-0" />
            {a.label}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5">
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-[#DC2626]">
            Peringatan Keamanan Klinis (Kontraindikasi / Risiko Tinggi)
          </p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {alerts.map((a) => (
              <div
                key={a.key}
                className="inline-flex items-center gap-1.5 rounded border border-[#FCA5A5] bg-white px-2 py-1 text-xs text-[#991B1B]"
              >
                <span className="font-bold text-[#DC2626]">{a.label}:</span>
                <span>{a.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
