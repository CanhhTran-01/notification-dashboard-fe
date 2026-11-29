# NotifyOps Admin Portal

Ứng dụng React quản trị Notification Service. Project này chỉ dùng API `/api/v1/admin`; widget chuông nhúng là project khác. Hợp đồng BE và ví dụ request nằm trong [`docs/`](./docs/).

## Chạy local

Yêu cầu Node.js tương thích với Vite 8, sau đó:

```bash
npm install
npm run dev
```

Vite chạy tại `http://localhost:5174` và proxy `/api` sang `http://localhost:8080` theo mặc định. Nếu BE ở địa chỉ khác, tạo `.env.local` tại gốc project:

```dotenv
API_PROXY_TARGET=http://localhost:8080
```

Thay giá trị bằng URL BE thực tế rồi khởi động lại Vite. FE luôn gọi URL tương đối `/api/v1/admin/...`, không cần cấu hình CORS cho REST khi dùng proxy này. Khi triển khai, reverse proxy của môi trường cần chuyển `/api` tới BE.

## Chức năng

- Tổng quan: thống kê theo trạng thái, kênh, source với bộ lọc nghiệp vụ; danh sách FAILED gần đây.
- Thông báo: danh sách phân trang, bộ lọc, chi tiết và audit timeline.
- Xử lý lỗi: xem FAILED, sửa toàn bộ payload rồi retry bản ghi notification.
- Dead-letter queue: lọc, xem payload gốc và replay event.
- Tạo draft: tạo cho một người nhận và một kênh, sau đó lên lịch từ màn chi tiết.

Các trường thời gian từ BE là ISO `LocalDateTime` không có offset. Giao diện hiển thị nguyên giờ của BE; môi trường FE/BE cần thống nhất timezone. `SENT` là trạng thái xử lý, không chứng minh người nhận đã đọc; PUSH hiện được mô phỏng. `204` của retry/replay xác nhận thao tác API, không xác nhận gửi thành công.

BE demo hiện chưa có xác thực/phân quyền cho các route admin. Cần bổ sung bảo vệ trước khi triển khai ở môi trường có người dùng thực.

## Kiểm tra

```bash
npm run lint
npm run build
```
