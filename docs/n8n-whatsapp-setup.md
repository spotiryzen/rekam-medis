# Panduan Setup Shared Google Sheets & Integrasi WhatsApp n8n

Dokumen ini menjelaskan cara menghubungkan **1 Database Google Sheets bersama (Single Source of Truth)** untuk digunakan secara simultan oleh **Aplikasi Web Rekam Medis Sp.Ak** dan **Chatbot WhatsApp di n8n**.

---

## 1. Setup Google Sheets & Google Apps Script (`Code.gs`)

1. Buat Google Spreadsheet baru (misal: `DB_Rekam_Medis_SpAk`).
2. Buka menu **Extensions → Apps Script**.
3. Hapus kode bawaan, lalu salin seluruh isi file `google-apps-script/Code.gs` ke editor Apps Script.
4. Ganti nilai `DEFAULT_API_SECRET` di baris atas `Code.gs` dengan token rahasia Anda (atau simpan di **Project Settings → Script Properties** dengan key `API_SECRET`).
5. Di editor Apps Script, pilih fungsi **`initDatabase`** lalu klik **Run** (berikan izin akses Spreadsheet). Ini akan otomatis membuat 5 tab:
   - `Pasien`
   - `Antrean_Harian`
   - `Kunjungan_SOAP`
   - `Master_Titik` (terisi otomatis 32 titik akupunktur medik standar WHO)
   - `Pengaturan_Klinik`
6. Klik **Deploy → New deployment → Select type: Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
7. Salin **Web App URL** (`https://script.google.com/macros/s/.../exec`) dan **API Secret** ke menu **Pengaturan & n8n** di Aplikasi Web, lalu klik **Test Koneksi Sheet**.

---

## 2. Alur Inbound: Chatbot WhatsApp (n8n) → Shared Sheet

### Opsi A (Direkomendasikan): Via `HTTP Request` Node ke `Code.gs`
Menggunakan endpoint `Code.gs` menjamin:
- `LockService` mencegah bentrok nomor antrean (`A-001`, `A-002`) saat pasien WA dan pasien Walk-in mendaftar di detik yang sama.
- Nomor WhatsApp (`0812...`, `+62812...`, atau JID `62812...@s.whatsapp.net`) otomatis dinormalisasi ke `628...`.
- Pasien lama otomatis terhubung dengan No. RM (`RM-YYYYMM-XXX`) miliknya; pasien baru otomatis dibuatkan No. RM baru.

#### 1) Pendaftaran Antrean Baru dari WhatsApp (`registerWhatsAppQueue`)
- **Method:** `POST`
- **URL:** `https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec`
- **Headers:** `Content-Type: application/json`
- **Body (JSON):**
```json
{
  "action": "registerWhatsAppQueue",
  "secret": "TOKEN_RAHASIA_KLINIK_ANDA",
  "data": {
    "nama_pasien": "{{ $json.nama }}",
    "no_wa": "{{ $json.remoteJid }}",
    "keluhan_singkat": "{{ $json.keluhan }}",
    "tanggal_lahir": "{{ $json.tanggal_lahir || '' }}",
    "jenis_kelamin": "{{ $json.jenis_kelamin || '' }}"
  }
}
```

**Contoh Respons JSON dari `Code.gs` (langsung bisa dipakai untuk membalas WA pasien):**
```json
{
  "ok": true,
  "data": {
    "no_antrean": "A-004",
    "id_antrean": "ANT-20261209101500-482",
    "id_pasien": "RM-202612-012",
    "is_new_patient": true,
    "sisa_antrean_di_depan": 2,
    "reply_text": "Terima kasih *Budi Santoso*, pendaftaran Anda telah tercatat.\n\nNo. Antrean: *A-004*\nNo. RM: `RM-202612-012`\nTanggal: 2026-12-09\nAntrean di depan Anda: 2 pasien\n\nMohon menunggu panggilan selanjutnya dari klinik. Terima kasih."
  }
}
```
Di node WhatsApp Send Message n8n, cukup isi teks balasan dengan: `{{ $json.data.reply_text }}`.

---

#### 2) Perintah Report Antrean Harian via WhatsApp (`getQueueReport`)
Saat dokter/admin mengetik `/report` di WhatsApp, n8n memanggil:
- **Method:** `GET`
- **URL:** `https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec?action=getQueueReport&secret=TOKEN_RAHASIA_KLINIK_ANDA&tanggal=2026-12-09`
  *(parameter `tanggal` opsional — jika kosong otomatis hari ini zona `Asia/Jakarta`)*

**Respons JSON:**
```json
{
  "ok": true,
  "data": {
    "summary": {
      "tanggal": "2026-12-09",
      "total": 4,
      "whatsapp_n8n": 3,
      "walk_in": 1,
      "menunggu": 2,
      "dipanggil": 1,
      "dalam_tindakan": 0,
      "selesai": 1,
      "batal": 0
    },
    "items": [ ... ],
    "whatsapp_report_text": "*REPORT ANTREAN KLINIK Sp.Ak*\nTanggal: 2026-12-09\n..."
  }
}
```
Kirim `{{ $json.data.whatsapp_report_text }}` langsung ke WhatsApp dokter/admin.

