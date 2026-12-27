# CSVC - TVU | Hệ thống Tiếp nhận và Theo dõi Phản ánh Sự cố Cơ sở vật chất

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-F7DF1E?style=flat&logo=javascript&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-Ready-5A0FC8?style=flat)
![Node.js](https://img.shields.io/badge/Node.js-22_Alpine-339933?style=flat&logo=nodedotjs&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0_InnoDB-4479A1?style=flat&logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Container-2496ED?style=flat&logo=docker&logoColor=white)

> **Đồ án Cơ sở ngành Công nghệ Thông tin** — Ứng dụng web lũy tiến (PWA) theo mô hình **Client – Server (Node.js + MySQL)**, phong cách **Light SaaS** đồng bộ nhận diện Cổng thông tin sinh viên Trường Đại học Trà Vinh (`ttsv.tvu.edu.vn`).

---

## 1. Thông tin đồ án

| Hạng mục | Thông tin chi tiết |
| :--- | :--- |
| **Tên đề tài** | Xây dựng Website tiếp nhận và theo dõi phản ánh sự cố cơ sở vật chất trong trường học |
| **Tên hệ thống** | **CSVC - TVU** |
| **Học phần** | Thực tập Đồ án Cơ sở ngành Công nghệ Thông tin |
| **Đơn vị áp dụng** | Đại học Trà Vinh — Trường Kỹ thuật và Công nghệ — Khoa Công nghệ Thông tin |
| **Sinh viên thực hiện** | Sơn Thị Ngọc Dung |
| **MSSV / Lớp** | `110124039` — `DA24TTB` |
| **Giảng viên hướng dẫn** | ThS. Dương Ngọc Vân Khanh |
| **Năm thực hiện** | 2026 |

---

## 2. Giới thiệu tổng quan

Tại Đại học Trà Vinh, việc báo hỏng thiết bị giảng đường (máy chiếu, điện lạnh, hệ thống điện nước, nội thất phòng học...) theo phương thức thủ công qua sổ trực, điện thoại hoặc tin nhắn rời rạc thường gặp độ trễ thông tin, thiếu hình ảnh minh chứng trực quan, thiếu tọa độ vị trí chính xác và chưa có kênh tra cứu tiến độ minh bạch.

**CSVC - TVU** được xây dựng nhằm số hóa trọn vẹn chu trình nghiệp vụ khép kín gồm **4 bước**:

1. **Gửi phản ánh:** Sinh viên/giảng viên mô tả vị trí phòng học, chọn 1 trong 7 nhóm danh mục, đính kèm tối đa 3 ảnh hiện trường (tự động nén `< 200 KB`) và ghim tọa độ GPS trên bản đồ Leaflet.
2. **Tiếp nhận & Phân loại:** Hệ thống cấp mã phiếu định danh duy nhất, gắn trạng thái `Tiếp nhận` và lưu tập trung trên cơ sở dữ liệu MySQL.
3. **Điều phối & Khắc phục:** Ban Quản trị CSVC sử dụng Live Search, lọc đa điều kiện, phân công kỹ thuật viên theo tổ chuyên môn và tự động gửi email thông báo qua SMTP (`Nodemailer`).
4. **Hoàn thành & Nghiệm thu:** Cập nhật kết quả xử lý, lưu vết lịch sử trạng thái theo mốc thời gian và đồng bộ tức thời biểu đồ thống kê cùng trang lịch sử cá nhân.

---

## 3. Tính năng chính

### Phân hệ Chung & Xác thực
* **Trang chủ tổng quan (`index.html`):** Hiển thị 4 thẻ chỉ số toàn trường tổng hợp trực tiếp từ MySQL, 4 lối tắt truy cập nhanh, sơ đồ quy trình 4 bước và thông tin hỗ trợ kỹ thuật.
* **Đăng nhập & Đăng ký (`login.html`, `register.html`):** Bố cục chia đôi màn hình, hỗ trợ phân luồng vai trò (`Sinh viên`, `Giảng viên - Cán bộ`, `Quản trị viên`), lưu phiên đăng nhập và chặn truy cập trái quyền.
* **Ứng dụng Web lũy tiến (PWA):** Cấu hình `manifest.json` và `service-worker.js` cho phép cài đặt trực tiếp lên màn hình chính Android/iOS ở chế độ toàn màn hình độc lập.

### Phân hệ Người phản ánh (Sinh viên / Giảng viên – Cán bộ)
* **Gửi phản ánh sự cố (`student/create-report.html`):**
  * Tự động điền họ tên và vai trò từ phiên đăng nhập; hỗ trợ thêm chế độ **gửi phản ánh nhanh không cần đăng nhập**.
  * Phân loại theo **7 nhóm danh mục chi tiết** (*Thiết bị CNTT & Giảng dạy, Hệ thống Điện & Điện lạnh, Hệ thống Nước & Vệ sinh, Nội thất phòng học, Hạ tầng & Kiến trúc, An toàn & Ngoại cảnh, Sự cố khác*) và 2 mức ưu tiên (*Bình thường / Khẩn cấp*).
  * Định vị tọa độ tự động bằng **Geolocation API** kết hợp chọn/kéo ghim trực tiếp trên bản đồ **Leaflet (OpenStreetMap)**.
  * Mở trực tiếp camera sau (`capture="environment"`) hoặc tải tối đa 3 ảnh JPG/PNG, tự động thu nhỏ và nén qua **HTML5 Canvas** xuống dưới `200 KB` trước khi lưu vào máy chủ.
* **Lịch sử phản ánh của tôi (`student/history.html`):** 4 thẻ thống kê đồng bộ 1–1 với 4 bộ lọc trạng thái (*Tất cả, Tiếp nhận, Đang xử lý, Hoàn thành*), tìm kiếm theo mã phiếu/số phòng và xem chi tiết ảnh, GPS, kỹ thuật viên phụ trách.

### Phân hệ Quản trị (Ban Quản trị CSVC)
* **Tổng quan & Thống kê (`admin/dashboard.html`):**
  * 4 thẻ chỉ số tổng hợp từ MySQL, **biểu đồ cột** biến động 6 tháng gần nhất, **biểu đồ tròn Donut** tự động quy đổi 7 nhóm danh mục về 5 nhóm tổng hợp (*Điện, Nước, CNTT, Bàn ghế, Khác*) và bảng phản ánh mới nhất.
  * **Cài đặt hệ thống (4 thẻ):** *Hiển thị & Tiếp nhận* (bật/tắt gửi nhanh, huy hiệu chờ, số dòng), *Thông tin hỗ trợ* (hotline, email, đơn vị phụ trách, giới hạn ảnh), *Báo cáo & Dữ liệu* (**xuất CSV chuẩn UTF-8 BOM** không lỗi tiếng Việt, đặt lại dữ liệu mẫu) và *Tài khoản quản trị* (đổi mật khẩu lưu trong MySQL).
* **Quản lý & Điều phối phản ánh (`admin/reports.html`):**
  * **Live Search** theo từ khóa kết hợp **3 bộ lọc đa điều kiện** (*Khu/Tòa nhà, Danh mục, Mức độ ưu tiên*) không tải lại trang.
  * Sửa phân loại/ưu tiên, gán kỹ thuật viên theo tổ chuyên môn, tự động gửi **email phân công qua Nodemailer (SMTP)**, cập nhật tiến độ tức thời kèm Toast Notification, duyệt/xóa hàng loạt.
  * Cửa sổ xem chi tiết (Modal 2 cột) hiển thị đầy đủ hồ sơ, bản đồ Leaflet kèm nút **Mở trên Google Maps**, lịch sử chuyển trạng thái đến từng giây và ảnh hiện trường.

---

## 4. Công nghệ sử dụng

| Tầng hệ thống | Công nghệ & Thư viện thực tế |
| :--- | :--- |
| **Giao diện (Frontend)** | HTML5, CSS3, Tailwind CSS (Mobile-First, Light SaaS `#1E88E5` / `#0D47A1`), Vanilla JavaScript |
| **PWA & HTML5 Web APIs** | Web App Manifest (`manifest.json`), Service Worker (`service-worker.js`), Geolocation API, Leaflet (OpenStreetMap), MediaDevices API, HTML5 Canvas |
| **Máy chủ (Backend)** | Node.js (cổng `3000`, `server/server.js`), Nodemailer (gửi email thông báo tự động qua SMTP) |
| **Cơ sở dữ liệu & Lưu trữ** | MySQL 8.0 (`school_incident_db`, InnoDB, `utf8mb4_unicode_ci`, 7 bảng), thư mục `uploads/` lưu ảnh hiện trường; `LocalStorage` lưu tạm phiên (`tvu_current_user`) và tùy chọn hiển thị (`tvu_settings`) |
| **Đóng gói & Kiểm thử** | Visual Studio Code, Docker (`node:22-alpine`), Docker Compose, VS Code Port Forwarding (HTTPS) |

---

## 5. Cấu trúc thư mục dự án

```text
.
├── client/                     # Giao diện người dùng (Frontend & PWA)
│   ├── index.html              # Trang chủ tổng quan
│   ├── login.html              # Trang đăng nhập phân quyền
│   ├── register.html           # Trang đăng ký tài khoản
│   ├── manifest.json           # Cấu hình Web App Manifest (PWA)
│   ├── service-worker.js       # Service Worker quản lý vòng đời PWA
│   ├── student/
│   │   ├── create-report.html  # Biểu mẫu gửi phản ánh (GPS Leaflet + Nén ảnh)
│   │   └── history.html        # Tra cứu lịch sử & tiến độ phản ánh cá nhân
│   ├── admin/
│   │   ├── dashboard.html      # Dashboard thống kê biểu đồ & Cài đặt hệ thống
│   │   └── reports.html        # Quản lý, lọc đa điều kiện & phân công KTV
│   └── ...                     # style.css, api.js, main.js, tvu-settings.js
├── server/
│   └── server.js               # Máy chủ Backend Node.js (REST API, upload ảnh, SMTP)
├── database/
│   └── csdl.sql                # Kịch bản khởi tạo CSDL MySQL (7 bảng + dữ liệu mẫu)
├── docker/
│   ├── Dockerfile              # Đóng gói ứng dụng Node.js (node:22-alpine)
│   ├── compose.yaml            # Cấu hình chạy đa dịch vụ Docker
│   ├── .env.example            # Tệp biến môi trường mẫu (MySQL, SMTP...)
│   └── README.md               # Hướng dẫn triển khai Docker
├── uploads/                    # Lưu trữ tệp ảnh minh chứng hiện trường
├── tests/                      # Kịch bản kiểm thử hệ thống
├── package.json                # Khai báo thư viện và lệnh khởi chạy Node.js
└── .dockerignore
```

---

## 6. Cơ sở dữ liệu MySQL (`school_incident_db`)

Hệ thống sử dụng **7 bảng chuẩn hóa** (InnoDB, bảng mã `utf8mb4_unicode_ci`) liên kết chặt chẽ qua khóa ngoại:

| Tên bảng | Vai trò lưu trữ chính |
| :--- | :--- |
| `users` | Tài khoản, mật khẩu băm, vai trò (`student`, `lecturer`, `admin`, `technician`) |
| `categories` | Danh mục 7 nhóm sự cố cơ sở vật chất |
| `locations` | Khu vực (`campus`), tòa nhà (`building`) và phòng học (`room`) |
| `reports` | Bảng trung tâm lưu phiếu phản ánh, mã tra cứu, mức ưu tiên và trạng thái tiến độ |
| `report_images` | Đường dẫn tệp ảnh hiện trường (`evidence`) và ảnh kết quả (`result`) tại `/uploads/` |
| `assignments` | Lưu vết phân công giữa phiếu, kỹ thuật viên phụ trách và quản trị viên điều phối |
| `report_history` | Nhật ký toàn bộ các mốc chuyển đổi trạng thái theo thời gian và người thực hiện |

---

## 7. Hướng dẫn cài đặt và khởi chạy

### Yêu cầu môi trường
* **Node.js** (v18+ hoặc v22), **MySQL Server 8.0** (hoặc **Docker Desktop**).
* **Visual Studio Code** (dùng Port Forwarding khi cần kiểm thử HTTPS trên điện thoại).
* Trình duyệt hỗ trợ HTML5/PWA (Chrome, Edge, Safari, Cốc Cốc).

### Bước 1: Khởi tạo cơ sở dữ liệu MySQL & Biến môi trường
1. Tạo cơ sở dữ liệu và nạp cấu trúc bảng từ tệp `database/csdl.sql` (qua MySQL Workbench hoặc CLI):
   ```bash
   mysql -u root -p < database/csdl.sql
   ```
2. Sao chép tệp cấu hình mẫu `docker/.env.example` thành `.env` và điền thông số kết nối MySQL (cùng tài khoản SMTP nếu bật tính năng gửi email phân công KTV).

### Bước 2: Khởi chạy hệ thống

**Cách 1 — Chạy trực tiếp bằng Node.js:**
```bash
npm install
npm start
```
Truy cập ứng dụng tại: `http://localhost:3000`

**Cách 2 — Chạy bằng Docker:**
```bash
docker compose -f docker/compose.yaml up --build -d
```

### Bước 3: Kích hoạt HTTPS để kiểm thử Camera, GPS & PWA trên điện thoại
1. Mở thẻ **Ports** trong Visual Studio Code.
2. Chuyển tiếp (Forward) cổng `3000` và đặt quyền truy cập (Port Visibility) sang **Public**.
3. Truy cập địa chỉ tên miền bảo mật `https://<ten-mien>.devtunnels.ms` trên điện thoại để kiểm thử trực tiếp chụp ảnh camera sau, lấy tọa độ GPS và chọn **Thêm vào màn hình chính** để cài đặt ứng dụng PWA.

---

## 8. Tài khoản mẫu phục vụ kiểm thử (Demo)

| Vai trò | Tên đăng nhập (MSSV / Mã CB) | Mật khẩu | Quyền hạn chính |
| :--- | :---: | :---: | :--- |
| **Sinh viên** | `110124039` | `123456` | Xem trang chủ, gửi phản ánh kèm ảnh & GPS, tra cứu lịch sử cá nhân |
| **Giảng viên – Cán bộ** | `GV001` | `123456` | Xem trang chủ, gửi phản ánh sự cố giảng đường, theo dõi tiến độ |
| **Quản trị viên** | `ADMIN01` | `123456` | Toàn quyền xem Dashboard thống kê, lọc/tìm kiếm, phân công KTV, duyệt/xóa phiếu, cài đặt hệ thống, xuất CSV và đổi mật khẩu |

---

## 9. Kết quả kiểm thử & Hiệu năng

* **Kiểm thử chức năng cốt lõi:** Đạt **9/9** kịch bản (xác thực phân quyền, định vị GPS Leaflet, chụp & nén ảnh, lưu MySQL cập nhật thống kê, tra cứu lịch sử, Live Search đa điều kiện, phân công KTV gửi email SMTP, cài đặt PWA Android/iOS, cài đặt hệ thống & xuất CSV UTF-8).
* **Kiểm thử biên & ngoại lệ:** Đạt **6/6** kịch bản (`TC-01` đến `TC-06`: sai mật khẩu, thiếu trường bắt buộc, sai định dạng/quá 3 ảnh, chặn truy cập trái quyền `/admin/reports.html`, tìm từ khóa không tồn tại, duyệt nhanh hàng loạt).
* **Hiệu năng vận hành thực tế:**
  * Thuật toán nén ảnh HTML5 Canvas giảm dung lượng từ `3–5 MB` xuống còn **`85–160 KB`** (giảm ~96%).
  * Thời gian tải trang lần đầu **`< 1 giây`**, thao tác tìm kiếm/lọc DOM gần như không độ trễ.
  * Thời gian lập hoàn chỉnh một phiếu phản ánh trên di động **`< 45 giây`**.

---

## 10. Hướng phát triển

* **Mở rộng thông báo đa kênh:** Bổ sung Web Push Notification, Zalo OA hoặc Telegram Bot cảnh báo tức thời các sự cố khẩn cấp và tiến độ khắc phục.
* **Xác thực tập trung (SSO TVU) & Phân hệ Kỹ thuật viên:** Kết nối đăng nhập một lần với Cổng thông tin sinh viên/cán bộ Đại học Trà Vinh và tách giao diện riêng cho kỹ thuật viên tự cập nhật ảnh nghiệm thu (`result`).
* **Ứng dụng Trí tuệ nhân tạo (AI):** Nhận diện hình ảnh hiện trường để tự động gợi ý nhóm danh mục sự cố và phân tích lịch sử hư hỏng nhằm dự báo kế hoạch bảo trì định kỳ.

---

## 11. Thông tin liên hệ

* **Sinh viên thực hiện:** Sơn Thị Ngọc Dung (`DA24TTB` — MSSV: `110124039`)
* **Email sinh viên:** `dungda24ttb@st.tvu.edu.vn`
* **Email liên hệ:** `sdung2919@gmail.com`
* **Số điện thoại:** `0855 554 403`
* **Khoa Công nghệ Thông tin — Trường Kỹ thuật và Công nghệ — Đại học Trà Vinh**
