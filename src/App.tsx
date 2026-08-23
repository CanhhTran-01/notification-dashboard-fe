import { useEffect, useState } from "react";

// interface contract với BE
interface Notification {
  id: string | number;
  eventType: string;
  payload: Record<string, any>;
  createdAt: string;
}

function App() {
  const [status, setStatus] = useState("Đang kết nối...");
  const [notification, setNotification] = useState<Notification | null>(null);

  useEffect(() => {
    const eventSource = new EventSource(
      "http://localhost:8080/api/v1/users/notifications/stream/subscribe/user-001",
      { withCredentials: true },
    );

    // Kết nối thành công
    eventSource.onopen = () => {
      setStatus("Trạng thái: Đã kết nối thành công!");
    };

    // Nhận event notification từ SSE
    eventSource.addEventListener("notification", (event) => {
      try {
        const data = event as MessageEvent;
        const parsedData: Notification = JSON.parse(data.data);

        // Ghi đè thông báo mới nhất vào state
        setNotification(parsedData);
      } catch (error) {
        console.error("Lỗi khi parse dữ liệu SSE:", error);
      }
    });

    // Lỗi kết nối
    eventSource.onerror = () => {
      setStatus("Trạng thái: Mất kết nối, đang thử kết nối lại...");
    };

    // Cleanup khi component bị unmount
    return () => {
      eventSource.close();
    };
  }, []);

  return (
    <div>
      <h2>Hệ thống nhận thông báo Real-time (SSE) - Test Mode</h2>

      <div>{status}</div>

      <h3>Thông báo nhận được:</h3>

      {/* Kiểm tra nếu có notification thì mới hiển thị, không thì báo chưa có */}
      {notification ? (
        <div
          style={{
            border: "1px dashed gray",
            padding: "10px",
            marginTop: "10px",
          }}
        >
          <div>
            <strong>ID:</strong> {notification.id}
          </div>
          <div>
            <strong>Loại sự kiện:</strong> {notification.eventType}
          </div>

          <div>
            <strong>Nội dung payload:</strong>{" "}
            <span>
              {typeof notification.payload === "object"
                ? JSON.stringify(notification.payload)
                : notification.payload}
            </span>
          </div>

          <div>
            Thời gian:{" "}
            {new Date(notification.createdAt).toLocaleString("vi-VN")}
          </div>
        </div>
      ) : (
        <div style={{ color: "gray" }}>Chưa có thông báo nào gửi tới...</div>
      )}
    </div>
  );
}

export default App;
