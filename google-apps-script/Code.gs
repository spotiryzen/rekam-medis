/**
 * ============================================================================
 * GOOGLE APPS SCRIPT BACKEND BRIDGE — PRAKTIK DOKTER SP.AK
 * Single Source of Truth: Google Sheets <-> Web App <-> n8n WhatsApp Bot
 * ============================================================================
 *
 * CARA DEPLOY:
 * 1. Buka Google Spreadsheet baru -> Extensions -> Apps Script.
 * 2. Paste seluruh isi file ini ke Code.gs.
 * 3. Ubah DEFAULT_API_SECRET di bawah ini (atau simpan di Project Settings ->
 *    Script Properties dengan key "API_SECRET").
 * 4. Jalankan fungsi initDatabase() sekali dari editor Apps Script untuk
 *    memberikan izin akses Spreadsheet dan membuat 5 sheet otomatis.
 * 5. Klik Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Salin Web App URL dan API_SECRET ke menu Pengaturan di Aplikasi Web & n8n.
 */

var DEFAULT_API_SECRET = 'GANTI_DENGAN_TOKEN_RAHASIA_KLINIK_ANDA';
var TIMEZONE = 'Asia/Jakarta';

var SHEETS = {
  PASIEN: 'Pasien',
  ANTREAN: 'Antrean_Harian',
  KUNJUNGAN: 'Kunjungan_SOAP',
  MASTER_TITIK: 'Master_Titik',
  PENGATURAN: 'Pengaturan_Klinik',
};

var HEADERS = {
  Pasien: [
    'id_pasien',
    'nama_lengkap',
    'tanggal_lahir',
    'jenis_kelamin',
    'no_wa',
    'alamat',
    'riwayat_alergi',
    'penyakit_penyerta',
    'konsumsi_antikoagulan',
    'pengguna_pacemaker',
    'status_hamil_menyusui',
    'sumber_daftar',
    'catatan_khusus',
    'created_at',
    'updated_at',
  ],
  Antrean_Harian: [
    'id_antrean',
    'tanggal',
    'no_antrean',
    'id_pasien',
    'nama_pasien',
    'no_wa',
    'keluhan_singkat',
    'sumber_daftar',
    'status_antrean',
    'waktu_daftar',
    'waktu_dipanggil',
    'waktu_selesai',
  ],
  Kunjungan_SOAP: [
    'id_kunjungan',
    'id_pasien',
    'id_antrean',
    'tanggal_kunjungan',
    'sesi_ke',
    'target_sesi',
    'keluhan_utama',
    'anamnesis_rps',
    'td_sistolik',
    'td_diastolik',
    'nadi',
    'suhu',
    'skor_nyeri_awal',
    'skor_nyeri_akhir',
    'pemeriksaan_fisik',
    'diagnosis_icd10',
    'diagnosis_kerja',
    'modalitas_terapi',
    'parameter_ea',
    'titik_akupunktur',
    'edukasi_pasien',
    'rencana_kontrol',
    'status_kunjungan',
    'created_at',
  ],
  Master_Titik: [
    'id_titik',
    'kode_titik',
    'nama_anatomi_who',
    'indikasi_klinis_singkat',
  ],
  Pengaturan_Klinik: ['key', 'value'],
};

var SEED_MASTER_TITIK = [
  ['PT-001', 'LI4', 'Hegu (Large Intestine 4)', 'Analgesik umum, nyeri kepala, nyeri wajah/orofasial, modulasi nyeri'],
  ['PT-002', 'LI11', 'Quchi (Large Intestine 11)', 'Nyeri siku/epikondilitis, hipertensi, inflamasi ekstremitas atas'],
  ['PT-003', 'LI15', 'Jianyu (Large Intestine 15)', 'Frozen shoulder, nyeri bahu, gangguan gerak sendi glenohumeral'],
  ['PT-004', 'ST36', 'Zusanli (Stomach 36)', 'Imunomodulasi, dispepsia/GERD, kelelahan, nyeri lutut & tungkai'],
  ['PT-005', 'ST35', 'Dubi (Stomach 35)', 'Osteoartritis genu, nyeri sendi lutut anterior'],
  ['PT-006', 'ST40', 'Fenglong (Stomach 40)', 'Vertigo, dislipidemia, batuk produktif, nyeri tungkai bawah'],
  ['PT-007', 'SP6', 'Sanyinjiao (Spleen 6)', 'Dismenore, insomnia, gangguan urogenital (HATI-HATI / kontraindikasi kehamilan)'],
  ['PT-008', 'SP9', 'Yinlingquan (Spleen 9)', 'Nyeri lutut medial, edema tungkai bawah, gangguan berkemih'],
  ['PT-009', 'SP10', 'Xuehai (Spleen 10)', 'Nyeri lutut, gangguan menstruasi, urtikaria/pruritus'],
  ['PT-010', 'PC6', 'Neiguan (Pericardium 6)', 'Mual muntah (PONV/CINV), ansietas, palpitasi, sindrom terowongan karpal'],
  ['PT-011', 'HT7', 'Shenmen (Heart 7)', 'Insomnia, ansietas, palpitasi, gangguan tidur kronis'],
  ['PT-012', 'LU7', 'Lieque (Lung 7)', 'Nyeri leher oksipital, batuk/asma, paresis fasialis'],
  ['PT-013', 'LR3', 'Taichong (Liver 3)', 'Migrain, nyeri kepala tegang, hipertensi, stres/ansietas'],
  ['PT-014', 'GB20', 'Fengchi (Gallbladder 20)', 'Cervicalgia, tension headache, migrain, vertigo servikogenik'],
  ['PT-015', 'GB21', 'Jianjing (Gallbladder 21)', 'Myofascial pain trapezius, nyeri bahu-leher (hindari saat hamil, waspada pneumotoraks)'],
  ['PT-016', 'GB30', 'Huantiao (Gallbladder 30)', 'Ischialgia, HNP lumbal, nyeri panggul/gluteal'],
  ['PT-017', 'GB34', 'Yanglingquan (Gallbladder 34)', 'Nyeri muskuloskeletal tendon/ligamen, OA lutut lateral, ischialgia'],
  ['PT-018', 'BL23', 'Shenshu (Bladder 23)', 'Low back pain (LBP), nyeri pinggang kronis, gangguan ginjal/urogenital'],
  ['PT-019', 'BL25', 'Dachangshu (Bladder 25)', 'LBP, HNP lumbal L4-L5, konstipasi'],
  ['PT-020', 'BL40', 'Weizhong (Bladder 40)', 'LBP akut/kronis, ischialgia, nyeri fossa poplitea'],
  ['PT-021', 'BL60', 'Kunlun (Bladder 60)', 'Nyeri pergelangan kaki, ischialgia, nyeri leher & punggung'],
  ['PT-022', 'KI3', 'Taixi (Kidney 3)', 'Nyeri tumit/plantar fasciitis, tinitus, LBP kronis, insomnia'],
  ['PT-023', 'TE5', 'Waiguan (Triple Energizer 5)', 'Nyeri pergelangan tangan, migrain temporal, nyeri leher'],
  ['PT-024', 'SI3', 'Houxi (Small Intestine 3)', 'Nyeri servikal akut, tortikolis, nyeri punggung atas'],
  ['PT-025', 'GV20', 'Baihui (Governor Vessel 20)', 'Nyeri kepala verteks, vertigo, depresi/ansietas, rehabilitasi pasca-stroke'],
  ['PT-026', 'GV14', 'Dazhui (Governor Vessel 14)', 'Servikal spondilosis, nyeri leher, imunomodulasi'],
  ['PT-027', 'CV12', 'Zhongwan (Conception Vessel 12)', 'Dispepsia fungsional, GERD, nyeri epigastrium'],
  ['PT-028', 'CV4', 'Guanyuan (Conception Vessel 4)', 'Dismenore, gangguan fertilitas, kelemahan umum'],
  ['PT-029', 'EX-HN3', 'Yintang (Extra Head/Neck 3)', 'Insomnia, ansietas, sinusitis/rinitis alergi, nyeri kepala frontal'],
  ['PT-030', 'EX-HN5', 'Taiyang (Extra Head/Neck 5)', 'Migrain, nyeri kepala temporal, paresis N. VII (Bell palsy)'],
  ['PT-031', 'EX-LE4', 'Neixiyan (Medial Knee Eye)', 'Osteoartritis lutut, nyeri sendi genu'],
  ['PT-032', 'EX-B2', 'Jiaji / Huatuojiaji', 'Radikulopati servikal/torakal/lumbal, HNP, herpes zoster neuralgia'],
];

