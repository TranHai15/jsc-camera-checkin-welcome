/**
 * API Configuration
 * Cấu hình URL cho API và Socket
 */

// API Server URL
export const API_BASE_URL = "http://192.168.100.11:8989/api/v4/";

// Auth API URL
export const AUTH_API_BASE_URL = "http://192.168.100.11:8989/api/v1/";

// Socket Server URL
export const SOCKET_URL = "http://192.168.100.11:8989/eventHub";

// API Endpoints
export const API_ENDPOINTS = {
  // Visitors - Full URL vì không dùng baseURL
  VISITORS:
    "http://192.168.100.11:8989/api/v4/VaoRa/GetListPageBySearch?PageNumber=1&PageSize=10&Keyword=&Type=2",
} as const;

// Socket Events
export const SOCKET_EVENTS = {
  // SignalR event từ server
  RECEIVE_EVENT: "ReceiveEvent", // Event name từ server SignalR

  // Internal events (để xử lý trong code)
  CONNECT: "connect",
  DISCONNECT: "disconnect",
  RECONNECT: "reconnect",
} as const;
