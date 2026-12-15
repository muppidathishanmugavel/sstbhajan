/**
 * SST BHAJAN – Google Sheets Backend (Google Apps Script Web App)
 *
 * Setup:
 * 1. Open your Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs and save.
 * 3. Go to Project Settings (gear icon) -> Script Properties -> Add:
 *      Key: ADMIN_PASSCODE
 *      Value: <your-secret-admin-passcode>
 * 4. Run `setupSheets()` once from the editor to create the tabs & 14 categories.
 * 5. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 6. Copy the Web App URL and set it as VITE_GOOGLE_SHEET_API_URL in Vercel
 *    (or paste it in SST BHAJAN Admin -> Google Sheets settings).
 */

var SHEET_NAMES = {
  CATEGORIES: 'Categories',
  SONGS: 'Songs',
  SUBMISSIONS: 'Submissions',
  SUGGESTIONS: 'Suggestions',
  SUBSCRIBERS: 'Subscribers',
  LOGS: 'Logs',
};

function getAdminPasscode_() {
  return PropertiesService.getScriptProperties().getProperty('ADMIN_PASSCODE') || '';
}

function jsonOutput_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreateSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    }
  }
  return sheet;
}

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var catSheet = getOrCreateSheet_(ss, SHEET_NAMES.CATEGORIES, [
    'id',
    'name_ta',
    'slug',
    'description_ta',
    'icon_key',
    'sort_order',
  ]);

  if (catSheet.getLastRow() <= 1) {
    var defaults = [
      ['cat-vinayagar', 'விநாயகர் பாடல்கள்', 'vinayagar', 'முழுமுதற் கடவுள் ஸ்ரீ விநாயகப் பெருமான் துதிப் பாடல்கள்', 'vinayagar', 1],
      ['cat-amman', 'அம்மன் பாடல்கள்', 'amman', 'அன்னை பராசக்தி மற்றும் அம்மன் திருவருள் பாடல்கள்', 'amman', 2],
      ['cat-ayyappan', 'ஐயப்பன் பாடல்கள்', 'ayyappan', 'சபரிமலை ஸ்ரீ ஐயப்ப சுவாமி சரணப் பாடல்கள்', 'ayyappan', 3],
      ['cat-shivan', 'சிவன் பாடல்கள்', 'shivan', 'எம்பெருமான் சிவபெருமான் தேவார மற்றும் பஜனைப் பாடல்கள்', 'shivan', 4],
      ['cat-murugan', 'முருகன் பாடல்கள்', 'murugan', 'திருமுருகப் பெருமான் கந்தர் மற்றும் பஜனைப் பாடல்கள்', 'murugan', 5],
      ['cat-perumal', 'பெருமாள் பாடல்கள்', 'perumal', 'ஸ்ரீமன் நாராயணன் மற்றும் திருப்பதி பெருமாள் பாடல்கள்', 'perumal', 6],
      ['cat-krishnar', 'கிருஷ்ணர் பாடல்கள்', 'krishnar', 'ஸ்ரீ கண்ணன் மற்றும் கோபால கிருஷ்ணன் பஜனைப் பாடல்கள்', 'krishnar', 7],
      ['cat-ramar', 'ராமர் பாடல்கள்', 'ramar', 'ஸ்ரீ ராமச்சந்திர மூர்த்தி நாம சங்கீர்த்தனப் பாடல்கள்', 'ramar', 8],
      ['cat-anjaneyar', 'ஆஞ்சநேயர் பாடல்கள்', 'anjaneyar', 'ஸ்ரீ ராம பக்த ஆஞ்சநேயர் வீரத் துதிப் பாடல்கள்', 'anjaneyar', 9],
      ['cat-durga', 'துர்க்கை அம்மன் பாடல்கள்', 'durga', 'ஸ்ரீ துர்க்கை அம்மன் கவச மற்றும் ராகுகாலப் பாடல்கள்', 'durga', 10],
      ['cat-lakshmi', 'லட்சுமி பாடல்கள்', 'lakshmi', 'ஸ்ரீ மகாலட்சுமி அஷ்டலட்சுமி திருவருள் பாடல்கள்', 'lakshmi', 11],
      ['cat-saraswathi', 'சரஸ்வதி பாடல்கள்', 'saraswathi', 'கலைமகள் ஸ்ரீ சரஸ்வதி தேவி ஞானப் பாடல்கள்', 'saraswathi', 12],
      ['cat-navagraha', 'நவக்கிரக பாடல்கள்', 'navagraha', 'ஒன்பது கோள்களின் அருள் வேண்டிப் பாடும் பாடல்கள்', 'navagraha', 13],
      ['cat-general', 'பொதுவான பக்திப் பாடல்கள்', 'general-bhajan', 'மங்கள ஆரத்தி, நாமாவளி மற்றும் பொதுவான பஜனைப் பாடல்கள்', 'lamp', 14],
    ];
    defaults.forEach(function (row) {
      catSheet.appendRow(row);
    });
  }

  getOrCreateSheet_(ss, SHEET_NAMES.SONGS, [
    'id',
    'title',
    'normalized_title',
    'category_id',
    'lyrics',
    'author',
    'notes',
    'is_featured',
    'book_page_order',
    'status',
    'created_at',
    'updated_at',
  ]);

  getOrCreateSheet_(ss, SHEET_NAMES.SUBMISSIONS, [
    'id',
    'submission_type',
    'title',
    'category_id',
    'category_name_ta',
    'lyrics',
    'author',
    'notes',
    'contact_info',
    'file_name',
    'file_data_url',
    'extracted_text',
    'status',
    'admin_note',
    'published_song_id',
    'created_at',
    'reviewed_at',
  ]);

  getOrCreateSheet_(ss, SHEET_NAMES.SUGGESTIONS, [
    'id',
    'report_type',
    'related_song_id',
    'song_name',
    'deity_name',
    'details_or_lyrics',
    'source_reference',
    'sender_name',
    'sender_area',
    'sender_mobile',
    'attachment_names',
    'attachment_data_urls',
    'status',
    'admin_note',
    'created_at',
    'reviewed_at',
  ]);

  getOrCreateSheet_(ss, SHEET_NAMES.LOGS, [
    'id',
    'action_type',
    'target_type',
    'target_id',
    'summary_ta',
    'created_at',
  ]);

  getOrCreateSheet_(ss, SHEET_NAMES.SUBSCRIBERS, [
    'id',
    'email',
    'name',
    'village',
    'district',
    'installed_pwa',
    'notification_enabled',
    'preferred_time',
    'push_subscription_json',
    'device_info',
    'created_at',
    'updated_at',
  ]);
}

