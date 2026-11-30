export class ApiError extends Error {
  readonly httpStatus: number | null;
  readonly code: number | null;
  readonly operation: string;

  constructor(operation: string, message: string, httpStatus: number | null, code: number | null) {
    super(message);
    this.name = 'ApiError';
    this.operation = operation;
    this.httpStatus = httpStatus;
    this.code = code;
  }
}

export function isAbortError(error: unknown) {
  return error instanceof Error && error.name === 'AbortError';
}

export function cleanBackendMessage(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const message = value.trim();
  if (!message || message.length > 2500 || /<\/?[a-z][^>]*>|&lt;\/?html/i.test(message)
    || /(?:stack trace|exception in thread|\bat\s+[\w.$]+\([^)]*:\d+\)|[\w.$]+Exception\b|org\.springframework|java\.lang\.|SQLSTATE|\bselect\b.+\bfrom\b|\binsert\s+into\b|\bdelete\s+from\b)/i.test(message)) return null;
  return message;
}

export function fallbackMessage(httpStatus: number | null, operation: string, timedOut = false, isWrite = false) {
  if (timedOut) return isWrite
    ? 'Hết thời gian chờ phản hồi từ BE. Tải lại dữ liệu để kiểm tra kết quả trước khi gửi lại; BE có thể đã xử lý thao tác.'
    : 'Hết thời gian chờ phản hồi từ BE. Kiểm tra kết nối rồi thử tải lại.';
  if (httpStatus === null) return isWrite
    ? 'Chưa kết nối hoặc xác nhận được phản hồi từ BE. Tải lại dữ liệu để kiểm tra kết quả trước khi gửi lại.'
    : 'Chưa kết nối được BE. Kiểm tra dịch vụ, URL proxy và thử tải lại.';
  if ([502, 503, 504].includes(httpStatus)) return `BE hoặc proxy đang không phản hồi (HTTP ${httpStatus}). Kiểm tra dịch vụ rồi thử lại.`;
  if (httpStatus >= 500) return `Hệ thống đang gặp lỗi (HTTP ${httpStatus}). Vui lòng thử lại.`;
  if (httpStatus === 404) return 'Không tìm thấy dữ liệu được yêu cầu. Tải lại trạng thái rồi thử lại.';
  if (httpStatus === 400) return 'Yêu cầu không hợp lệ. Kiểm tra dữ liệu và thử lại.';
  if (httpStatus === 409) return 'Dữ liệu đã thay đổi hoặc bị trùng. Tải lại trạng thái rồi kiểm tra.';
  return `${operation} (HTTP ${httpStatus}). Kiểm tra dữ liệu rồi thử lại.`;
}

export function explainApiError(error: ApiError) {
  const { code, message } = error;
  const suffix = code === null ? '' : ` (${code})`;
  switch (code) {
    case 1001: return `${message}${suffix}`;
    case 1002: return `Event DLQ thiếu dữ liệu bắt buộc hoặc có kênh không hợp lệ${suffix}. Kiểm tra hợp đồng event và payload gốc.`;
    case 2002: return `Không tìm thấy notification trong phạm vi thao tác${suffix}. Bản ghi có thể đã đổi trạng thái; tải lại chi tiết.`;
    case 2005: return `Không tìm thấy dead-letter chưa resolved với ID và queue đã gửi${suffix}. Tải lại DLQ để kiểm tra.`;
    case 2008: return `Không thể replay: kiểm tra JSON, source và eventType trong payload dead-letter${suffix}.`;
    case 2009: return `Đã tồn tại thông báo với eventId và kênh này${suffix}. Kiểm tra eventId hoặc mở bản ghi hiện có.`;
    case 2010: return `Thời điểm gửi đã ở quá khứ theo đồng hồ BE${suffix}. Chọn giờ tương lai và kiểm tra timezone.`;
    case 2012: return `Chỉ DRAFT/PENDING được lên lịch${suffix}. Trạng thái có thể đã thay đổi; tải lại chi tiết.`;
    case 4000: return `Chưa publish được event lên RabbitMQ${suffix}. Kiểm tra broker và tải lại trạng thái DLQ trước khi thử lại.`;
    case 1000: return `Hệ thống đang gặp lỗi${suffix}. Vui lòng thử lại.`;
    default: return code === null ? message : `${message}${suffix}`;
  }
}
