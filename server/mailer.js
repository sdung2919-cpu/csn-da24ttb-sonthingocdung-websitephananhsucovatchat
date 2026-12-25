const nodemailer = require('nodemailer');

let cachedTransporter = null;
let cachedCredentialsKey = '';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function getMailConfig() {
  const user = String(process.env.MAIL_USER || '').trim();
  const pass = String(process.env.MAIL_PASS || '').replace(/\s+/g, '');
  const rawAppUrl = String(process.env.APP_URL || 'http://localhost:3000').trim();
  const appUrl = rawAppUrl.replace(/\/+$/, '') || 'http://localhost:3000';
  return { user, pass, appUrl };
}

function getTransporter(user, pass) {
  const key = `${user}:${pass}`;
  if (cachedTransporter && cachedCredentialsKey === key) {
    return cachedTransporter;
  }
  cachedTransporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
  cachedCredentialsKey = key;
  return cachedTransporter;
}

function formatPriorityLabel(priority) {
  const value = String(priority || '').trim().toLowerCase();
  if (value === 'urgent' || value === 'khẩn cấp') return 'Khẩn cấp';
  if (value === 'high' || value === 'cao') return 'Cao';
  if (value === 'low' || value === 'thấp') return 'Thấp';
  return 'Bình thường';
}