function readSheetObjects_(sheet) {
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (!row[0]) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = row[j];
    }
    rows.push(obj);
  }
  return rows;
}

function upsertRowById_(sheet, headers, obj) {
  var values = sheet.getDataRange().getValues();
  var rowIndex = -1;
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === String(obj.id)) {
      rowIndex = i + 1;
      break;
    }
  }
  var rowValues = headers.map(function (h) {
    var v = obj[h];
    if (Array.isArray(v)) return JSON.stringify(v);
    return v === undefined || v === null ? '' : v;
  });
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, headers.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }
}

function deleteRowById_(sheet, id) {
  var values = sheet.getDataRange().getValues();
  for (var i = values.length - 1; i >= 1; i--) {
    if (String(values[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  return false;
}

function saveDriveFileIfAny_(ss, fileName, dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string' || dataUrl.indexOf('base64,') === -1) {
    return '';
  }
  try {
    var parts = dataUrl.split(',');
    var mimeMatch = parts[0].match(/data:([^;]+);base64/);
    var mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    var bytes = Utilities.base64Decode(parts[1]);
    var blob = Utilities.newBlob(bytes, mimeType, fileName || 'attachment');
    var folderName = 'SST_BHAJAN_Uploads';
    var folders = DriveApp.getFoldersByName(folderName);
    var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    return file.getUrl();
  } catch (err) {
    return '';
  }
}

/**
 * Prevent spreadsheet formula injection (=, +, -, @) from untrusted public forms.
 */
function sanitizeCellText_(val, maxLen) {
  var s = String(val === undefined || val === null ? '' : val).slice(0, maxLen || 15000);
  if (/^[=+\-@\t\r]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function requireAdmin_(body) {
  var cache = CacheService.getScriptCache();
  var lockKey = 'admin_lockout';
  var failKey = 'admin_fail_count';
  if (cache.get(lockKey)) {
    throw new Error('பல தவறான முயற்சிகள்: 15 நிமிடங்களுக்குப் பிறகு மீண்டும் முயலவும்.');
  }

  var expected = getAdminPasscode_();
  if (!expected) {
    throw new Error('ADMIN_PASSCODE Script Property is not set in Google Apps Script.');
  }
  if (!body || String(body.adminPasscode || '') !== String(expected)) {
    var fails = Number(cache.get(failKey) || '0') + 1;
    cache.put(failKey, String(fails), 900);
    if (fails >= 5) {
      cache.put(lockKey, '1', 900);
    }
    throw new Error('தவறான நிர்வாகி கடவுச்சொல்.');
  }
  cache.remove(failKey);
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) || 'getBookData';
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'getBookData') {
      var cats = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.CATEGORIES)).map(function (c) {
        return {
          id: String(c.id),
          name_ta: String(c.name_ta),
          slug: String(c.slug),
          description_ta: String(c.description_ta || ''),
          icon_key: String(c.icon_key || 'lamp'),
          sort_order: Number(c.sort_order) || 100,
        };
      });

      var songs = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.SONGS))
        .filter(function (s) {
          return String(s.status || 'published') === 'published';
        })
        .map(function (s) {
          return {
            id: String(s.id),
            title: String(s.title),
            normalized_title: String(s.normalized_title || s.title),
            category_id: String(s.category_id),
            lyrics: String(s.lyrics),
            author: String(s.author || ''),
            notes: String(s.notes || ''),
            is_featured: s.is_featured === true || String(s.is_featured).toLowerCase() === 'true',
            book_page_order: Number(s.book_page_order) || 1000,
            status: 'published',
            created_at: String(s.created_at || new Date().toISOString()),
            updated_at: String(s.updated_at || new Date().toISOString()),
          };
        });

      return jsonOutput_({ ok: true, categories: cats, songs: songs });
    }

    return jsonOutput_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return jsonOutput_({ ok: false, error: err.message });
  }
}

