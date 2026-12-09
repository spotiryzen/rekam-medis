import type { QueueItem, QueueReportResponse } from '../types/medical';
import { normalizeWhatsApp } from '../utils/formatters';
import { loadLocalSettings } from './sheetsApi';

export interface N8nWebhookResult {
  sent: boolean;
  skipped?: boolean;
  message: string;
}

async function postToN8n(
  payload: Record<string, unknown>,
  overrideUrl?: string
): Promise<N8nWebhookResult> {
  const cfg = loadLocalSettings();
  const webhookUrl = (overrideUrl ?? cfg.n8n_webhook_url ?? '').trim();

  if (!webhookUrl) {
    return {
      sent: false,
      skipped: true,
      message: 'n8n Outbound Webhook URL belum diatur di Pengaturan.',
    };
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...payload,
        clinic_name: cfg.clinic_name,
        doctor_name: cfg.doctor_name,
        sent_at: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      return {
        sent: false,
        message: `Webhook n8n merespons HTTP ${response.status}.`,
      };
    }

    return {
      sent: true,
      message: 'Webhook WhatsApp n8n berhasil dipicu.',
    };
  } catch (err) {
    return {
      sent: false,
      message: `Gagal menghubungi n8n Webhook: ${
        err instanceof Error ? err.message : 'CORS / Network Error'
      }`,
    };
  }
}

export const n8nWebhook = {
  notifyQueueCalled(queue: QueueItem) {
    return postToN8n({
      event: 'queue_called',
      id_antrean: queue.id_antrean,
      no_antrean: queue.no_antrean,
      id_pasien: queue.id_pasien,
      nama_pasien: queue.nama_pasien,
      no_wa: normalizeWhatsApp(queue.no_wa),
      tanggal: queue.tanggal,
      keluhan_singkat: queue.keluhan_singkat,
      message_text: `Halo *${queue.nama_pasien}*, nomor antrean Anda *${queue.no_antrean}* sekarang dipanggil. Silakan menuju ruang praktik dokter.`,
    });
  },

  sendDailyQueueReport(report: QueueReportResponse) {
    const cfg = loadLocalSettings();
    return postToN8n({
      event: 'daily_queue_report',
      tanggal: report.summary.tanggal,
      doctor_wa: normalizeWhatsApp(cfg.doctor_wa),
      summary: report.summary,
      items: report.items,
      whatsapp_report_text: report.whatsapp_report_text,
    });
  },

  testWebhook(overrideUrl?: string, doctorWa?: string) {
    return postToN8n(
      {
        event: 'test_connection',
        doctor_wa: normalizeWhatsApp(doctorWa || loadLocalSettings().doctor_wa),
        message_text: 'Tes koneksi Outbound Webhook dari Aplikasi Rekam Medis Sp.Ak berhasil.',
      },
      overrideUrl
    );
  },
};