var DEFAULT_SETTINGS = [
  ['doctor_name', 'dr. Nama Dokter, Sp.Ak'],
  ['sip_number', ''],
  ['clinic_name', 'Klinik Spesialis Akupunktur Medik'],
  ['clinic_address', ''],
  ['clinic_phone', ''],
  ['n8n_webhook_url', ''],
  ['doctor_wa', ''],
];

// ============================================================================
// HTTP ENTRYPOINTS
// ============================================================================

function doGet(e) {
  return handleRequest_(e, 'GET');
}

function doPost(e) {
  return handleRequest_(e, 'POST');
}

function handleRequest_(e, method) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var body = {};

    if (method === 'POST' && e && e.postData && e.postData.contents) {
      try {
        body = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        return jsonResponse_({ ok: false, error: 'Payload JSON tidak valid: ' + parseErr.message });
      }
    }

    var action = body.action || params.action || '';
    var secret = body.secret || params.secret || '';

    if (!verifySecret_(secret)) {
      return jsonResponse_({
        ok: false,
        error: 'Unauthorized: API_SECRET tidak cocok. Periksa konfigurasi token rahasia.',
      });
    }

    if (!action) {
      return jsonResponse_({
        ok: true,
        message: 'GAS API Praktik Sp.Ak aktif. Sertakan parameter action.',
        server_time: nowIso_(),
      });
    }

    var result;
    switch (action) {
      case 'testConnection':
        result = testConnection_();
        break;
      case 'initDatabase':
        result = initDatabase();
        break;
      case 'getPatients':
        result = getPatients_(body.q || params.q || '');
        break;
      case 'getPatientReport':
        result = getPatientReport_(body, params);
        break;
      case 'createPatient':
        result = createPatient_(body.data || body);
        break;
      case 'updatePatient':
        result = updatePatient_(body.data || body);
        break;
      case 'deletePatient':
        result = deletePatient_(body.id_pasien || params.id_pasien);
        break;
      case 'getQueue':
        result = getQueue_(body.tanggal || params.tanggal || todayDateStr_());
        break;
      case 'getQueueReport':
        result = getQueueReport_(body.tanggal || params.tanggal || todayDateStr_());
        break;
      case 'addQueue':
        result = addQueue_(body.data || body, 'Walk-in Klinik');
        break;
      case 'registerWhatsAppQueue':
        result = registerWhatsAppQueue_(body.data || body);
        break;
      case 'updateQueueStatus':
        result = updateQueueStatus_(body.data || body);
        break;
      case 'getVisits':
        result = getVisits_(body.id_pasien || params.id_pasien || '');
        break;
      case 'createVisit':
        result = createVisit_(body.data || body);
        break;
      case 'updateVisit':
        result = updateVisit_(body.data || body);
        break;
      case 'getMasterPoints':
        result = getMasterPoints_();
        break;
      case 'createMasterPoint':
        result = createMasterPoint_(body.data || body);
        break;
      case 'updateMasterPoint':
        result = updateMasterPoint_(body.data || body);
        break;
      case 'deleteMasterPoint':
        result = deleteMasterPoint_(body.id_titik || params.id_titik);
        break;
      case 'getSettings':
        result = getSettings_();
        break;
      case 'saveSettings':
        result = saveSettings_(body.data || body);
        break;
      default:
        return jsonResponse_({ ok: false, error: 'Action tidak dikenal: ' + action });
    }

    return jsonResponse_({ ok: true, data: result, server_time: nowIso_() });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function verifySecret_(incomingSecret) {
  var props = PropertiesService.getScriptProperties();
  var configured = props.getProperty('API_SECRET') || DEFAULT_API_SECRET;
  if (!configured) return true;
  return String(incomingSecret || '').trim() === String(configured).trim();
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

// ============================================================================
// DATABASE INITIALIZATION & HEALTH CHECK
// ============================================================================

function initDatabase() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var created = [];
  var existing = [];

  Object.keys(HEADERS).forEach(function (sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      sheet.getRange(1, 1, 1, HEADERS[sheetName].length).setValues([HEADERS[sheetName]]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, HEADERS[sheetName].length).setFontWeight('bold');
      created.push(sheetName);
    } else {
      if (sheet.getLastRow() === 0) {
        sheet.getRange(1, 1, 1, HEADERS[sheetName].length).setValues([HEADERS[sheetName]]);
        sheet.setFrozenRows(1);
        sheet.getRange(1, 1, 1, HEADERS[sheetName].length).setFontWeight('bold');
      }
      existing.push(sheetName);
    }
  });

  // Seed Master_Titik if empty (only header row)
  var pointSheet = ss.getSheetByName(SHEETS.MASTER_TITIK);
  var seededPoints = 0;
  if (pointSheet && pointSheet.getLastRow() <= 1) {
    pointSheet
      .getRange(2, 1, SEED_MASTER_TITIK.length, HEADERS.Master_Titik.length)
      .setValues(SEED_MASTER_TITIK);
    seededPoints = SEED_MASTER_TITIK.length;
  }

  // Seed Pengaturan_Klinik default keys if empty
  var settingsSheet = ss.getSheetByName(SHEETS.PENGATURAN);
  if (settingsSheet && settingsSheet.getLastRow() <= 1) {
    settingsSheet
      .getRange(2, 1, DEFAULT_SETTINGS.length, HEADERS.Pengaturan_Klinik.length)
      .setValues(DEFAULT_SETTINGS);
  }

  return {
    spreadsheet_name: ss.getName(),
    spreadsheet_id: ss.getId(),
    created_sheets: created,
    existing_sheets: existing,
    seeded_master_points: seededPoints,
  };
}

