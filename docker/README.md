# Chạy dự án bằng Docker Desktop

Ứng dụng gồm Node.js/Express và MySQL. Docker Compose khởi tạo cơ sở dữ liệu từ
`database/csdl.sql` khi tạo volume MySQL lần đầu; dữ liệu MySQL và ảnh tải lên
được lưu trong các Docker volume riêng.

## Khởi chạy trên Windows

1. Mở PowerShell tại thư mục `docker` của dự án.
2. Tạo file cấu hình riêng:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Mở `docker/.env`, thay `MYSQL_ROOT_PASSWORD`, `DB_PASSWORD` và `JWT_SECRET`
   bằng các giá trị mạnh, riêng biệt. Có thể tạo JWT secret ngẫu nhiên bằng:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

4. Đảm bảo Docker Desktop đang chạy, sau đó chạy:

   ```powershell
   docker compose up --build -d
   ```

5. Mở [http://localhost:3000](http://localhost:3000). Nếu đổi `APP_PORT` trong
   `.env`, dùng cổng mới thay cho `3000`.

## Kiểm tra và dừng

```powershell
docker compose ps
docker compose logs -f app
docker compose logs -f db
docker compose down
```

`docker compose down` giữ nguyên dữ liệu. **Không dùng `docker compose down -v`
nếu muốn giữ cơ sở dữ liệu và ảnh tải lên**; lệnh đó xóa các volume này.

## Lưu ý

- MySQL chỉ chạy các tệp trong thư mục khởi tạo khi volume dữ liệu còn mới.
  `csdl.sql` có lệnh xóa và tạo lại các bảng, vì vậy không chạy thủ công trên
  cơ sở dữ liệu đang có dữ liệu. Để áp dụng schema lên môi trường mới, hãy sao
  lưu trước và chỉ xóa volume khi chắc chắn chấp nhận mất dữ liệu.
- Các thay đổi trong `database/csdl.sql` không tự áp dụng lên volume đã khởi tạo.
- File `docker/.env` chứa thông tin bí mật và không được đưa vào Git.
