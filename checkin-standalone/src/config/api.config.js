/**
 * API Configuration
 * Cấu hình URL cho API và Socket
 */

// API Server URL
export const API_BASE_URL = "http://192.168.100.11:8989/api/v4/";

// Auth API URL
export const AUTH_API_BASE_URL = "http://192.168.100.11:8989/api/v1/";

// Socket Server URL (SignalR)
export const SOCKET_URL = "http://192.168.100.11:8989/checkinHub";

// API Endpoints
export const API_ENDPOINTS = {
  // Checkin API
  CHECKIN: `${API_BASE_URL}VaoRa/Checkinv4`,
  GET_LIST: `${API_BASE_URL}VaoRa/GetListPageBySearch`,

  // Customer Search
  CUSTOMERS: "http://192.168.100.11:8989/api/event/DanhSachKhachMoi",
};

// Socket Events
export const SOCKET_EVENTS = {
  // SignalR event từ server
  RECEIVE_EVENT: "Data", // Event name từ server SignalR

  // Internal events (để xử lý trong code)
  CONNECT: "connect",
  DISCONNECT: "disconnect",
  RECONNECT: "reconnect",
};