function testConnection_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetNames = ss.getSheets().map(function (s) {
    return s.getName();
  });
  var missing = Object.keys(HEADERS).filter(function (name) {
    return sheetNames.indexOf(name) === -1;
  });

  return {
    connected: true,
    spreadsheet_name: ss.getName(),
    spreadsheet_id: ss.getId(),
    sheets_found: sheetNames,
    missing_sheets: missing,
    initialized: missing.length === 0,
  };
}

// ============================================================================
// UTILITY HELPERS (NORMALIZATION, DATE, LOCK, SHEET READ/WRITE)
// ============================================================================

function normalizePhone_(raw) {
  if (raw === null || raw === undefined) return '';
  var str = String(raw).trim();
  if (!str) return '';
  // Remove WhatsApp JID suffix like @s.whatsapp.net or @c.us
  str = str.replace(/@.*$/, '');
  // Keep digits only
  var digits = str.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.indexOf('0') === 0) {
    return '62' + digits.slice(1);
  }
  if (digits.indexOf('8') === 0) {
    return '62' + digits;
  }
  if (digits.indexOf('620') === 0) {
    return '62' + digits.slice(3);
  }
  return digits;
}

function todayDateStr_() {
  return Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
}

function nowIso_() {
  return Utilities.formatDate(new Date(), TIMEZONE, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

function nowTimeStr_() {
  return Utilities.formatDate(new Date(), TIMEZONE, 'HH:mm:ss');
}

function formatDateCell_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, TIMEZONE, 'yyyy-MM-dd');
  }
  var s = String(val).trim();
  // Match YYYY-MM-DD prefix if ISO string
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    return s.slice(0, 10);
  }
  return s;
}

function getSheetOrThrow_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    throw new Error(
      'Tab "' + name + '" belum ada di Spreadsheet. Jalankan Inisialisasi Struktur Sheet di menu Pengaturan.'
    );
  }
  return sheet;
}

function readSheetObjects_(sheetName) {
  var sheet = getSheetOrThrow_(sheetName);
  var lastRow = sheet.getLastRow();
  var expectedHeaders = HEADERS[sheetName];
  if (lastRow <= 1) return [];

  var lastCol = Math.max(sheet.getLastColumn(), expectedHeaders.length);
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headerRow = values[0].map(function (h) {
    return String(h || '').trim();
  });

  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var rowArr = values[i];
    var isEmpty = rowArr.every(function (cell) {
      return cell === '' || cell === null || cell === undefined;
    });
    if (isEmpty) continue;

    var obj = { _rowIndex: i + 1 };
    for (var c = 0; c < headerRow.length; c++) {
      var key = headerRow[c];
      if (!key) continue;
      obj[key] = rowArr[c] === null || rowArr[c] === undefined ? '' : rowArr[c];
    }
    rows.push(obj);
  }
  return rows;
}

function writeRowByHeaders_(sheet, rowIndex, sheetName, obj) {
  var cols = HEADERS[sheetName];
  var rowValues = cols.map(function (col) {
    var val = obj[col];
    if (val === undefined || val === null) return '';
    return val;
  });
  sheet.getRange(rowIndex, 1, 1, cols.length).setValues([rowValues]);
}

function withScriptLock_(fn) {
  var lock = LockService.getScriptLock();
  var acquired = lock.tryLock(15000);
  if (!acquired) {
    throw new Error('Server sibuk memproses antrean bersamaan. Silakan coba beberapa detik lagi.');
  }
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function generateNextPatientId_(existingPatients) {
  var ym = Utilities.formatDate(new Date(), TIMEZONE, 'yyyyMM');
  var prefix = 'RM-' + ym + '-';
  var maxSeq = 0;
  existingPatients.forEach(function (p) {
    var id = String(p.id_pasien || '').trim();
    if (id.indexOf(prefix) === 0) {
      var num = parseInt(id.slice(prefix.length), 10);
      if (!isNaN(num) && num > maxSeq) maxSeq = num;
    }
  });
  return prefix + ('000' + (maxSeq + 1)).slice(-3);
}

function generateNextQueueNumber_(existingQueueForDate) {
  var maxSeq = 0;
  existingQueueForDate.forEach(function (q) {
    var no = String(q.no_antrean || '').trim().toUpperCase();
    var match = no.match(/A-(\d+)/);
    if (match) {
      var num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxSeq) maxSeq = num;
    }
  });
  return 'A-' + ('000' + (maxSeq + 1)).slice(-3);
}

