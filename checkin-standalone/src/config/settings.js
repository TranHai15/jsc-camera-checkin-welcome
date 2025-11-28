// ============================================
// FILE CẤU HÌNH TẬP TRUNG - CHECKIN STANDALONE
// ============================================
// Tất cả các hằng số được khai báo ở đây để dễ quản lý và build

const date = new Date();
const currentYear = date.getFullYear();

export default {
  // ============================================
  // 1. API ENDPOINTS
  // ============================================
  // apiInOut: "http://113.190.240.90:8989/api/v1/",
  // apiInOutv2: "http://113.190.240.90:8989/api/v2/",
  // apiInOutv4: "http://113.190.240.90:8989/api/v4/",
  // apiImage: "https://ocrcorev1.gosol.com.vn/ekyc/",
  apiInOut: "http://192.168.100.11:8989/api/v1/",
  apiInOutv2: "http://192.168.100.11:8989/api/v2/",
  apiInOutv4: "http://192.168.100.11:8989/api/v4/",
  apiImage: "https://ocrcorev1.gosol.com.vn/ekyc/",

  // ============================================tê
  // 2. SOCKET CONFIGURATION
  // ============================================
  socketPort: "8000", // Port WebSocket quét thẻ CCCD
  socketAPIPort: "8010", // Port API so sánh khuôn mặt

  // ============================================
  // 3. FACE-SERVER CONFIGURATION
  // ============================================
  // faceServerUrl: "http://192.168.100.11:5000",
  // faceServerUrl: "http://localhost:5000",

  faceServerUrl: "http://192.168.100.52:5000",
  // faceServerUrl: "http://113.190.240.90:5000",
  faceServerPort: 5000,

  // ============================================
  // 4. FACE COMPARISON THRESHOLD
  // ============================================
  scoreCompare: 50, // Ngưỡng điểm khớp khuôn mặt (0-100)

  // ============================================
  // 5. UI CONFIGURATION
  // ============================================
  avatarSize: 340, // Kích thước avatar (px)
  cameraWidth: 340, // Chiều rộng camera preview (px)
  cameraHeight: 340, // Chiều cao camera preview (px)

  // ============================================
  // 6. TIMEOUT & DELAY CONFIGURATION
  // ============================================
  successMessageDelay: 4000, // Thời gian hiển thị thông báo thành công (ms) - Tăng từ 3000ms
  errorMessageDelay: 5000, // Thời gian hiển thị thông báo lỗi (ms)
  retryCaptureDelay: 3000, // Thời gian chờ trước khi chụp lại (ms)
  compareFaceDelay: 2000, // Thời gian delay sau khi so sánh thất bại (ms)
  socketReconnectDelay: 1000, // Thời gian delay reconnect socket (ms)
  socketReconnectAttempts: 10, // Số lần thử reconnect - Tăng từ 5
  apiTimeout: 30000, // Timeout cho API calls (ms)
  maxFaceRetryCount: 3, // Số lần retry tối đa khi so sánh face thất bại

  // ============================================
  // 7. PAGINATION CONFIGURATION
  // ============================================
  defaultPageSize: 10, // Số item mặc định mỗi trang
  defaultPageNumber: 1, // Trang mặc định

  // ============================================
  // 8. API TYPE CONFIGURATION
  // ============================================
  checkinListType: 2, // Type cho API GetList (Type=2)

  // ============================================
  // 9. MESSAGE CONFIGURATION
  // ============================================
  defaultMessages: {
    waitingCard: "Vui lòng quét thẻ căn cước để đăng ký",
    waitingFace: "",
    cardError: "Vui lòng thử lại!",
    checkinSuccess: "Đăng ký thành công!",
    faceNotMatch: "Vui lòng thử lại.",
    waitingFaceServer: "Vui lòng quét thẻ căn cước để đăng ký",
  },
};
