import type { Visitor, Gender } from "../types/visitor.types";

/**
 * Visitor Utility Functions
 * Các hàm tiện ích cho Visitor
 */

/**
 * Format tên với giới tính
 * Nam → "Ông {tên}"
 * Nữ → "Bà {tên}"
 * Không có giới tính → chỉ hiển thị tên
 */
export const formatNameWithGender = (visitor: Visitor): string => {
  if (!visitor.gender) {
    return visitor.fullName;
  }

  const title = visitor.gender === "Nam" ? "Ông" : "Bà";
  return `${title} ${visitor.fullName}`;
};

/**
 * Lấy title từ giới tính
 */
export const getGenderTitle = (gender?: Gender): string => {
  if (!gender) return "";
  return gender === "Nam" ? "Ông" : "Bà";
};

/**
 * Mask a CCCD (or any ID string/number) by keeping the first 3
 * and last 2 characters and replacing the middle with asterisks.
 * For a 12-character input this produces 3 + 7 + 2 = 12 total characters.
 *
 * Examples:
 *  - "123456789012" -> "123*******12"
 *  - 123456789012 (number) -> "123*******12"
 */
export const maskCccd = (value: string | number | undefined): string => {
  if (value === undefined || value === null) return "";
  const s = String(value);
  const len = s.length;

  if (len <= 5) return s; // nothing to mask or too short

  const first = s.slice(0, 3);
  const last = s.slice(-2);
  const middleStars = "*".repeat(Math.max(0, len - 5));

  return `${first}${middleStars}${last}`;
};