---

#### 3) Pencarian / Report Pasien (`getPatientReport`)
- **Method:** `GET`
- **URL:** `https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec?action=getPatientReport&secret=TOKEN_RAHASIA_KLINIK_ANDA&q=6281234567890`
- Parameter opsional: `q` (nama / No. RM / No. WA), `limit` (default `50`), `only_incomplete=true`.

---

### Opsi B (Alternatif): Menulis Langsung via n8n *Google Sheets Node*
Jika workflow n8n Anda sudah terlanjur menggunakan **Google Sheets → Append Row** langsung ke tab `Antrean_Harian`, `Code.gs` tetap toleran membaca baris tersebut. Isi minimal kolom berikut:

| Kolom | Contoh Nilai | Catatan |
|---|---|---|
| `tanggal` | `2026-12-09` | Format `YYYY-MM-DD` (kosong → otomatis hari ini) |
| `no_antrean` | `A-005` | Opsional (jika kosong akan fallback ke nomor baris) |
| `id_pasien` | *(kosong atau `BARU`)* | Otomatis di-link ke tab `Pasien` via `no_wa` |
| `nama_pasien` | `Siti Rahma` | Wajib |
| `no_wa` | `6281234567890` | Format `08...` atau JID tetap otomatis dinormalisasi |
| `keluhan_singkat` | `Nyeri bahu kanan` | Akan otomatis terisi di form SOAP |
| `sumber_daftar` | `WhatsApp n8n` | Memunculkan badge hijau **WhatsApp n8n** di Web App |
| `status_antrean` | `Menunggu` | Jika kosong, otomatis dianggap `Menunggu` |

---

## 3. Alur Outbound: Aplikasi Web → Webhook n8n → WhatsApp

1. Di n8n, buat workflow baru dengan trigger **Webhook** (`HTTP Method: POST`, Path misal: `spak-wa-outbound`).
2. Tambahkan **Switch Node** berdasarkan field `{{ $json.body.event }}`:
   - `queue_called` → Kirim WA ke `{{ $json.body.no_wa }}` dengan pesan `{{ $json.body.message_text }}`.
   - `daily_queue_report` → Kirim WA ke `{{ $json.body.doctor_wa }}` dengan pesan `{{ $json.body.whatsapp_report_text }}`.
   - `test_connection` → Kirim WA tes ke `{{ $json.body.doctor_wa }}` dengan pesan `{{ $json.body.message_text }}`.
3. Aktifkan workflow n8n, salin **Production Webhook URL**, lalu tempel di menu **Pengaturan & n8n** pada Aplikasi Web.

### Contoh Payload Outbound dari Web App

#### Event 1: `queue_called` (Tombol "Panggil" di Tabel Antrean)
```json
{
  "event": "queue_called",
  "id_antrean": "ANT-20261209101500-482",
  "no_antrean": "A-001",
  "id_pasien": "RM-202612-001",
  "nama_pasien": "Budi Santoso",
  "no_wa": "6281234567890",
  "tanggal": "2026-12-09",
  "keluhan_singkat": "Nyeri pinggang bawah",
  "message_text": "Halo *Budi Santoso*, nomor antrean Anda *A-001* sekarang dipanggil. Silakan menuju ruang praktik dokter.",
  "clinic_name": "Klinik Spesialis Akupunktur Medik",
  "doctor_name": "dr. Nama Dokter, Sp.Ak",
  "sent_at": "2026-12-09T03:20:00.000Z"
}
```

#### Event 2: `daily_queue_report` (Tombol "Kirim Report Harian ke WA (n8n)")
```json
{
  "event": "daily_queue_report",
  "tanggal": "2026-12-09",
  "doctor_wa": "628111222333",
  "summary": {
    "tanggal": "2026-12-09",
    "total": 4,
    "whatsapp_n8n": 3,
    "walk_in": 1,
    "menunggu": 1,
    "dipanggil": 0,
    "dalam_tindakan": 0,
    "selesai": 3,
    "batal": 0
  },
  "items": [ ... ],
  "whatsapp_report_text": "*REPORT ANTREAN KLINIK Sp.Ak*\n...",
  "clinic_name": "Klinik Spesialis Akupunktur Medik",
  "doctor_name": "dr. Nama Dokter, Sp.Ak",
  "sent_at": "2026-12-09T10:00:00.000Z"
}
```

> **Catatan CORS n8n:** Jika Web App berjalan di domain berbeda dari server n8n, pastikan opsi **Response Headers** pada Webhook Node n8n menyertakan `Access-Control-Allow-Origin: *` (atau domain Web App Anda).
