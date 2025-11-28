import axiosInstance from "../lib/axios";
import { API_ENDPOINTS } from "../config/api.config";
import type { Visitor } from "../types/visitor.types";

/**
 * Visitor Service
 * Service để gọi API lấy danh sách visitors
 */

// Response type từ API /api/event/Customers
export interface EventCustomerItem {
  ThongTinVaoRaID: number;
  GioVao: string; // DateTime: "2025-11-25T09:06:41.4256355"
  GioRa: string | null; // Thời gian ra
  HoVaTen: string; // Họ và tên
  SoCMND: string; // Số CMND/CCCD
  GioiTinh: string; // Giới tính: "Nam" hoặc "Nữ"
  LoaiGiayTo: string; // Loại giấy tờ: "CCCD"
  TenCanBoGap: string; // Tên cán bộ gặp / Tên công ty
  AnhChanDungBase64: string; // URL hoặc base64 ảnh chân dung
  IsShow: boolean; // true = hiển thị, false = VIP (ẩn)
  LyDoGap: number; // Lý do gặp
  LyDoKhac: string; // Lý do khác
}

export interface CustomersApiResponse {
  Status: number;
  Message: string;
  Data: {
    ListEvent: EventCustomerItem[];
    TotalRows: number;
  };
  TotalRow: number;
}

// Convert API response sang Visitor type
const mapApiResponseToVisitor = (
  data: EventCustomerItem,
  index: number
): Visitor => {
  // Parse thời gian vào từ GioVao
  const checkInTime = new Date(data.GioVao);

  // Map gender
  const normalizedGender =
    data.GioiTinh === "Nam" || data.GioiTinh === "Nữ"
      ? (data.GioiTinh as "Nam" | "Nữ")
      : undefined;

  // isShow = false → Khách VIP
  const isVip = data.IsShow === false;

  return {
    id: data.SoCMND || `visitor-${index}`, // Dùng CCCD làm ID
    fullName: data.HoVaTen || "",
    cccd: data.SoCMND || "",
    organization: data.TenCanBoGap || "",
    faceImage: data.AnhChanDungBase64 || "",
    checkInTime: checkInTime,
    gender: normalizedGender,
    isVip: isVip,
  };
};

/**
 * Lấy danh sách visitors từ API
 */
export const getVisitors = async (): Promise<Visitor[]> => {
  try {
    const response = await axiosInstance.get<CustomersApiResponse>(
      API_ENDPOINTS.VISITORS
    );

    const data = response.data;
    console.log("🚀 ~ getVisitors ~ data:", data);

    // Kiểm tra Status
    if (data.Status !== 1) {
      console.warn("[Visitors] API returned non-success status:", data.Status);
      return [];
    }

    // Lấy danh sách từ Data.ListEvent
    let visitorsData: EventCustomerItem[] = [];

    if (data.Data && Array.isArray(data.Data)) {
      visitorsData = data.Data;
    } else {
      console.warn("Unexpected response format:", data);
      return [];
    }

    // Hiển thị tất cả visitors (cả VIP và không VIP)
    // VIP sẽ được làm mờ trong UI, không lọc bỏ
    // Map sang Visitor type
    return visitorsData.map((item, index) =>
      mapApiResponseToVisitor(item, index)
    );
  } catch (error) {
    console.error("Error fetching visitors:", error);
    throw error;
  }
};