function generateId_(prefix) {
  var stamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyyMMddHHmmss');
  var rand = Math.floor(100 + Math.random() * 900);
  return prefix + '-' + stamp + '-' + rand;
}

// ============================================================================
// PASIEN CRUD (TOLERANT OF N8N DIRECT WRITES)
// ============================================================================

function mapPatientRow_(r) {
  return {
    id_pasien: String(r.id_pasien || ('ROW-' + r._rowIndex)).trim(),
    nama_lengkap: String(r.nama_lengkap || '').trim(),
    tanggal_lahir: formatDateCell_(r.tanggal_lahir),
    jenis_kelamin: String(r.jenis_kelamin || '').trim(),
    no_wa: normalizePhone_(r.no_wa),
    alamat: String(r.alamat || '').trim(),
    riwayat_alergi: String(r.riwayat_alergi || '').trim(),
    penyakit_penyerta: String(r.penyakit_penyerta || '').trim(),
    konsumsi_antikoagulan: String(r.konsumsi_antikoagulan || '').trim(),
    pengguna_pacemaker: String(r.pengguna_pacemaker || '').trim(),
    status_hamil_menyusui: String(r.status_hamil_menyusui || '').trim(),
    sumber_daftar: String(r.sumber_daftar || 'Klinik').trim(),
    catatan_khusus: String(r.catatan_khusus || '').trim(),
    created_at: String(r.created_at || ''),
    updated_at: String(r.updated_at || ''),
  };
}

function getPatients_(query) {
  var raw = readSheetObjects_(SHEETS.PASIEN);
  var patients = raw.map(mapPatientRow_);
  var q = String(query || '').trim().toLowerCase();
  if (q) {
    var qDigits = normalizePhone_(q);
    patients = patients.filter(function (p) {
      return (
        p.id_pasien.toLowerCase().indexOf(q) !== -1 ||
        p.nama_lengkap.toLowerCase().indexOf(q) !== -1 ||
        p.no_wa.indexOf(q) !== -1 ||
        (qDigits && p.no_wa.indexOf(qDigits) !== -1)
      );
    });
  }
  // Most recent first
  patients.reverse();
  return patients;
}

function getPatientReport_(body, params) {
  var q = body.q || params.q || '';
  var limit = parseInt(body.limit || params.limit || '50', 10);
  var onlyIncomplete = String(body.only_incomplete || params.only_incomplete || '') === 'true';

  var patients = getPatients_(q);
  if (onlyIncomplete) {
    patients = patients.filter(function (p) {
      return !p.konsumsi_antikoagulan || !p.pengguna_pacemaker || !p.riwayat_alergi;
    });
  }
  var total = patients.length;
  var sliced = patients.slice(0, isNaN(limit) ? 50 : limit);

  return {
    total_pasien: total,
    returned: sliced.length,
    patients: sliced,
  };
}

function createPatient_(data) {
  return withScriptLock_(function () {
    var sheet = getSheetOrThrow_(SHEETS.PASIEN);
    var existing = readSheetObjects_(SHEETS.PASIEN).map(mapPatientRow_);
    var normalizedWa = normalizePhone_(data.no_wa);

    if (!data.nama_lengkap || !String(data.nama_lengkap).trim()) {
      throw new Error('Nama lengkap pasien wajib diisi.');
    }

    var now = nowIso_();
    var newPatient = {
      id_pasien: data.id_pasien || generateNextPatientId_(existing),
      nama_lengkap: String(data.nama_lengkap).trim(),
      tanggal_lahir: formatDateCell_(data.tanggal_lahir),
      jenis_kelamin: String(data.jenis_kelamin || '').trim(),
      no_wa: normalizedWa,
      alamat: String(data.alamat || '').trim(),
      riwayat_alergi: String(data.riwayat_alergi || '').trim(),
      penyakit_penyerta: String(data.penyakit_penyerta || '').trim(),
      konsumsi_antikoagulan: String(data.konsumsi_antikoagulan || 'Tidak').trim(),
      pengguna_pacemaker: String(data.pengguna_pacemaker || 'Tidak').trim(),
      status_hamil_menyusui: String(data.status_hamil_menyusui || 'Tidak').trim(),
      sumber_daftar: String(data.sumber_daftar || 'Klinik').trim(),
      catatan_khusus: String(data.catatan_khusus || '').trim(),
      created_at: now,
      updated_at: now,
    };

    var nextRow = sheet.getLastRow() + 1;
    writeRowByHeaders_(sheet, nextRow, SHEETS.PASIEN, newPatient);
    return newPatient;
  });
}

function updatePatient_(data) {
  return withScriptLock_(function () {
    var sheet = getSheetOrThrow_(SHEETS.PASIEN);
    var rows = readSheetObjects_(SHEETS.PASIEN);
    var targetId = String(data.id_pasien || '').trim();
    if (!targetId) throw new Error('id_pasien wajib disertakan untuk update.');

    var found = null;
    for (var i = 0; i < rows.length; i++) {
      var mappedId = String(rows[i].id_pasien || ('ROW-' + rows[i]._rowIndex)).trim();
      if (mappedId === targetId) {
        found = rows[i];
        break;
      }
    }
    if (!found) throw new Error('Pasien dengan ID ' + targetId + ' tidak ditemukan.');

    var current = mapPatientRow_(found);
    var updated = {
      id_pasien: current.id_pasien.indexOf('ROW-') === 0
        ? generateNextPatientId_(rows.map(mapPatientRow_))
        : current.id_pasien,
      nama_lengkap: data.nama_lengkap !== undefined ? String(data.nama_lengkap).trim() : current.nama_lengkap,
      tanggal_lahir: data.tanggal_lahir !== undefined ? formatDateCell_(data.tanggal_lahir) : current.tanggal_lahir,
      jenis_kelamin: data.jenis_kelamin !== undefined ? String(data.jenis_kelamin).trim() : current.jenis_kelamin,
      no_wa: data.no_wa !== undefined ? normalizePhone_(data.no_wa) : current.no_wa,
      alamat: data.alamat !== undefined ? String(data.alamat).trim() : current.alamat,
      riwayat_alergi: data.riwayat_alergi !== undefined ? String(data.riwayat_alergi).trim() : current.riwayat_alergi,
      penyakit_penyerta: data.penyakit_penyerta !== undefined ? String(data.penyakit_penyerta).trim() : current.penyakit_penyerta,
      konsumsi_antikoagulan: data.konsumsi_antikoagulan !== undefined ? String(data.konsumsi_antikoagulan).trim() : current.konsumsi_antikoagulan,
      pengguna_pacemaker: data.pengguna_pacemaker !== undefined ? String(data.pengguna_pacemaker).trim() : current.pengguna_pacemaker,
      status_hamil_menyusui: data.status_hamil_menyusui !== undefined ? String(data.status_hamil_menyusui).trim() : current.status_hamil_menyusui,
      sumber_daftar: data.sumber_daftar !== undefined ? String(data.sumber_daftar).trim() : current.sumber_daftar,
      catatan_khusus: data.catatan_khusus !== undefined ? String(data.catatan_khusus).trim() : current.catatan_khusus,
      created_at: current.created_at || nowIso_(),
      updated_at: nowIso_(),
    };

    writeRowByHeaders_(sheet, found._rowIndex, SHEETS.PASIEN, updated);
    return updated;
  });
}

