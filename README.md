# NotifyOps Admin Portal

Ứng dụng React quản trị Notification Service. Project này chỉ dùng API `/api/v1/admin`; widget chuông nhúng là project khác. Hợp đồng BE và ví dụ request nằm trong [`docs/`](./docs/).

## Chạy local

Yêu cầu Node.js tương thích với Vite 8. Khi cài đặt project lần đầu, sao chép [`.env.example`](./.env.example) thành [`.env`](./.env), sửa giá trị theo môi trường rồi chạy:

```bash
npm install
npm run dev
```

`DEV_PORT` là cổng Vite; cấu hình mẫu dùng cổng `5174` và Vite sẽ báo lỗi nếu cổng này đang bận. `VITE_API_BASE_URL` là URL gốc mà trình duyệt gọi; `API_PROXY_PATH` và `API_PROXY_TARGET` cấu hình proxy khi chạy dev. Với URL tương đối như trong [`.env.example`](./.env.example), FE gọi qua proxy Vite, nên REST không cần cấu hình CORS. Nếu đổi prefix API, cập nhật cả `VITE_API_BASE_URL` và `API_PROXY_PATH` cho khớp. Nếu dùng URL BE tuyệt đối trong `VITE_API_BASE_URL`, BE cần cho phép CORS từ origin của FE.

Có thể dùng `.env.local` (đã được Git bỏ qua) để ghi đè giá trị trên máy riêng. Sau khi sửa biến môi trường, khởi động lại Vite; khi triển khai bản tĩnh, build lại FE để cập nhật biến `VITE_`. Reverse proxy của môi trường triển khai cần chuyển prefix API tương ứng tới BE. Không đặt khóa bí mật vào biến `VITE_` vì giá trị được đưa vào bundle trình duyệt.

## Chức năng

- Tổng quan: thống kê theo trạng thái, kênh, source với bộ lọc nghiệp vụ; danh sách FAILED gần đây.
- Thông báo: danh sách phân trang, bộ lọc, chi tiết và audit timeline.
- Xử lý lỗi: xem FAILED, sửa toàn bộ payload rồi retry bản ghi notification.
- Dead-letter queue: lọc, xem payload gốc và replay event.
- Tạo draft: tạo cho một người nhận và một kênh, sau đó lên lịch từ màn chi tiết.

Form dùng đủ 16 `EventType` trong [hợp đồng](./docs/contract.md). EMAIL cần template active trên BE cho event đã chọn; database mới chỉ có template WELCOME và OTP. Lỗi API được chuẩn hóa và hiện qua một hệ thống toast ở góc trên bên phải; thao tác ghi hết thời gian chờ cần tải lại dữ liệu để xác nhận kết quả trước khi gửi lại.

Các trường thời gian từ BE là ISO `LocalDateTime` không có offset. Giao diện hiển thị nguyên giờ của BE; môi trường FE/BE cần thống nhất timezone. `SENT` là trạng thái xử lý, không chứng minh người nhận đã đọc; PUSH hiện được mô phỏng. `204` của retry/replay xác nhận thao tác API, không xác nhận gửi thành công.

BE demo hiện chưa có xác thực/phân quyền cho các route admin. Cần bổ sung bảo vệ trước khi triển khai ở môi trường có người dùng thực.

## Kiểm tra

```bash
npm run lint
npm run test
npm run build
```
