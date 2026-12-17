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

  window.TvuReportsStorage = Object.freeze({ KEY: REPORTS_KEY, read, write, migrateStoredLocations });
})();
