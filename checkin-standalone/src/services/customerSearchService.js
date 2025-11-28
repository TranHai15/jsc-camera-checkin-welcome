/**
 * Customer Search Service
 * Xử lý việc tìm kiếm khách hàng từ API DanhSachKhachMoi
 */

import axios from "axios";

const CUSTOMER_API = "http://192.168.100.11:8989/api/event/DanhSachKhachMoi";

class CustomerSearchService {
  constructor() {
    this.allCustomers = [];
    this.lastFetchTime = null;
    this.cacheTimeout = 5 * 60 * 1000; // Cache 5 phút
  }

  /**
   * Fetch danh sách khách hàng từ API
   * @returns {Promise<Array>} Danh sách khách hàng
   */
  async fetchCustomers() {
    try {
      // Check cache
      if (
        this.allCustomers.length > 0 &&
        this.lastFetchTime &&
        Date.now() - this.lastFetchTime < this.cacheTimeout
      ) {
        console.log("✅ [CUSTOMER_SEARCH] Using cached customer list");
        return this.allCustomers;
      }

      console.log("📥 [CUSTOMER_SEARCH] Fetching customer list from API...");
      const response = await axios.get(CUSTOMER_API, {
        timeout: 10000, // 10 seconds timeout
      });

      if (
        response.data &&
        response.data.Data &&
        Array.isArray(response.data.Data)
      ) {
        this.allCustomers = response.data.Data;
        this.lastFetchTime = Date.now();
        console.log(
          `✅ [CUSTOMER_SEARCH] Loaded ${this.allCustomers.length} customers`
        );
        return this.allCustomers;
      } else {
        console.warn("⚠️ [CUSTOMER_SEARCH] Invalid API response format");
        return [];
      }
    } catch (error) {
      console.error("❌ [CUSTOMER_SEARCH] Failed to fetch customers:", error);
      return [];
    }
  }

  /**
   * Tìm kiếm khách hàng theo từ khóa
   * Tìm trong 4 trường: HoVaTen, DienThoai, TenCoQuan, SoCMND
   * @param {Array} customers - Danh sách khách hàng
   * @param {string} query - Từ khóa tìm kiếm
   * @returns {Array} Danh sách khách hàng khớp
   */
  searchCustomers(customers, query) {
    if (!query || !query.trim()) {
      return [];
    }

    const lowerQuery = query.toLowerCase().trim();
    const filtered = customers.filter((customer) => {
      const hoVaTen = (customer.HoVaTen || "").toLowerCase();
      const dienThoai = (customer.DienThoai || "").toLowerCase();
      const tenCoQuan = (customer.TenCoQuan || "").toLowerCase();
      const soCMND = (customer.SoCMND || "").toLowerCase();

      return (
        hoVaTen.includes(lowerQuery) ||
        dienThoai.includes(lowerQuery) ||
        tenCoQuan.includes(lowerQuery) ||
        soCMND.includes(lowerQuery)
      );
    });

    console.log(
      `🔍 [CUSTOMER_SEARCH] Found ${filtered.length} matching customers for: "${query}"`
    );
    return filtered;
  }

  /**
   * Format customer object để sử dụng trong form
   * @param {Object} customer - Customer object từ API
   * @returns {Object} Formatted customer data
   */
  formatCustomerForForm(customer) {
    return {
      hoTen: customer.HoVaTen || "",
      soGiayTo: customer.SoCMND || "",
      diaChi: customer.HoKhau || "",
      ngaySinh: customer.NgaySinh || null,
      soDienThoai: customer.DienThoai || "",
      gioiTinh: customer.GioiTinh || "Nam",
      loaiGiayTo: customer.LoaiGiayTo || "CCCD",
      ngayCapCMND: customer.NgayCapCMND || null,
      noiCongTac: customer.TenCoQuan || "",
      tenBoPhanGap: customer.TenBoPhanGap || "",
      tenCanBoGap: customer.TenCanBoGap || "",
    };
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.allCustomers = [];
    this.lastFetchTime = null;
    console.log("✅ [CUSTOMER_SEARCH] Cache cleared");
  }
}

// Singleton instance
const customerSearchService = new CustomerSearchService();

export default customerSearchService;
