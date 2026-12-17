(() => {
  const SETTINGS_KEY = 'tvu_settings';
  const DEFAULTS = Object.freeze({
    showPendingBadge: true,
    toastNotifications: true,
    recentReportRows: 5,
    reportSortOrder: 'newest',
    allowGuestReport: true, // Mặc định giữ quyền gửi khách hiện tại.
    supportHotline: '0855 554 403',
    supportEmail: 'sdung2919@gmail.com',
    maxImages: 3,
    imageTargetKb: 200,
    supportDepartment: 'Phòng Quản trị Thiết bị'
  });

  function read() {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return { ...DEFAULTS };

    // Chỉ nhận các giá trị nằm trong danh sách cấu hình được giao diện hỗ trợ.
    const stored = JSON.parse(raw);
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
      throw new Error('Cấu hình hệ thống trong trình duyệt không hợp lệ.');
    }

    const settings = { ...DEFAULTS };
    if (typeof stored.showPendingBadge === 'boolean') settings.showPendingBadge = stored.showPendingBadge;
    if ([5, 10, 15].includes(Number(stored.recentReportRows))) settings.recentReportRows = Number(stored.recentReportRows);
    if (stored.reportSortOrder === 'newest' || stored.reportSortOrder === 'urgent') {
      settings.reportSortOrder = stored.reportSortOrder;
    }
    if (typeof stored.allowGuestReport === 'boolean') settings.allowGuestReport = stored.allowGuestReport;
    if (typeof stored.supportHotline === 'string' && stored.supportHotline.trim()) {
      settings.supportHotline = stored.supportHotline.trim();
    }
    if (typeof stored.supportEmail === 'string' && stored.supportEmail.trim()) {
      settings.supportEmail = stored.supportEmail.trim();
    }
    if ([1, 2, 3, 5].includes(Number(stored.maxImages))) settings.maxImages = Number(stored.maxImages);
    if (typeof stored.supportDepartment === 'string' && stored.supportDepartment.trim()) {
      settings.supportDepartment = stored.supportDepartment.trim();
    }
    return settings;
  }

  function applyToPage(root) {
    const settings = read();
    const hotline = settings.supportHotline;
    const email = settings.supportEmail;
    const department = settings.supportDepartment;

    root.querySelectorAll('[data-tvu-support-hotline]').forEach(element => {
      element.textContent = hotline;
      const link = element.closest('a');
      if (link) link.href = `tel:${hotline.replace(/\D/g, '')}`;
    });
    root.querySelectorAll('[data-tvu-support-email]').forEach(element => {
      element.textContent = email;
      const link = element.closest('a');
      if (link) link.href = `mailto:${email}`;
    });
    root.querySelectorAll('[data-tvu-support-department]').forEach(element => {
      element.textContent = department;
    });
    return settings;
  }

  window.TvuSettings = Object.freeze({ KEY: SETTINGS_KEY, DEFAULTS, read, applyToPage });
})();
