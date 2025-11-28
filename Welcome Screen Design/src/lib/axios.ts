import axios, {
  AxiosInstance,
  InternalAxiosRequestConfig,
  AxiosResponse,
  AxiosError,
} from "axios";
import { API_BASE_URL } from "../config/api.config";
import { getToken, clearToken } from "../utils/auth";

/**
 * Axios Instance Configuration
 * Cấu hình axios với interceptors cho request/response
 */

// Tạo axios instance
const axiosInstance: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10 seconds
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor
axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Thêm token vào headers nếu có
    const { accessToken } = getToken();
    if (accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    const fullUrl = config.baseURL
      ? `${config.baseURL}${config.url}`
      : config.url;
    console.log(`[API Request] ${config.method?.toUpperCase()} ${fullUrl}`);
    return config;
  },
  (error: AxiosError) => {
    console.error("[API Request Error]", error);
    return Promise.reject(error);
  }
);

// Response Interceptor
axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => {
    const fullUrl = response.config.baseURL
      ? `${response.config.baseURL}${response.config.url}`
      : response.config.url;
    console.log(`[API Response] ${response.status} ${fullUrl}`);
    return response;
  },
  (error: AxiosError) => {
    // Xử lý lỗi chung
    if (error.response) {
      // Server trả về lỗi
      const status = error.response.status;
      const message = (error.response.data as any)?.message || error.message;

      console.error(`[API Error] ${status}: ${message}`);

      switch (status) {
        case 401:
          // Unauthorized - clear token và có thể retry login
          console.error("Unauthorized access - clearing token");
          clearToken();
          break;
        case 403:
          // Forbidden
          console.error("Access forbidden");
          break;
        case 404:
          // Not found
          console.error("Resource not found");
          break;
        case 500:
          // Server error
          console.error("Server error");
          break;
        default:
          console.error(`API Error: ${message}`);
      }
    } else if (error.request) {
      // Request đã được gửi nhưng không nhận được response
      console.error("[API Error] No response received", error.request);
    } else {
      // Lỗi khi setup request
      console.error("[API Error] Request setup error", error.message);
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