function deletePatient_(idPasien) {
  return withScriptLock_(function () {
    var sheet = getSheetOrThrow_(SHEETS.PASIEN);
    var rows = readSheetObjects_(SHEETS.PASIEN);
    for (var i = 0; i < rows.length; i++) {
      var mappedId = String(rows[i].id_pasien || ('ROW-' + rows[i]._rowIndex)).trim();
      if (mappedId === String(idPasien || '').trim()) {
        sheet.deleteRow(rows[i]._rowIndex);
        return { deleted: true, id_pasien: idPasien };
      }
    }
    throw new Error('Pasien tidak ditemukan: ' + idPasien);
  });
}

// ============================================================================
// ANTREAN HARIAN & INBOUND WHATSAPP N8N
// ============================================================================

function mapQueueRow_(r, patientByWa) {
  var wa = normalizePhone_(r.no_wa);
  var rawIdPasien = String(r.id_pasien || '').trim();
  var linkedId = rawIdPasien;
  if ((!linkedId || linkedId.toUpperCase() === 'BARU') && wa && patientByWa[wa]) {
    linkedId = patientByWa[wa].id_pasien;
  }

  var status = String(r.status_antrean || '').trim() || 'Menunggu';
  var sumber = String(r.sumber_daftar || '').trim() || 'Walk-in Klinik';

  return {
    id_antrean: String(r.id_antrean || ('ROW-' + r._rowIndex)).trim(),
    tanggal: formatDateCell_(r.tanggal) || todayDateStr_(),
    no_antrean: String(r.no_antrean || ('A-' + ('000' + (r._rowIndex - 1)).slice(-3))).trim(),
    id_pasien: linkedId,
    nama_pasien: String(r.nama_pasien || (patientByWa[wa] ? patientByWa[wa].nama_lengkap : '')).trim(),
    no_wa: wa,
    keluhan_singkat: String(r.keluhan_singkat || '').trim(),
    sumber_daftar: sumber,
    status_antrean: status,
    waktu_daftar: String(r.waktu_daftar || '').trim(),
    waktu_dipanggil: String(r.waktu_dipanggil || '').trim(),
    waktu_selesai: String(r.waktu_selesai || '').trim(),
  };
}

function buildPatientWaIndex_() {
  var patients = readSheetObjects_(SHEETS.PASIEN).map(mapPatientRow_);
  var map = {};
  patients.forEach(function (p) {
    if (p.no_wa) {
      map[p.no_wa] = p;
    }
  });
  return map;
}

function getQueue_(tanggal) {
  var targetDate = formatDateCell_(tanggal) || todayDateStr_();
  var patientByWa = buildPatientWaIndex_();
  var raw = readSheetObjects_(SHEETS.ANTREAN);

  var items = raw
    .map(function (r) {
      return mapQueueRow_(r, patientByWa);
    })
    .filter(function (q) {
      return q.tanggal === targetDate;
    });

  return items;
}

function getQueueReport_(tanggal) {
  var targetDate = formatDateCell_(tanggal) || todayDateStr_();
  var items = getQueue_(targetDate);

  var summary = {
    tanggal: targetDate,
    total: items.length,
    whatsapp_n8n: 0,
    walk_in: 0,
    menunggu: 0,
    dipanggil: 0,
    dalam_tindakan: 0,
    selesai: 0,
    batal: 0,
  };

  items.forEach(function (q) {
    if (q.sumber_daftar.toLowerCase().indexOf('whatsapp') !== -1) {
      summary.whatsapp_n8n++;
    } else {
      summary.walk_in++;
    }
    switch (q.status_antrean) {
      case 'Menunggu':
        summary.menunggu++;
        break;
      case 'Dipanggil':
        summary.dipanggil++;
        break;
      case 'Dalam Tindakan':
        summary.dalam_tindakan++;
        break;
      case 'Selesai':
        summary.selesai++;
        break;
      case 'Batal':
        summary.batal++;
        break;
    }
  });

  var lines = [
    '*REPORT ANTREAN KLINIK Sp.Ak*',
    'Tanggal: ' + targetDate,
    'Total: ' + summary.total + ' (WA: ' + summary.whatsapp_n8n + ' | Walk-in: ' + summary.walk_in + ')',
    'Menunggu: ' + summary.menunggu + ' | Dipanggil: ' + summary.dipanggil + ' | Tindakan: ' + summary.dalam_tindakan + ' | Selesai: ' + summary.selesai,
    '-------------------------',
  ];

  if (items.length === 0) {
    lines.push('Belum ada pasien terdaftar hari ini.');
  } else {
    items.forEach(function (q) {
      var tag = q.sumber_daftar.toLowerCase().indexOf('whatsapp') !== -1 ? '[WA]' : '[Walk-in]';
      lines.push(
        q.no_antrean + ' ' + tag + ' ' + q.nama_pasien + ' (' + q.status_antrean + ')' +
          (q.keluhan_singkat ? ' - ' + q.keluhan_singkat : '')
      );
    });
  }

  return {
    summary: summary,
    items: items,
    whatsapp_report_text: lines.join('\n'),
  };
}

function registerWhatsAppQueue_(data) {
  return addQueue_(data, 'WhatsApp n8n');
}

