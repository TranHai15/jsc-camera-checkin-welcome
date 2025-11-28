import React, { createContext, useContext, useState, useCallback } from "react";
import checkinApi from "../services/checkinApi";

/**
 * Context quản lý danh sách khách hàng checkin
 * Dùng chung giữa DiemDanh (FE2) và CheckinOut (FE1)
 */
const CheckinContext = createContext();

export const CheckinProvider = ({ children }) => {
  const [checkinList, setCheckinList] = useState([]);
  const [checkInCount, setCheckInCount] = useState(0);
  const [welocme, setWelocme] = useState(false);

  // ⭐ Server visitor - Dữ liệu gốc từ socket/server (xóa sau 8s)
  const [serverVisitor, setServerVisitor] = useState(null);

  // ⭐ Display visitor - Dữ liệu để hiển thị Welcome Screen (xóa sau 3s)
  const [displayVisitor, setDisplayVisitor] = useState(null);

  // Add new customer to list (optimistic update)
  const addNewCheckin = useCallback((checkinData) => {
    console.log("[CHECKIN_CONTEXT] addNewCheckin called with:", checkinData);

    // Add to beginning of list
    setCheckinList((prev) => {
      const updated = [checkinData, ...prev];
      console.log(
        "[CHECKIN_CONTEXT] List updated, new length:",
        updated.length
      );
      return updated;
    });
    setCheckInCount((prev) => {
      const newCount = prev + 1;
      console.log("[CHECKIN_CONTEXT] Count updated to:", newCount);
      return newCount;
    });
  }, []);

  // ⭐ Cập nhật danh sách từ API
  const updateCheckinList = useCallback((newList) => {
    console.log(
      "🔄 [CHECKIN_CONTEXT] Updating checkin list:",
      newList.length,
      "items"
    );
    setCheckinList(newList);
    setCheckInCount(newList.length);
  }, []);

  // ⭐ Xóa khách khỏi danh sách
  const removeCheckin = useCallback((id) => {
    setCheckinList((prev) => prev.filter((item) => item.id !== id));
    setCheckInCount((prev) => Math.max(0, prev - 1));
  }, []);

  // ⭐ Clear danh sách
  const clearCheckinList = useCallback(() => {
    console.log("🗑️ [CHECKIN_CONTEXT] Clearing checkin list");
    setCheckinList([]);
    setCheckInCount(0);
  }, []);

  // ⭐ Set server visitor để quản lý dữ liệu gốc từ socket/server
  const setServerVisitorData = useCallback((visitor) => {
    console.log("[CHECKIN_CONTEXT] setServerVisitor:", visitor);
    setServerVisitor(visitor);
  }, []);

  // ⭐ Set display visitor để hiển thị Welcome Screen (độc lập)
  const setDisplayVisitorData = useCallback((visitor) => {
    console.log("[CHECKIN_CONTEXT] setDisplayVisitor:", visitor);
    setDisplayVisitor(visitor);
  }, []);

  // ⭐ Clear server visitor (xóa dữ liệu gốc sau 8s)
  const clearServerVisitor = useCallback(() => {
    console.log("[CHECKIN_CONTEXT] clearServerVisitor");
    setServerVisitor(null);
  }, []);

  // ⭐ Clear display visitor (xóa hiển thị sau 3s)
  const clearDisplayVisitor = useCallback(() => {
    console.log("[CHECKIN_CONTEXT] clearDisplayVisitor");
    setDisplayVisitor(null);
  }, []);

  // ⭐ Add visitor từ socket
  const addVisitor = useCallback((visitor) => {
    console.log("[CHECKIN_CONTEXT] addVisitor:", visitor);
    setCheckinList((prev) => [visitor, ...prev]);
    setCheckInCount((prev) => prev + 1);
  }, []);

  // ⭐ FIX API lấy danh sách check-in từ server
  // Được gọi từ CheckinOut (FE1) khi cần load/pagination
  const fetchCheckinList = useCallback(
    async (filterData, isFirstPage = true) => {
      console.log("📋 [CHECKIN_CONTEXT] Fetching checkin list...");
      console.log("🔍 [CHECKIN_CONTEXT] Filter:", {
        pageSize: filterData.PageSize,
        pageNumber: filterData.PageNumber,
        type: filterData.Type || "unknown",
      });

      try {
        const response = await checkinApi.GetList({
          PageSize: filterData.PageSize,
          PageNumber: filterData.PageNumber,
        });

        console.log("📥 [CHECKIN_CONTEXT] API Response:", response);

        if (response && response.data && response.data.Status > 0) {
          const newItems = response.data.Data || [];
          const totalRow = response.data.TotalRow;

          console.log("✅ [CHECKIN_CONTEXT] Response Status OK");
          console.log("📊 [CHECKIN_CONTEXT] Received items:", {
            count: newItems.length,
            totalRow: totalRow,
          });

          // Cập nhật danh sách
          setCheckinList((prev) => {
            let updated;
            if (isFirstPage) {
              // Trang đầu: thay thế danh sách
              updated = newItems;
              console.log("📄 [CHECKIN_CONTEXT] First page: replacing list");
            } else {
              // Trang tiếp theo: thêm vào danh sách hiện tại
              updated = [...prev, ...newItems];
              console.log(
                `📄 [CHECKIN_CONTEXT] Page ${filterData.PageNumber}: appending items`
              );
            }

            console.log(
              "📊 [CHECKIN_CONTEXT] Updated list size:",
              updated.length
            );
            return updated;
          });

          // Cập nhật count
          setCheckInCount(totalRow);

          console.log("✅ [CHECKIN_CONTEXT] List updated successfully");
          return {
            success: true,
            items: newItems,
            totalRow: totalRow,
            message: response.data.Message || "Lấy danh sách thành công",
          };
        } else {
          console.error(
            "❌ [CHECKIN_CONTEXT] API returned Status <= 0:",
            response?.data?.Status
          );
          throw new Error(
            response?.data?.Message || "Không thể lấy danh sách check-in"
          );
        }
      } catch (error) {
        console.error(
          "❌ [CHECKIN_CONTEXT] Error fetching checkin list:",
          error
        );

        let errorMessage = "Lỗi khi lấy danh sách check-in. Vui lòng thử lại.";
        if (
          error.response &&
          error.response.data &&
          error.response.data.Message
        ) {
          errorMessage = error.response.data.Message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        return {
          success: false,
          items: [],
          totalRow: 0,
          message: errorMessage,
          error: error,
        };
      }
    },
    []
  );

  const value = {
    checkinList,
    checkInCount,
    serverVisitor,
    displayVisitor,
    addNewCheckin,
    updateCheckinList,
    removeCheckin,
    clearCheckinList,
    fetchCheckinList,
    setServerVisitor: setServerVisitorData,
    setDisplayVisitor: setDisplayVisitorData,
    clearServerVisitor,
    clearDisplayVisitor,
    addVisitor,
    welocme,
    setWelocme,
  };

  return (
    <CheckinContext.Provider value={value}>{children}</CheckinContext.Provider>
  );
};

// ⭐ Custom hook sử dụng Context
export const useCheckinContext = () => {
  const context = useContext(CheckinContext);
  if (!context) {
    throw new Error("useCheckinContext must be used within CheckinProvider");
  }
  return context;
};

// ⭐ Export để dùng với socket.js (getState)
useCheckinContext.getState = () => useContext(CheckinContext);