/**
 * Optional: Set a daily Time-driven Trigger (7pm-8pm IST) in Apps Script
 * to also email all registered subscribers a gentle devotional reminder.
 */
function sendDailyEveningEmailReminders() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var rows = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.SUBSCRIBERS));
  var appUrl = 'https://sstbhajan.vercel.app';
  var subject = 'SST BHAJAN – மாலை 7 மணி பஜனைப் பாடல்கள் நினைவூட்டல்';
  var body =
    'வணக்கம்!\n\n' +
    'மாலை 7 மணி வழிபாட்டு நேரத்திற்கான தமிழ் பக்திப் பாடல்களைப் படிக்க SST BHAJAN டிஜிட்டல் புத்தகத்தைத் திறக்கவும்:\n' +
    appUrl +
    '\n\n— சங்கன்திரடு தேவர் சமுதாய அறக்கட்டளை';

  for (var i = 0; i < rows.length; i++) {
    var email = String(rows[i].email || '').trim();
    if (email && email.indexOf('@') !== -1) {
      try {
        MailApp.sendEmail(email, subject, body);
      } catch (e) {
        // Ignore individual bounce
      }
    }
  }
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var action = body.action;
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var now = new Date().toISOString();

    if (action === 'submitSong') {
      var subSheet = getOrCreateSheet_(ss, SHEET_NAMES.SUBMISSIONS, [
        'id', 'submission_type', 'title', 'category_id', 'category_name_ta', 'lyrics', 'author',
        'notes', 'contact_info', 'file_name', 'file_data_url', 'extracted_text', 'status',
        'admin_note', 'published_song_id', 'created_at', 'reviewed_at',
      ]);
      var p = body.payload || {};
      var driveUrl = saveDriveFileIfAny_(ss, p.file_name, p.file_data_url);
      var subRow = {
        id: p.id || 'sub-' + Date.now(),
        submission_type: p.submission_type === 'upload' ? 'upload' : 'typed',
        title: sanitizeCellText_(p.title, 200),
        category_id: sanitizeCellText_(p.category_id, 80),
        category_name_ta: sanitizeCellText_(p.category_name_ta, 120),
        lyrics: sanitizeCellText_(p.lyrics, 20000),
        author: sanitizeCellText_(p.author, 150),
        notes: sanitizeCellText_(p.notes, 500),
        contact_info: sanitizeCellText_(p.contact_info, 150),
        file_name: sanitizeCellText_(p.file_name, 200),
        file_data_url: driveUrl,
        extracted_text: sanitizeCellText_(p.extracted_text, 20000),
        status: 'pending',
        admin_note: '',
        published_song_id: '',
        created_at: p.created_at || now,
        reviewed_at: '',
      };
      upsertRowById_(subSheet, subSheet.getRange(1, 1, 1, subSheet.getLastColumn()).getValues()[0], subRow);
      return jsonOutput_({ ok: true, id: subRow.id });
    }

    if (action === 'submitSuggestion') {
      var sugSheet = getOrCreateSheet_(ss, SHEET_NAMES.SUGGESTIONS, [
        'id', 'report_type', 'related_song_id', 'song_name', 'deity_name', 'details_or_lyrics',
        'source_reference', 'sender_name', 'sender_area', 'sender_mobile', 'attachment_names',
        'attachment_data_urls', 'status', 'admin_note', 'created_at', 'reviewed_at',
      ]);
      var sp = body.payload || {};
      var urls = [];
      var names = sp.attachment_names || [];
      var dataUrls = sp.attachment_data_urls || [];
      for (var i = 0; i < dataUrls.length; i++) {
        var u = saveDriveFileIfAny_(ss, names[i] || 'ref-' + (i + 1), dataUrls[i]);
        if (u) urls.push(u);
      }
      var sugRow = {
        id: sp.id || 'sug-' + Date.now(),
        report_type: sp.report_type || 'new_song',
        related_song_id: sanitizeCellText_(sp.related_song_id, 80),
        song_name: sanitizeCellText_(sp.song_name, 200),
        deity_name: sanitizeCellText_(sp.deity_name, 120),
        details_or_lyrics: sanitizeCellText_(sp.details_or_lyrics, 15000),
        source_reference: sanitizeCellText_(sp.source_reference, 300),
        sender_name: sanitizeCellText_(sp.sender_name, 120),
        sender_area: sanitizeCellText_(sp.sender_area, 120),
        sender_mobile: sanitizeCellText_(sp.sender_mobile, 30),
        attachment_names: names,
        attachment_data_urls: urls,
        status: 'pending',
        admin_note: '',
        created_at: sp.created_at || now,
        reviewed_at: '',
      };
      upsertRowById_(sugSheet, sugSheet.getRange(1, 1, 1, sugSheet.getLastColumn()).getValues()[0], sugRow);
      return jsonOutput_({ ok: true, id: sugRow.id });
    }

    if (action === 'registerSubscriber') {
      var subrSheet = getOrCreateSheet_(ss, SHEET_NAMES.SUBSCRIBERS, [
        'id', 'email', 'name', 'village', 'district', 'installed_pwa', 'notification_enabled',
        'preferred_time', 'push_subscription_json', 'device_info', 'created_at', 'updated_at',
      ]);
      var sb = body.payload || {};
      var cleanEmail = String(sb.email || '').trim().toLowerCase();
      if (!cleanEmail) throw new Error('Email is required');

      // Ensure village & district columns exist if sheet was created earlier
      var curHeaders = subrSheet.getRange(1, 1, 1, subrSheet.getLastColumn()).getValues()[0];
      if (curHeaders.indexOf('village') === -1) {
        subrSheet.insertColumnsAfter(3, 2);
        subrSheet.getRange(1, 4).setValue('village');
        subrSheet.getRange(1, 5).setValue('district');
      }

      // Deduplicate by email if already registered; preserve existing personal info if already present
      var existingRows = readSheetObjects_(subrSheet);
      var existingRow = null;
      for (var sIdx = 0; sIdx < existingRows.length; sIdx++) {
        if (String(existingRows[sIdx].email || '').trim().toLowerCase() === cleanEmail) {
          existingRow = existingRows[sIdx];
          break;
        }
      }

      var subrRow = {
        id: (existingRow && String(existingRow.id)) || sb.id || 'usr-' + Date.now(),
        email: sanitizeCellText_(cleanEmail, 160),
        name: sanitizeCellText_((existingRow && existingRow.name) || sb.name || '', 120),
        village: sanitizeCellText_((existingRow && existingRow.village) || sb.village || '', 120),
        district: sanitizeCellText_((existingRow && existingRow.district) || sb.district || '', 120),
        installed_pwa: Boolean(sb.installed_pwa || (existingRow && existingRow.installed_pwa)),
        notification_enabled: Boolean(sb.notification_enabled),
        preferred_time: String(sb.preferred_time || '19:00').slice(0, 10),
        push_subscription_json: sb.push_subscription_json
          ? String(sb.push_subscription_json).slice(0, 4000)
          : (existingRow && String(existingRow.push_subscription_json || '')) || '',
        device_info: sanitizeCellText_(sb.device_info, 160),
        created_at: (existingRow && String(existingRow.created_at || now)) || now,
        updated_at: now,
      };
      var subrHeaders = subrSheet.getRange(1, 1, 1, subrSheet.getLastColumn()).getValues()[0];
      upsertRowById_(subrSheet, subrHeaders, subrRow);
      return jsonOutput_({ ok: true, id: subrRow.id });
    }

    // Cron / Push Fetch endpoint (protected by CRON_SECRET or ADMIN_PASSCODE)
    if (action === 'getPushSubscribers') {
      var cronSecret = PropertiesService.getScriptProperties().getProperty('CRON_SECRET') || '';
      var adminPass = getAdminPasscode_();
      var provided = String(body.secret || body.adminPasscode || '');
      if (!provided || (provided !== adminPass && (!cronSecret || provided !== cronSecret))) {
        throw new Error('Unauthorized');
      }
      var list = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.SUBSCRIBERS))
        .filter(function (r) {
          return Boolean(r.push_subscription_json);
        })
        .map(function (r) {
          return {
            id: String(r.id),
            email: String(r.email || ''),
            push_subscription_json: String(r.push_subscription_json || ''),
          };
        });
      return jsonOutput_({ ok: true, subscribers: list });
    }

    // All actions below require Admin Passcode
    requireAdmin_(body);

    if (action === 'verifyAdmin') {
      return jsonOutput_({ ok: true });
    }

    if (action === 'getAdminQueues') {
      var submissions = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.SUBMISSIONS)).map(function (r) {
        return {
          id: String(r.id),
          submission_type: String(r.submission_type || 'typed'),
          title: String(r.title || ''),
          category_id: r.category_id ? String(r.category_id) : null,
          category_name_ta: String(r.category_name_ta || ''),
          lyrics: String(r.lyrics || ''),
          author: String(r.author || ''),
          notes: String(r.notes || ''),
          contact_info: String(r.contact_info || ''),
          file_url: String(r.file_data_url || ''),
          file_name: String(r.file_name || ''),
          extracted_text: String(r.extracted_text || ''),
          status: String(r.status || 'pending'),
          admin_note: String(r.admin_note || ''),
          published_song_id: r.published_song_id ? String(r.published_song_id) : null,
          created_at: String(r.created_at || ''),
          reviewed_at: r.reviewed_at ? String(r.reviewed_at) : null,
        };
      });

      var suggestions = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.SUGGESTIONS)).map(function (r) {
        var parsedUrls = [];
        var parsedNames = [];
        try { parsedUrls = JSON.parse(r.attachment_data_urls || '[]'); } catch (err) {}
        try { parsedNames = JSON.parse(r.attachment_names || '[]'); } catch (err) {}
        return {
          id: String(r.id),
          report_type: String(r.report_type || 'new_song'),
          related_song_id: r.related_song_id ? String(r.related_song_id) : null,
          song_name: String(r.song_name || ''),
          deity_name: String(r.deity_name || ''),
          details_or_lyrics: String(r.details_or_lyrics || ''),
          source_reference: String(r.source_reference || ''),
          sender_name: String(r.sender_name || ''),
          sender_area: String(r.sender_area || ''),
          sender_mobile: String(r.sender_mobile || ''),
          attachment_urls: Array.isArray(parsedUrls) ? parsedUrls : [],
          attachment_names: Array.isArray(parsedNames) ? parsedNames : [],
          status: String(r.status || 'pending'),
          admin_note: String(r.admin_note || ''),
          created_at: String(r.created_at || ''),
          reviewed_at: r.reviewed_at ? String(r.reviewed_at) : null,
        };
      });

      var logs = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.LOGS));
      var subscribers = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.SUBSCRIBERS)).map(function (r) {
        return {
          id: String(r.id),
          email: String(r.email || ''),
          name: String(r.name || ''),
          village: String(r.village || ''),
          district: String(r.district || ''),
          installed_pwa: r.installed_pwa === true || String(r.installed_pwa).toLowerCase() === 'true',
          notification_enabled:
            r.notification_enabled === true || String(r.notification_enabled).toLowerCase() === 'true',
          preferred_time: String(r.preferred_time || '19:00'),
          push_subscription_json: String(r.push_subscription_json || ''),
          device_info: String(r.device_info || ''),
          created_at: String(r.created_at || ''),
          updated_at: String(r.updated_at || ''),
        };
      });
      return jsonOutput_({
        ok: true,
        submissions: submissions,
        suggestions: suggestions,
        logs: logs,
        subscribers: subscribers,
      });
    }

    if (action === 'saveSong') {
      var songSheet = getOrCreateSheet_(ss, SHEET_NAMES.SONGS, [
        'id', 'title', 'normalized_title', 'category_id', 'lyrics', 'author', 'notes',
        'is_featured', 'book_page_order', 'status', 'created_at', 'updated_at',
      ]);
      var songHeaders = songSheet.getRange(1, 1, 1, songSheet.getLastColumn()).getValues()[0];
      upsertRowById_(songSheet, songHeaders, body.song);
      return jsonOutput_({ ok: true, song: body.song });
    }

    if (action === 'deleteSong') {
      deleteRowById_(ss.getSheetByName(SHEET_NAMES.SONGS), body.songId);
      return jsonOutput_({ ok: true });
    }

    if (action === 'saveCategory') {
      var catSheet = ss.getSheetByName(SHEET_NAMES.CATEGORIES);
      var catHeaders = catSheet.getRange(1, 1, 1, catSheet.getLastColumn()).getValues()[0];
      upsertRowById_(catSheet, catHeaders, body.category);
      return jsonOutput_({ ok: true, category: body.category });
    }

    if (action === 'deleteCategory') {
      deleteRowById_(ss.getSheetByName(SHEET_NAMES.CATEGORIES), body.categoryId);
      return jsonOutput_({ ok: true });
    }

    if (action === 'updateSubmission') {
      var subS = ss.getSheetByName(SHEET_NAMES.SUBMISSIONS);
      var subH = subS.getRange(1, 1, 1, subS.getLastColumn()).getValues()[0];
      upsertRowById_(subS, subH, body.submission);
      return jsonOutput_({ ok: true });
    }

    if (action === 'updateSuggestion') {
      var sugS = ss.getSheetByName(SHEET_NAMES.SUGGESTIONS);
      var sugH = sugS.getRange(1, 1, 1, sugS.getLastColumn()).getValues()[0];
      upsertRowById_(sugS, sugH, body.suggestion);
      return jsonOutput_({ ok: true });
    }

    if (action === 'appendLog') {
      var logS = getOrCreateSheet_(ss, SHEET_NAMES.LOGS, [
        'id', 'action_type', 'target_type', 'target_id', 'summary_ta', 'created_at',
      ]);
      var logH = logS.getRange(1, 1, 1, logS.getLastColumn()).getValues()[0];
      upsertRowById_(logS, logH, body.log);
      return jsonOutput_({ ok: true });
    }

    if (action === 'pushAllSongs') {
      var sSheet = getOrCreateSheet_(ss, SHEET_NAMES.SONGS, [
        'id', 'title', 'normalized_title', 'category_id', 'lyrics', 'author', 'notes',
        'is_featured', 'book_page_order', 'status', 'created_at', 'updated_at',
      ]);
      var sHeaders = sSheet.getRange(1, 1, 1, sSheet.getLastColumn()).getValues()[0];
      var list = body.songs || [];
      for (var k = 0; k < list.length; k++) {
        upsertRowById_(sSheet, sHeaders, list[k]);
      }
      return jsonOutput_({ ok: true, count: list.length });
    }

    return jsonOutput_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return jsonOutput_({ ok: false, error: err.message });
  }
}

/**
 * Optional: Set a daily Time-driven Trigger (7pm-8pm IST) in Apps Script
 * to also email all registered subscribers a gentle devotional reminder.
 */
function sendDailyEveningEmailReminders() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var rows = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.SUBSCRIBERS));
  var appUrl = 'https://sstbhajan.vercel.app';
  var subject = 'SST BHAJAN – மாலை 7 மணி பஜனைப் பாடல்கள் நினைவூட்டல்';
  var body =
    'வணக்கம்!\n\n' +
    'மாலை 7 மணி வழிபாட்டு நேரத்திற்கான தமிழ் பக்திப் பாடல்களைப் படிக்க SST BHAJAN டிஜிட்டல் புத்தகத்தைத் திறக்கவும்:\n' +
    appUrl +
    '\n\n— சங்கன்திரடு தேவர் சமுதாய அறக்கட்டளை';

  for (var i = 0; i < rows.length; i++) {
    var email = String(rows[i].email || '').trim();
    if (email && email.indexOf('@') !== -1) {
      try {
        MailApp.sendEmail(email, subject, body);
      } catch (e) {
        // Ignore individual bounce
      }
    }
  }
}