function addQueue_(data, defaultSource) {
  return withScriptLock_(function () {
    var nama = String(data.nama_pasien || data.nama_lengkap || '').trim();
    if (!nama) {
      throw new Error('nama_pasien wajib diisi.');
    }

    var wa = normalizePhone_(data.no_wa);
    var tanggal = formatDateCell_(data.tanggal) || todayDateStr_();
    var sumber = String(data.sumber_daftar || defaultSource || 'Walk-in Klinik').trim();
    var keluhan = String(data.keluhan_singkat || '').trim();

    // 1. Auto-link or create patient in Pasien tab
    var patientSheet = getSheetOrThrow_(SHEETS.PASIEN);
    var existingPatients = readSheetObjects_(SHEETS.PASIEN).map(mapPatientRow_);
    var matchedPatient = null;

    if (data.id_pasien && String(data.id_pasien).toUpperCase() !== 'BARU') {
      matchedPatient = existingPatients.filter(function (p) {
        return p.id_pasien === String(data.id_pasien).trim();
      })[0];
    }
    if (!matchedPatient && wa) {
      matchedPatient = existingPatients.filter(function (p) {
        return p.no_wa === wa;
      })[0];
    }

    var isNewPatient = false;
    var idPasien = '';
    if (matchedPatient) {
      idPasien = matchedPatient.id_pasien;
    } else {
      isNewPatient = true;
      idPasien = generateNextPatientId_(existingPatients);
      var now = nowIso_();
      var newPatient = {
        id_pasien: idPasien,
        nama_lengkap: nama,
        tanggal_lahir: formatDateCell_(data.tanggal_lahir),
        jenis_kelamin: String(data.jenis_kelamin || '').trim(),
        no_wa: wa,
        alamat: String(data.alamat || '').trim(),
        riwayat_alergi: '',
        penyakit_penyerta: '',
        konsumsi_antikoagulan: '',
        pengguna_pacemaker: '',
        status_hamil_menyusui: '',
        sumber_daftar: sumber.toLowerCase().indexOf('whatsapp') !== -1 ? 'WhatsApp n8n' : 'Klinik',
        catatan_khusus: '',
        created_at: now,
        updated_at: now,
      };
      writeRowByHeaders_(patientSheet, patientSheet.getLastRow() + 1, SHEETS.PASIEN, newPatient);
    }

    // 2. Generate sequential daily queue number safely under LockService
    var queueSheet = getSheetOrThrow_(SHEETS.ANTREAN);
    var patientByWa = buildPatientWaIndex_();
    var todayItems = readSheetObjects_(SHEETS.ANTREAN)
      .map(function (r) {
        return mapQueueRow_(r, patientByWa);
      })
      .filter(function (q) {
        return q.tanggal === tanggal;
      });

    var noAntrean = generateNextQueueNumber_(todayItems);
    var sisaDiDepan = todayItems.filter(function (q) {
      return q.status_antrean === 'Menunggu' || q.status_antrean === 'Dipanggil' || q.status_antrean === 'Dalam Tindakan';
    }).length;

    var entry = {
      id_antrean: generateId_('ANT'),
      tanggal: tanggal,
      no_antrean: noAntrean,
      id_pasien: idPasien,
      nama_pasien: matchedPatient ? matchedPatient.nama_lengkap : nama,
      no_wa: wa || (matchedPatient ? matchedPatient.no_wa : ''),
      keluhan_singkat: keluhan,
      sumber_daftar: sumber,
      status_antrean: 'Menunggu',
      waktu_daftar: nowTimeStr_(),
      waktu_dipanggil: '',
      waktu_selesai: '',
    };

    writeRowByHeaders_(queueSheet, queueSheet.getLastRow() + 1, SHEETS.ANTREAN, entry);

    var replyText =
      'Terima kasih *' + entry.nama_pasien + '*, pendaftaran Anda telah tercatat.\n\n' +
      'No. Antrean: *' + entry.no_antrean + '*\n' +
      'No. RM: `' + entry.id_pasien + '`\n' +
      'Tanggal: ' + entry.tanggal + '\n' +
      'Antrean di depan Anda: ' + sisaDiDepan + ' pasien\n\n' +
      'Mohon menunggu panggilan selanjutnya dari klinik. Terima kasih.';

    return {
      queue: entry,
      no_antrean: entry.no_antrean,
      id_antrean: entry.id_antrean,
      id_pasien: entry.id_pasien,
      is_new_patient: isNewPatient,
      sisa_antrean_di_depan: sisaDiDepan,
      reply_text: replyText,
    };
  });
}

function updateQueueStatus_(data) {
  return withScriptLock_(function () {
    var sheet = getSheetOrThrow_(SHEETS.ANTREAN);
    var rows = readSheetObjects_(SHEETS.ANTREAN);
    var patientByWa = buildPatientWaIndex_();
    var targetId = String(data.id_antrean || '').trim();
    var newStatus = String(data.status_antrean || '').trim();

    if (!targetId || !newStatus) {
      throw new Error('id_antrean dan status_antrean wajib diisi.');
    }

    var found = null;
    for (var i = 0; i < rows.length; i++) {
      var mapped = mapQueueRow_(rows[i], patientByWa);
      if (mapped.id_antrean === targetId) {
        found = { raw: rows[i], mapped: mapped };
        break;
      }
    }
    if (!found) {
      throw new Error('Antrean tidak ditemukan: ' + targetId);
    }

    var updated = found.mapped;
    updated.status_antrean = newStatus;
    if (newStatus === 'Dipanggil' && !updated.waktu_dipanggil) {
      updated.waktu_dipanggil = nowTimeStr_();
    }
    if (newStatus === 'Selesai') {
      updated.waktu_selesai = nowTimeStr_();
    }

    writeRowByHeaders_(sheet, found.raw._rowIndex, SHEETS.ANTREAN, updated);
    return updated;
  });
}

// ============================================================================
// KUNJUNGAN SOAP
// ============================================================================

function safeJsonParse_(val, fallback) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(String(val));
  } catch (e) {
    return fallback;
  }
}

