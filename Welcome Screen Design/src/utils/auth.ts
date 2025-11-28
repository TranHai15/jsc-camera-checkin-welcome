/**
 * Auth Utility Functions
 * Quản lý token và authentication
 */

export interface AuthData {
  userId: string | null;
  accessToken: string | null;
  user: any | null;
}

/**
 * Xóa tất cả token và user data
 */
export const clearToken = (): void => {
  localStorage.removeItem("user_id");
  localStorage.removeItem("access_token");
  localStorage.removeItem("user");
  localStorage.removeItem("role");
};

/**
 * Lấy token từ localStorage
 */
export const getToken = (): AuthData => {
  try {
    const userId = localStorage.getItem("user_id");
    const accessToken = localStorage.getItem("access_token");
    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;

    return { userId, accessToken, user };
  } catch (err) {
    clearToken();
    return { userId: null, accessToken: null, user: null };
  }
};

/**
 * Kiểm tra đã đăng nhập chưa
 */
export const isAuthenticated = (): boolean => {
  const { userId, accessToken } = getToken();
  return !!(userId && accessToken);
};

/**
 * Lưu auth data vào localStorage
 */
export const saveAuthData = (user: any, token: string): void => {
  localStorage.setItem("user_id", user.NguoiDungID || user.id || "");
  localStorage.setItem("access_token", token);
  localStorage.setItem("user", JSON.stringify(user));
  
  // Lưu role nếu có
  if (user.Role || user.role) {
    localStorage.setItem("role", user.Role || user.role);
  }
};

/**
 * Lấy user từ localStorage
 */
export const getUser = (): any | null => {
  try {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  } catch (e) {
    return null;
  }
};

