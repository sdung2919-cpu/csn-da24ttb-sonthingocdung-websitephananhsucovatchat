// Kích hoạt worker mới ngay sau khi cài đặt.
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

// Cho phép worker hiện tại điều khiển các trang đang mở.
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

// Luôn lấy yêu cầu GET từ mạng; không lưu cache để tránh dùng dữ liệu cũ.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(fetch(event.request));
});