function mapVisitRow_(r) {
  return {
    id_kunjungan: String(r.id_kunjungan || ('ROW-' + r._rowIndex)).trim(),
    id_pasien: String(r.id_pasien || '').trim(),
    id_antrean: String(r.id_antrean || '').trim(),
    tanggal_kunjungan: formatDateCell_(r.tanggal_kunjungan),
    sesi_ke: Number(r.sesi_ke) || 1,
    target_sesi: Number(r.target_sesi) || 6,
    keluhan_utama: String(r.keluhan_utama || '').trim(),
    anamnesis_rps: String(r.anamnesis_rps || '').trim(),
    td_sistolik: r.td_sistolik === '' ? '' : Number(r.td_sistolik),
    td_diastolik: r.td_diastolik === '' ? '' : Number(r.td_diastolik),
    nadi: r.nadi === '' ? '' : Number(r.nadi),
    suhu: r.suhu === '' ? '' : Number(r.suhu),
    skor_nyeri_awal: Number(r.skor_nyeri_awal) || 0,
    skor_nyeri_akhir: Number(r.skor_nyeri_akhir) || 0,
    pemeriksaan_fisik: String(r.pemeriksaan_fisik || '').trim(),
    diagnosis_icd10: String(r.diagnosis_icd10 || '').trim(),
    diagnosis_kerja: String(r.diagnosis_kerja || '').trim(),
    modalitas_terapi: safeJsonParse_(r.modalitas_terapi, []),
    parameter_ea: safeJsonParse_(r.parameter_ea, null),
    titik_akupunktur: safeJsonParse_(r.titik_akupunktur, []),
    edukasi_pasien: String(r.edukasi_pasien || '').trim(),
    rencana_kontrol: formatDateCell_(r.rencana_kontrol),
    status_kunjungan: String(r.status_kunjungan || 'Selesai').trim(),
    created_at: String(r.created_at || ''),
  };
}

function getVisits_(idPasien) {
  var rows = readSheetObjects_(SHEETS.KUNJUNGAN).map(mapVisitRow_);
  if (idPasien) {
    rows = rows.filter(function (v) {
      return v.id_pasien === String(idPasien).trim();
    });
  }
  rows.sort(function (a, b) {
    return (b.tanggal_kunjungan + b.created_at).localeCompare(a.tanggal_kunjungan + a.created_at);
  });
  return rows;
}

function createVisit_(data) {
  return withScriptLock_(function () {
    if (!data.id_pasien) throw new Error('id_pasien wajib diisi.');
    var sheet = getSheetOrThrow_(SHEETS.KUNJUNGAN);

    var record = {
      id_kunjungan: data.id_kunjungan || generateId_('SOAP'),
      id_pasien: String(data.id_pasien).trim(),
      id_antrean: String(data.id_antrean || '').trim(),
      tanggal_kunjungan: formatDateCell_(data.tanggal_kunjungan) || todayDateStr_(),
      sesi_ke: Number(data.sesi_ke) || 1,
      target_sesi: Number(data.target_sesi) || 6,
      keluhan_utama: String(data.keluhan_utama || '').trim(),
      anamnesis_rps: String(data.anamnesis_rps || '').trim(),
      td_sistolik: data.td_sistolik === '' || data.td_sistolik === undefined ? '' : Number(data.td_sistolik),
      td_diastolik: data.td_diastolik === '' || data.td_diastolik === undefined ? '' : Number(data.td_diastolik),
      nadi: data.nadi === '' || data.nadi === undefined ? '' : Number(data.nadi),
      suhu: data.suhu === '' || data.suhu === undefined ? '' : Number(data.suhu),
      skor_nyeri_awal: Number(data.skor_nyeri_awal) || 0,
      skor_nyeri_akhir: Number(data.skor_nyeri_akhir) || 0,
      pemeriksaan_fisik: String(data.pemeriksaan_fisik || '').trim(),
      diagnosis_icd10: String(data.diagnosis_icd10 || '').trim(),
      diagnosis_kerja: String(data.diagnosis_kerja || '').trim(),
      modalitas_terapi: JSON.stringify(Array.isArray(data.modalitas_terapi) ? data.modalitas_terapi : []),
      parameter_ea: data.parameter_ea ? JSON.stringify(data.parameter_ea) : '',
      titik_akupunktur: JSON.stringify(Array.isArray(data.titik_akupunktur) ? data.titik_akupunktur : []),
      edukasi_pasien: String(data.edukasi_pasien || '').trim(),
      rencana_kontrol: formatDateCell_(data.rencana_kontrol),
      status_kunjungan: String(data.status_kunjungan || 'Selesai').trim(),
      created_at: nowIso_(),
    };

    writeRowByHeaders_(sheet, sheet.getLastRow() + 1, SHEETS.KUNJUNGAN, record);

    // Auto-complete linked queue entry if id_antrean is provided
    if (record.id_antrean) {
      var qSheet = getSheetOrThrow_(SHEETS.ANTREAN);
      var qRows = readSheetObjects_(SHEETS.ANTREAN);
      var patientByWa = buildPatientWaIndex_();
      for (var i = 0; i < qRows.length; i++) {
        var mapped = mapQueueRow_(qRows[i], patientByWa);
        if (mapped.id_antrean === record.id_antrean) {
          mapped.status_antrean = 'Selesai';
          mapped.waktu_selesai = nowTimeStr_();
          writeRowByHeaders_(qSheet, qRows[i]._rowIndex, SHEETS.ANTREAN, mapped);
          break;
        }
      }
    }

    return mapVisitRow_(record);
  });
}

