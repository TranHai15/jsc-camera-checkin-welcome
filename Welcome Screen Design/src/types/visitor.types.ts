/**
 * Visitor Types
 * Định nghĩa types cho Visitor
 */

export type Gender = "Nam" | "Nữ";

export interface Visitor {
  id: string;
  fullName: string;
  cccd: string;
  organization: string;
  faceImage: string;
  checkInTime: Date;
  gender?: Gender; // Giới tính: "Nam" hoặc "Nữ"
  isVip?: boolean; // Khách VIP (isShow = false)
}

