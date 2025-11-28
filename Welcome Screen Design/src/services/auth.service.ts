import axios from "axios";
import { saveAuthData, clearToken } from "../utils/auth";

/**
 * Auth Service
 * Service để đăng nhập và quản lý authentication
 */

// API URL cho đăng nhập
const AUTH_API_URL = "http://192.168.100.11:8989/api/v1/Nguoidung/DangNhap";

// Credentials mặc định (bạn có thể thay đổi sau)
const DEFAULT_CREDENTIALS = {
  UserName: "anhvh@gosol.com.vn", // Thay đổi email của bạn
  Password: "123456", // Thay đổi password của bạn
};

// Response interface theo format thực tế
export interface LoginResponse {
  Status: number;
  User: {
    NguoiDungID: number;
    TenNguoiDung: string;
    Token: string;
    TenCanBo: string;
    CanBoID: number;
    CoQuanID: number;
    RoleID: number;
    Email: string | null;
    DienThoai: string | null;
    expires_at: string;
    [key: string]: any;
  };
  ListRole?: any[];
}

/**
 * Đăng nhập với email và password
 */
export const login = async (
  userName?: string,
  password?: string
): Promise<{ token: string; user: any }> => {
  try {
    const credentials = {
      UserName: userName || DEFAULT_CREDENTIALS.UserName,
      Password: password || DEFAULT_CREDENTIALS.Password,
    };

    console.log("[Auth] Attempting login...");

    const response = await axios.post<LoginResponse>(
      AUTH_API_URL,
      credentials,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );

    console.log("[Auth] Login response:", response.data);

    const data = response.data;

    // Kiểm tra Status
    if (data.Status !== 1) {
      throw new Error("Đăng nhập thất bại. Status không hợp lệ.");
    }

    // Lấy token và user từ User object
    if (!data.User || !data.User.Token) {
      throw new Error("Token not found in response");
    }

    const token = data.User.Token;
    const user = data.User;

    // Lưu vào localStorage
    saveAuthData(user, token);

    console.log("[Auth] Login successful, token saved");
    console.log("[Auth] User ID:", user.NguoiDungID);
    console.log("[Auth] Token:", token.substring(0, 20) + "...");

    return { token, user };
  } catch (error: any) {
    console.error("[Auth] Login error:", error);

    // Clear token nếu đăng nhập thất bại
    clearToken();

    const errorMessage =
      error.response?.data?.message || error.message || "Đăng nhập thất bại";

    throw new Error(errorMessage);
  }
};

/**
 * Đăng nhập tự động với credentials mặc định
 */
export const autoLogin = async (): Promise<boolean> => {
  try {
    await login();
    return true;
  } catch (error) {
    console.error("[Auth] Auto login failed:", error);
    return false;
  }
};