function updateVisit_(data) {
  return withScriptLock_(function () {
    var sheet = getSheetOrThrow_(SHEETS.KUNJUNGAN);
    var rows = readSheetObjects_(SHEETS.KUNJUNGAN);
    var targetId = String(data.id_kunjungan || '').trim();
    if (!targetId) throw new Error('id_kunjungan wajib diisi.');

    var found = null;
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].id_kunjungan || '').trim() === targetId) {
        found = rows[i];
        break;
      }
    }
    if (!found) throw new Error('Kunjungan tidak ditemukan: ' + targetId);

    var record = {
      id_kunjungan: targetId,
      id_pasien: String(data.id_pasien || found.id_pasien).trim(),
      id_antrean: String(data.id_antrean !== undefined ? data.id_antrean : found.id_antrean || '').trim(),
      tanggal_kunjungan: formatDateCell_(data.tanggal_kunjungan || found.tanggal_kunjungan),
      sesi_ke: Number(data.sesi_ke) || Number(found.sesi_ke) || 1,
      target_sesi: Number(data.target_sesi) || Number(found.target_sesi) || 6,
      keluhan_utama: String(data.keluhan_utama || '').trim(),
      anamnesis_rps: String(data.anamnesis_rps || '').trim(),
      td_sistolik: data.td_sistolik === '' || data.td_sistolik === undefined ? '' : Number(data.td_sistolik),
      td_diastolik: data.td_diastolik === '' || data.td_diastolik === undefined ? '' : Number(data.td_diastolik),
      nadi: data.nadi === '' || data.nadi === undefined ? '' : Number(data.nadi),
      suhu: data.suhu === '' || data.suhu === undefined ? '' : Number(data.suhu),
      skor_nyeri_awal: Number(data.skor_nyeri_awal) || 0,
      skor_nyeri_akhir: Number(data.skor_nyeri_akhir) || 0,
      pemeriksaan_fisik: String(data.pemeriksaan_fisik || '').trim(),
      diagnosis_icd10: String(data.diagnosis_icd10 || '').trim(),
      diagnosis_kerja: String(data.diagnosis_kerja || '').trim(),
      modalitas_terapi: JSON.stringify(Array.isArray(data.modalitas_terapi) ? data.modalitas_terapi : []),
      parameter_ea: data.parameter_ea ? JSON.stringify(data.parameter_ea) : '',
      titik_akupunktur: JSON.stringify(Array.isArray(data.titik_akupunktur) ? data.titik_akupunktur : []),
      edukasi_pasien: String(data.edukasi_pasien || '').trim(),
      rencana_kontrol: formatDateCell_(data.rencana_kontrol),
      status_kunjungan: String(data.status_kunjungan || 'Selesai').trim(),
      created_at: String(found.created_at || nowIso_()),
    };

    writeRowByHeaders_(sheet, found._rowIndex, SHEETS.KUNJUNGAN, record);
    return mapVisitRow_(record);
  });
}

// ============================================================================
// MASTER TITIK AKUPUNKTUR
// ============================================================================

function getMasterPoints_() {
  return readSheetObjects_(SHEETS.MASTER_TITIK).map(function (r) {
    return {
      id_titik: String(r.id_titik || ('ROW-' + r._rowIndex)).trim(),
      kode_titik: String(r.kode_titik || '').trim().toUpperCase(),
      nama_anatomi_who: String(r.nama_anatomi_who || '').trim(),
      indikasi_klinis_singkat: String(r.indikasi_klinis_singkat || '').trim(),
    };
  });
}

function createMasterPoint_(data) {
  return withScriptLock_(function () {
    var sheet = getSheetOrThrow_(SHEETS.MASTER_TITIK);
    var kode = String(data.kode_titik || '').trim().toUpperCase();
    if (!kode) throw new Error('kode_titik wajib diisi.');

    var record = {
      id_titik: data.id_titik || generateId_('PT'),
      kode_titik: kode,
      nama_anatomi_who: String(data.nama_anatomi_who || '').trim(),
      indikasi_klinis_singkat: String(data.indikasi_klinis_singkat || '').trim(),
    };
    writeRowByHeaders_(sheet, sheet.getLastRow() + 1, SHEETS.MASTER_TITIK, record);
    return record;
  });
}

function updateMasterPoint_(data) {
  return withScriptLock_(function () {
    var sheet = getSheetOrThrow_(SHEETS.MASTER_TITIK);
    var rows = readSheetObjects_(SHEETS.MASTER_TITIK);
    var targetId = String(data.id_titik || '').trim();
    for (var i = 0; i < rows.length; i++) {
      var id = String(rows[i].id_titik || ('ROW-' + rows[i]._rowIndex)).trim();
      if (id === targetId) {
        var record = {
          id_titik: targetId,
          kode_titik: String(data.kode_titik || '').trim().toUpperCase(),
          nama_anatomi_who: String(data.nama_anatomi_who || '').trim(),
          indikasi_klinis_singkat: String(data.indikasi_klinis_singkat || '').trim(),
        };
        writeRowByHeaders_(sheet, rows[i]._rowIndex, SHEETS.MASTER_TITIK, record);
        return record;
      }
    }
    throw new Error('Master titik tidak ditemukan: ' + targetId);
  });
}

function deleteMasterPoint_(idTitik) {
  return withScriptLock_(function () {
    var sheet = getSheetOrThrow_(SHEETS.MASTER_TITIK);
    var rows = readSheetObjects_(SHEETS.MASTER_TITIK);
    for (var i = 0; i < rows.length; i++) {
      var id = String(rows[i].id_titik || ('ROW-' + rows[i]._rowIndex)).trim();
      if (id === String(idTitik || '').trim()) {
        sheet.deleteRow(rows[i]._rowIndex);
        return { deleted: true, id_titik: idTitik };
      }
    }
    throw new Error('Master titik tidak ditemukan: ' + idTitik);
  });
}

// ============================================================================
// PENGATURAN KLINIK
// ============================================================================

function getSettings_() {
  var rows = readSheetObjects_(SHEETS.PENGATURAN);
  var settings = {};
  rows.forEach(function (r) {
    var k = String(r.key || '').trim();
    if (k) settings[k] = String(r.value || '');
  });
  return settings;
}

function saveSettings_(data) {
  return withScriptLock_(function () {
    var sheet = getSheetOrThrow_(SHEETS.PENGATURAN);
    var rows = readSheetObjects_(SHEETS.PENGATURAN);
    var existingMap = {};
    rows.forEach(function (r) {
      var k = String(r.key || '').trim();
      if (k) existingMap[k] = r._rowIndex;
    });

    Object.keys(data || {}).forEach(function (k) {
      if (k === 'action' || k === 'secret') return;
      var val = data[k] === undefined || data[k] === null ? '' : String(data[k]);
      if (existingMap[k]) {
        sheet.getRange(existingMap[k], 1, 1, 2).setValues([[k, val]]);
      } else {
        sheet.getRange(sheet.getLastRow() + 1, 1, 1, 2).setValues([[k, val]]);
      }
    });

    return getSettings_();
  });
}
