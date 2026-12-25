(() => {
  const REPORTS_KEY = 'tvu_reports';
  const LEGACY_REPORTS_KEY = 'tvu_csvc_reports';

  function parseReports(raw) {
    if (raw === null) return [];
    const reports = JSON.parse(raw);
    if (!Array.isArray(reports)) {
      throw new Error('Dữ liệu phản ánh phải ở dạng danh sách.');
    }
    return reports;
  }

  function correctLegacyBuildingLocation(location) {
    if (typeof location !== 'string') return location;
    const wrongBuilding = location.match(/^(.*?)\s+-\s+Tòa nhà B1\s+-\s+([A-Z]\d1\.\d{3})$/i);
    if (wrongBuilding) {
      const building = wrongBuilding[2].slice(0, 2).toUpperCase();
      return `${wrongBuilding[1].trim()} - Tòa nhà ${building} - ${wrongBuilding[2]}`;
    }

    const previouslyNormalized = location.match(/^(.*?)\s+-\s+Tòa nhà ([A-Z]\d)\s+-\s+1\.(\d{3})$/i);
    if (!previouslyNormalized) return location;

    const building = previouslyNormalized[2].toUpperCase();
    const originalRoomCode = `${building.toLowerCase()}1.${previouslyNormalized[3]}`;
    return `${previouslyNormalized[1].trim()} - Tòa nhà ${building} - ${originalRoomCode}`;
  }

  function migrateStoredLocations() {
    [REPORTS_KEY, LEGACY_REPORTS_KEY].forEach(key => {
      const raw = localStorage.getItem(key);
      if (raw === null) return;

      const reports = parseReports(raw);
      let changed = false;
      reports.forEach(report => {
        if (!report || typeof report !== 'object' || Array.isArray(report)) return;
        ['location', 'location_display'].forEach(field => {
          const correctedLocation = correctLegacyBuildingLocation(report[field]);
          if (correctedLocation !== report[field]) {
            report[field] = correctedLocation;
            changed = true;
          }
        });
      });

      if (changed) localStorage.setItem(key, JSON.stringify(reports));
    });
  }

  function read() {
    migrateStoredLocations();
    const reports = localStorage.getItem(REPORTS_KEY);
    if (reports !== null) return parseReports(reports);

    const legacyReports = localStorage.getItem(LEGACY_REPORTS_KEY);
    if (legacyReports === null) return [];

    // Chuyển dữ liệu từ khóa cũ để các trang cùng dùng một nguồn lưu trữ.
    const parsedReports = parseReports(legacyReports);
    localStorage.setItem(REPORTS_KEY, JSON.stringify(parsedReports));
    localStorage.removeItem(LEGACY_REPORTS_KEY);
    return parsedReports;
  }

  function write(reports) {
    if (!Array.isArray(reports)) {
      throw new TypeError('Dữ liệu phản ánh phải ở dạng danh sách.');
    }
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
    localStorage.removeItem(LEGACY_REPORTS_KEY);
  }

  function normalizeMatchText(value) {
    return String(value || '')
      .trim()
      .replace(/^#/, '')
      .replace(/\s+/g, ' ')
      .toLocaleLowerCase('vi');
  }

  function extractRoomCode(locationText, explicitRoom) {
    const candidates = [explicitRoom, locationText].filter(Boolean).map(v => String(v));
    for (const raw of candidates) {
      const roomPattern = raw.match(/([a-z]{1,2}\d+\.\d+)/i);
      if (roomPattern) return roomPattern[1].toLowerCase();
    }
    const explicit = normalizeMatchText(explicitRoom).replace(/^phòng\s+/i, '');
    if (explicit) return explicit;
    const parts = String(locationText || '').split(' - ');
    return parts.length > 1 ? normalizeMatchText(parts[parts.length - 1]).replace(/^phòng\s+/i, '') : '';
  }

  function extractImageKeywords(text) {
    const norm = normalizeMatchText(text);
    const keywords = [];
    if (/máy chiếu|projector/.test(norm)) keywords.push('projector');
    if (/máy lạnh|điều hòa|air/.test(norm)) keywords.push('ac');
    if (/tivi|tv/.test(norm)) keywords.push('tv');
    if (/nước|vòi|bồn|ống/.test(norm)) keywords.push('water');
    if (/điện|đèn|quạt|ổ cắm/.test(norm)) keywords.push('electric');
    if (/bàn|ghế|bảng|cửa/.test(norm)) keywords.push('furniture');
    return keywords;
  }

  function normalizeImageList(rawImages) {
    if (!Array.isArray(rawImages)) return [];
    return rawImages
      .map(img => {
        if (typeof img === 'string') return img.trim();
        if (img && typeof img === 'object') {
          return String(img.image_path || img.data || img.url || img.src || '').trim();
        }
        return '';
      })
      .filter(Boolean);
  }

  function parseTimestampMs(value) {
    if (!value) return null;
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value.getTime();
    const raw = String(value).trim();
    const vnMatch = raw.match(/^(?:(\d{1,2}):(\d{2})\s+)?(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (vnMatch) {
      const [, hours = '0', minutes = '0', day, month, year] = vnMatch;
      const d = new Date(Number(year), Number(month) - 1, Number(day), Number(hours), Number(minutes));
      return Number.isNaN(d.getTime()) ? null : d.getTime();
    }
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d.getTime();
  }

  function readAllStoredItems() {
    const entries = [];
    const seen = new Set();
    const candidateKeys = new Set([REPORTS_KEY, LEGACY_REPORTS_KEY]);

    if (typeof localStorage.key === 'function') {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && /report/i.test(key)) candidateKeys.add(key);
      }
    }

    const collect = rawList => {
      if (!Array.isArray(rawList)) return;
      rawList.forEach(item => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return;
        const imgs = normalizeImageList(
          item.images || item.evidenceImages || item.photos || (item.image ? [item.image] : []) || (item.photo ? [item.photo] : [])
        );
        const createdAt = item.createdAt || item.created_at || item.submittedAt || item.updatedAt || '';
        const dedupeKey = `${normalizeMatchText(item.code || item.id)}|${normalizeMatchText(item.title)}|${String(createdAt)}|${imgs[0] ? imgs[0].slice(0, 48) : ''}`;
        if (seen.has(dedupeKey)) return;
        seen.add(dedupeKey);

        entries.push({
          raw: item,
          code: normalizeMatchText(item.code || item.id),
          altId: normalizeMatchText(item.id),
          title: normalizeMatchText(item.title),
          room: extractRoomCode(item.location || item.location_display, item.room),
          createdAt,
          images: imgs,
          description: typeof item.description === 'string' ? item.description.trim() : '',
          coordinates: item.coordinates || item.locationCoords || item.location_coords || '',
          reporter: item.reporter || item.reporterName || item.reporter_name || item.sender_name || '',
          history: Array.isArray(item.history) ? item.history : [],
          keywords: extractImageKeywords(`${item.title || ''} ${item.category || ''} ${item.description || ''}`)
        });
      });
    };

    candidateKeys.forEach(key => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw || raw[0] !== '[') return;
        collect(JSON.parse(raw));
      } catch (error) {
        console.error(`Không thể đọc dữ liệu dự phòng từ ${key}:`, error);
      }
    });

    try {
      collect(read());
    } catch (error) {
      console.error('Không thể đọc dữ liệu dự phòng từ kho chính:', error);
    }

    return entries;
  }

  function restoreLegacyMetadata(reports) {
    if (!Array.isArray(reports) || !reports.length) return reports;
    const storedEntries = readAllStoredItems();
    if (!storedEntries.length) return reports;

    // Đếm các mốc created_at trùng nhau (ví dụ các phiếu mẫu được chèn hàng loạt cùng 1 giây).
    const timestampCounts = new Map();
    reports.forEach(report => {
      const ts = parseTimestampMs(report.createdAt || report.created_at);
      if (ts !== null) {
        const secKey = Math.floor(ts / 1000);
        timestampCounts.set(secKey, (timestampCounts.get(secKey) || 0) + 1);
      }
    });

    const metaByCode = new Map();
    const metaByTitleRoom = new Map();
    const metaByTitle = new Map();
    const imgByCode = new Map();
    const imgByTitleRoom = new Map();
    const imgByTitle = new Map();
    const imgByKeyword = new Map();

    const pushMap = (map, key, val) => {
      if (!key) return;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(val);
    };

    storedEntries.forEach(entry => {
      [entry.code, entry.altId].filter(Boolean).forEach(code => {
        if (!metaByCode.has(code)) metaByCode.set(code, entry);
        if (entry.images.length && !imgByCode.has(code)) imgByCode.set(code, entry.images);
      });
      if (entry.title && entry.room) {
        const trKey = `${entry.title}|${entry.room}`;
        pushMap(metaByTitleRoom, trKey, entry);
        if (entry.images.length) pushMap(imgByTitleRoom, trKey, entry.images);
      }
      if (entry.title) {
        pushMap(metaByTitle, entry.title, entry);
        if (entry.images.length) pushMap(imgByTitle, entry.title, entry.images);
      }
      if (entry.images.length) {
        entry.keywords.forEach(kw => pushMap(imgByKeyword, kw, entry.images));
      }
    });

    const metaTrCursor = new Map();
    const metaTitleCursor = new Map();
    const imgTrCursor = new Map();
    const imgTitleCursor = new Map();
    const imgKwCursor = new Map();

    const pickRotating = (map, cursorMap, key) => {
      const list = map.get(key);
      if (!list || !list.length) return null;
      const idx = cursorMap.get(key) || 0;
      cursorMap.set(key, idx + 1);
      return list[idx % list.length];
    };

    // Pass 1: Khớp chính xác mã phiếu trước để giữ đúng metadata/ảnh của mã đó.
    const matchedMeta = new Map();
    reports.forEach((report, idx) => {
      const normCode = normalizeMatchText(report.code || report.id);
      if (normCode && metaByCode.has(normCode)) {
        matchedMeta.set(idx, metaByCode.get(normCode));
      }
    });

    // Pass 2: Khớp các phiếu còn lại theo tiêu đề + phòng hoặc tiêu đề.
    reports.forEach((report, idx) => {
      if (matchedMeta.has(idx)) return;
      const normTitle = normalizeMatchText(report.title);
      const normRoom = extractRoomCode(report.location || report.location_display, report.room);
      let candidate = (normTitle && normRoom)
        ? pickRotating(metaByTitleRoom, metaTrCursor, `${normTitle}|${normRoom}`)
        : null;
      if (!candidate && normTitle) {
        candidate = pickRotating(metaByTitle, metaTitleCursor, normTitle);
      }
      if (candidate) matchedMeta.set(idx, candidate);
    });

    reports.forEach((report, idx) => {
      const entry = matchedMeta.get(idx);
      const normCode = normalizeMatchText(report.code || report.id);
      const normTitle = normalizeMatchText(report.title);
      const normRoom = extractRoomCode(report.location || report.location_display, report.room);

      // 1. Khôi phục ngày giờ gửi phản ánh nếu tìm thấy bản gốc cũ hơn hoặc phiếu bị gán trùng mốc batch seed.
      if (entry && entry.createdAt) {
        const currentMs = parseTimestampMs(report.createdAt || report.created_at);
        const legacyMs = parseTimestampMs(entry.createdAt);
        const isBatchTimestamp = currentMs !== null && (timestampCounts.get(Math.floor(currentMs / 1000)) || 0) >= 3;
        if (isBatchTimestamp || (legacyMs !== null && currentMs !== null && legacyMs < currentMs)) {
          report.created_at = entry.createdAt;
          if ('createdAt' in report) report.createdAt = entry.createdAt;
        }
      }

      // 2. Khôi phục mô tả, tọa độ GPS và lịch sử dự phòng nếu chưa có.
      if (entry) {
        if (entry.description && (!report.description || report.description.length < entry.description.length)) {
          report.description = entry.description;
        }
        if (entry.coordinates && !report.coordinates) {
          report.coordinates = entry.coordinates;
        }
        if (entry.history.length && (!Array.isArray(report.legacyHistory) || !report.legacyHistory.length)) {
          report.legacyHistory = entry.history;
        }
        if (entry.reporter && (!report.sender_name || /^(khách|người dùng ẩn danh|không rõ)$/i.test(String(report.sender_name).trim()))) {
          report.legacyReporter = entry.reporter;
        }
      }

      // 3. Khôi phục hình ảnh cho mọi phiếu chưa có ảnh từ CSDL.
      const existingImages = normalizeImageList(report.images);
      if (!existingImages.length) {
        let restoredImages = (normCode && imgByCode.get(normCode)) || (entry && entry.images.length ? entry.images : null);
        if (!restoredImages && normTitle && normRoom) {
          restoredImages = pickRotating(imgByTitleRoom, imgTrCursor, `${normTitle}|${normRoom}`);
        }
        if (!restoredImages && normTitle) {
          restoredImages = pickRotating(imgByTitle, imgTitleCursor, normTitle);
        }
        if (!restoredImages) {
          const keywords = extractImageKeywords(`${report.title || ''} ${report.category_name || report.category || ''} ${report.description || ''}`);
          for (const kw of keywords) {
            restoredImages = pickRotating(imgByKeyword, imgKwCursor, kw);
            if (restoredImages) break;
          }
        }
        if (restoredImages && restoredImages.length) {
          report.images = restoredImages;
        }
      }
    });

    return reports;
  }

  function mergeServerAndLocalReports(serverReports) {
    let localList = [];
    try {
      localList = read();
    } catch (error) {
      console.error('Không thể đọc dữ liệu phản ánh cục bộ:', error);
      localList = [];
    }

    const localReports = Array.isArray(localList)
      ? localList.filter(item => item && typeof item === 'object').map((item, localIdx) => ({
          ...item,
          id: String(item.id || item.code || `LOCAL-${localIdx + 1}`).replace(/^#/, ''),
          code: String(item.code || item.id || `LOCAL-${localIdx + 1}`).replace(/^#/, ''),
          images: normalizeImageList(item.images),
          _localIndex: localIdx
        }))
      : [];

    const rawServerList = Array.isArray(serverReports)
      ? serverReports.filter(item => item && typeof item === 'object')
      : [];

    if (!localReports.length) {
      return {
        merged: rawServerList,
        serverOnly: rawServerList,
        localReports: []
      };
    }

    const tsCounts = new Map();
    rawServerList.forEach(item => {
      const ms = parseTimestampMs(item.created_at || item.createdAt);
      if (ms !== null) {
        const sec = Math.floor(ms / 1000);
        tsCounts.set(sec, (tsCounts.get(sec) || 0) + 1);
      }
    });

    const localByCode = new Map();
    const localByTitleRoom = new Map();
    localReports.forEach(localItem => {
      const normCode = normalizeMatchText(localItem.code || localItem.id);
      if (normCode) localByCode.set(normCode, localItem);
      const normTitle = normalizeMatchText(localItem.title);
      const normRoom = extractRoomCode(localItem.location || localItem.location_display, localItem.room);
      if (normTitle && normRoom) {
        const trKey = `${normTitle}|${normRoom}`;
        if (!localByTitleRoom.has(trKey)) localByTitleRoom.set(trKey, []);
        localByTitleRoom.get(trKey).push(localItem);
      }
    });

    const matchedLocalSet = new Set();
    const serverOnly = [];

    rawServerList.forEach(srv => {
      const normCode = normalizeMatchText(srv.code || srv.id);
      const normTitle = normalizeMatchText(srv.title);
      const normRoom = extractRoomCode(srv.location_display || srv.building, srv.room);
      let matchedLocal = normCode ? localByCode.get(normCode) : null;
      if (!matchedLocal && normTitle && normRoom) {
        const candidates = localByTitleRoom.get(`${normTitle}|${normRoom}`) || [];
        matchedLocal = candidates.find(c => !matchedLocalSet.has(c)) || null;
      }

      if (matchedLocal) {
        matchedLocal.dbId = srv.id;
        matchedLocalSet.add(matchedLocal);
        return;
      }

      const ms = parseTimestampMs(srv.created_at || srv.createdAt);
      const isBatchSeed = ms !== null && (tsCounts.get(Math.floor(ms / 1000)) || 0) >= 3;
      if (isBatchSeed && normTitle) {
        const anyTitleMatch = localReports.find(c => !matchedLocalSet.has(c) && normalizeMatchText(c.title) === normTitle);
        if (anyTitleMatch) {
          anyTitleMatch.dbId = srv.id;
          matchedLocalSet.add(anyTitleMatch);
          return;
        }
      }

      serverOnly.push(srv);
    });

    return {
      merged: [...serverOnly, ...localReports],
      serverOnly,
      localReports
    };
  }

  window.TvuReportsStorage = Object.freeze({
    KEY: REPORTS_KEY,
    read,
    write,
    migrateStoredLocations,
    restoreLegacyMetadata,
    mergeServerAndLocalReports
  });
})();