function formatCreatedAt(value) {
  if (!value) return 'Chưa ghi nhận';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function buildAssignmentEmailHtml({ technician, report, appUrl }) {
  const reportCode = report.code || report.id || '';
  const taskUrl = `${appUrl}/technician/update-task.html?id=${encodeURIComponent(report.id)}`;
  const priorityText = formatPriorityLabel(report.priority);
  const isUrgent = priorityText === 'Khẩn cấp' || priorityText === 'Cao';
  const priorityBg = isUrgent ? '#FEE2E2' : '#E3F2FD';
  const priorityColor = isUrgent ? '#B91C1C' : '#0D47A1';
  const formattedDesc = escapeHtml(report.description || 'Không có mô tả bổ sung.').replace(/\r?\n/g, '<br>');

  return `
    <div style="margin:0;padding:24px;background-color:#F4F7FA;font-family:'Segoe UI',Arial,sans-serif;color:#172033;">
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:620px;margin:0 auto;background:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 4px 16px rgba(15,23,42,0.06);">
        <tr>
          <td style="background:#1E88E5;padding:22px 28px;color:#FFFFFF;">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;opacity:0.9;">CSVC - Đại học Trà Vinh</div>
            <h1 style="margin:6px 0 0;font-size:20px;font-weight:700;line-height:1.35;color:#FFFFFF;">
              Thông báo phân công xử lý sự cố #${escapeHtml(reportCode)}
            </h1>
          </td>
        </tr>
        <tr>
          <td style="padding:26px 28px;">
            <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">
              Xin chào <strong>${escapeHtml(technician.fullname || 'Kỹ thuật viên')}</strong>,
            </p>
            <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
              Ban Quản trị Cơ sở vật chất vừa phân công bạn tiếp nhận và xử lý sự cố với thông tin chi tiết như sau:
            </p>

            <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;">
              <tr>
                <td style="padding:11px 16px;width:155px;font-size:13px;font-weight:600;color:#64748B;border-bottom:1px solid #E2E8F0;">Mã sự cố</td>
                <td style="padding:11px 16px;font-size:14px;font-weight:700;color:#0D47A1;border-bottom:1px solid #E2E8F0;">#${escapeHtml(reportCode)}</td>
              </tr>
              <tr>
                <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#64748B;border-bottom:1px solid #E2E8F0;">Tiêu đề</td>
                <td style="padding:11px 16px;font-size:14px;font-weight:600;color:#0F172A;border-bottom:1px solid #E2E8F0;">${escapeHtml(report.title)}</td>
              </tr>
              <tr>
                <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#64748B;border-bottom:1px solid #E2E8F0;">Khu vực / Vị trí</td>
                <td style="padding:11px 16px;font-size:14px;color:#1E293B;border-bottom:1px solid #E2E8F0;">${escapeHtml(report.location_display || 'Chưa cập nhật')}</td>
              </tr>
              <tr>
                <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#64748B;border-bottom:1px solid #E2E8F0;">Phân loại</td>
                <td style="padding:11px 16px;font-size:14px;color:#1E293B;border-bottom:1px solid #E2E8F0;">${escapeHtml(report.category_name || 'Chưa phân loại')}</td>
              </tr>
              <tr>
                <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#64748B;border-bottom:1px solid #E2E8F0;">Mức độ ưu tiên</td>
                <td style="padding:11px 16px;border-bottom:1px solid #E2E8F0;">
                  <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:${priorityBg};color:${priorityColor};">
                    ${escapeHtml(priorityText)}
                  </span>
                </td>
              </tr>
              <tr>
                <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#64748B;border-bottom:1px solid #E2E8F0;">Thời gian phản ánh</td>
                <td style="padding:11px 16px;font-size:14px;color:#1E293B;border-bottom:1px solid #E2E8F0;">${escapeHtml(formatCreatedAt(report.created_at))}</td>
              </tr>
              <tr>
                <td style="padding:11px 16px;font-size:13px;font-weight:600;color:#64748B;vertical-align:top;">Mô tả chi tiết</td>
                <td style="padding:11px 16px;font-size:14px;line-height:1.55;color:#1E293B;">${formattedDesc}</td>
              </tr>
            </table>

            <div style="margin:24px 0 12px;text-align:center;">
              <a href="${escapeHtml(taskUrl)}" style="display:inline-block;background:#1E88E5;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 24px;border-radius:8px;">
                Mở hệ thống &amp; Cập nhật xử lý
              </a>
            </div>
            <p style="margin:12px 0 0;font-size:12px;color:#64748B;text-align:center;">
              Hoặc truy cập: <a href="${escapeHtml(appUrl)}" style="color:#1E88E5;text-decoration:underline;">${escapeHtml(appUrl)}</a>
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:14px 28px;background:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;text-align:center;">
            Email tự động từ Hệ thống Tiếp nhận &amp; Theo dõi Phản ánh CSVC - Đại học Trà Vinh.
          </td>
        </tr>
      </table>
    </div>
  `;
}

async function sendAssignmentEmail({ technician, report }) {
  try {
    const { user, pass, appUrl } = getMailConfig();
    if (!user || !pass) {
      return {
        emailSent: false,
        emailNote: 'Chưa cấu hình MAIL_USER / MAIL_PASS trong tệp .env.'
      };
    }

    const recipientEmail = String(technician && technician.email || '').trim();
    if (!isValidEmail(recipientEmail)) {
      return {
        emailSent: false,
        emailNote: 'Kỹ thuật viên chưa có địa chỉ email hợp lệ.'
      };
    }

    const reportCode = report.code || report.id || '';
    const subject = `[CSVC - TVU] Phân công xử lý sự cố #${reportCode} - ${report.title || 'Sự cố cơ sở vật chất'}`;
    const html = buildAssignmentEmailHtml({ technician, report, appUrl });
    const transporter = getTransporter(user, pass);

    await transporter.sendMail({
      from: `"CSVC - TVU" <${user}>`,
      to: recipientEmail,
      subject,
      html
    });

    return {
      emailSent: true,
      emailNote: `Đã gửi email thông báo đến ${recipientEmail}.`
    };
  } catch (error) {
    console.error('Không thể gửi email phân công kỹ thuật viên:', error);
    return {
      emailSent: false,
      emailNote: 'Không thể gửi email thông báo (lỗi kết nối SMTP).'
    };
  }
}

module.exports = {
  sendAssignmentEmail,
  buildAssignmentEmailHtml,
  isValidEmail
};
