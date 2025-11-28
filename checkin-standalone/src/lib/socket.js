/**
 * Socket Service - SignalR Client
 * Kết nối với SignalR Hub để nhận events real-time
 */

import * as SignalR from "@microsoft/signalr";
import { SOCKET_URL, SOCKET_EVENTS } from "../config/api.config";

let connection = null;
let reconnectTimeout = null;
let clearVisitorTimeout = null;
let clearDisplayVisitorTimeout = null;

// Store callback để update context từ outside
let contextCallbacks = {
  setServerVisitor: null,
  setDisplayVisitor: null,
  addVisitor: null,
  clearServerVisitor: null,
  clearDisplayVisitor: null,
};

/**
 * Register callbacks từ component để update context
 */
export const registerSocketContextCallbacks = (callbacks) => {
  console.log("[Socket] Registering context callbacks");
  contextCallbacks = { ...contextCallbacks, ...callbacks };
};

/**
 * Khởi tạo và kết nối SignalR
 */
export const initSocket = async () => {
  // Nếu đã kết nối, trả về connection cũ
  if (connection && connection.state === SignalR.HubConnectionState.Connected) {
    console.log("[Socket] Already connected");
    return connection;
  }

  try {
    // Tạo connection mới
    connection = new SignalR.HubConnectionBuilder()
      .withUrl(SOCKET_URL, {
        transport: SignalR.HttpTransportType.WebSockets,
        skipNegotiation: true,
        withCredentials: true,
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (retryContext) => {
          // Exponential backoff: 0s, 2s, 10s, 30s
          if (retryContext.previousRetryCount === 0) return 0;
          if (retryContext.previousRetryCount === 1) return 2000;
          if (retryContext.previousRetryCount === 2) return 10000;
          return 30000;
        },
      })
      .build();

    // Event: Kết nối đóng
    connection.onclose((error) => {
      if (error) {
        console.error("[Socket] Connection closed with error:", error);
      } else {
        console.log("[Socket] Connection closed");
      }
    });

    // Event: Đang kết nối lại
    connection.onreconnecting((error) => {
      console.log("[Socket] Reconnecting...", error);
    });

    // Event: Kết nối lại thành công
    connection.onreconnected((connectionId) => {
      console.log("[Socket] Reconnected. Connection ID:", connectionId);
    });

    // Event: Nhận event từ server
    connection.on(SOCKET_EVENTS.RECEIVE_EVENT, (data) => {
      console.log("[Socket] ReceiveEvent:", data);

      try {
        handleReceiveEvent(data);
      } catch (error) {
        console.error("[Socket] Error handling ReceiveEvent:", error);
      }
    });

    // Bắt đầu kết nối
    await startConnection();

    return connection;
  } catch (error) {
    console.error("[Socket] Error initializing connection:", error);
    throw error;
  }
};

/**
 * Bắt đầu kết nối với retry logic
 */
const startConnection = async () => {
  if (!connection) return;

  try {
    await connection.start();
    console.log("[Socket] ✅ Connected to Hub:", SOCKET_URL);
    console.log("[Socket] Connection ID:", connection.connectionId);
  } catch (err) {
    console.error("[Socket] ❌ Connect error:", err.message);

    // Kiểm tra nếu là lỗi WebSocket/endpoint
    if (
      err.message &&
      (err.message.includes("WebSocket failed to connect") ||
        err.message.includes("connection could not be found") ||
        err.message.includes("404") ||
        err.message.includes("not a SignalR endpoint"))
    ) {
      console.error("[Socket] ⚠️  SERVER CONFIGURATION ISSUE");
      console.error("[Socket] ========================================");
      console.error("[Socket] Socket URL: " + SOCKET_URL);
      console.error("[Socket] Possible causes:");
      console.error("[Socket]   1. ❌ Server SignalR Hub not running");
      console.error("[Socket]   2. ❌ Incorrect socket URL");
      console.error("[Socket]   3. ❌ Endpoint not found (404)");
      console.error("[Socket]   4. ❌ Server doesn't support WebSocket");
      console.error("[Socket]   5. ❌ Proxy/firewall blocking connection");
      console.error("[Socket] ========================================");
      console.error("[Socket] ACTION: Verify server is running");
      console.error("[Socket] ACTION: Check server logs for details");
      console.error("[Socket] INFO: App will work without real-time updates");
      return; // STOP RETRY - graceful degradation
    }

    // Nếu là network error khác, retry
    console.log("[Socket] Retrying connection in 3 seconds...");
    if (reconnectTimeout) {
      clearTimeout(reconnectTimeout);
    }
    reconnectTimeout = setTimeout(() => {
      startConnection();
    }, 3000);
  }
};

/**
 * Xử lý event nhận được từ server
 * Data format: {cccd, name, time, coQuan, tenFileHeThong, gioiTinh}
 */
const handleReceiveEvent = (data) => {
  console.log("[Socket] ======================================");
  console.log("[Socket] ReceiveEvent received from server");
  console.log("[Socket] Raw data received:", data);
  console.log("[Socket] ======================================");

  if (!data || typeof data !== "object") {
    console.warn("[Socket] Invalid data format");
    return;
  }

  // Map data từ socket sang Visitor object
  const visitor = mapSocketDataToVisitor(data);

  if (!visitor) {
    console.warn("[Socket] Could not map visitor from data:", data);
    return;
  }

  console.log("[Socket] ======================================");
  console.log("[Socket] Mapped visitor with ALL keys:");
  console.log(
    "[Socket] - Server keys: SoCMND, HoVaTen, TenCoQuan, AnhChanDungBase64, GioVao, GioiTinh"
  );
  console.log(
    "[Socket] - New keys: cccd, fullName, organization, faceImage, checkInTime, gender"
  );
  console.log("[Socket] Final visitor object:", visitor);
  console.log("[Socket] ======================================");

  try {
    // Check if callbacks are registered
    if (!contextCallbacks.setServerVisitor) {
      console.warn("[Socket] ⚠️  Context callbacks not registered yet");
      console.warn("[Socket] Make sure CheckinOut component has mounted");
      console.warn("[Socket] Callback status:", {
        setServerVisitor: !!contextCallbacks.setServerVisitor,
        addVisitor: !!contextCallbacks.addVisitor,
        clearServerVisitor: !!contextCallbacks.clearServerVisitor,
      });
      return;
    }
    // Clear timeout cũ nếu đang có visitor đang hiển thị
    if (clearVisitorTimeout) {
      clearTimeout(clearVisitorTimeout);
      clearVisitorTimeout = null;
      console.log(
        "[Socket] ✅ Cleared previous visitor timeout, showing new visitor immediately"
      );
    }

    // Clear timeout cũ của displayVisitor nếu đang hiển thị
    if (clearDisplayVisitorTimeout) {
      clearTimeout(clearDisplayVisitorTimeout);
      clearDisplayVisitorTimeout = null;
      console.log(
        "[Socket] ✅ Cleared previous display visitor timeout, showing new one immediately"
      );
    }

    // Thêm vào danh sách
    if (contextCallbacks.addVisitor) {
      contextCallbacks.addVisitor(visitor);
      console.log(
        "[Socket] ✅ Visitor added to checkinList with all keys maintained"
      );
    }

    // ⭐ Set displayVisitor - Hiển thị Welcome Screen 3 giây
    if (contextCallbacks.setDisplayVisitor) {
      contextCallbacks.setDisplayVisitor(visitor);
      console.log(
        "[Socket] ✅ Display visitor set - Welcome screen will show for 3 seconds"
      );
    }

    // Tự động clear displayVisitor sau 3 giây (Welcome Screen hiển thị)
    clearDisplayVisitorTimeout = setTimeout(() => {
      if (contextCallbacks.clearDisplayVisitor) {
        contextCallbacks.clearDisplayVisitor();
      }
      clearDisplayVisitorTimeout = null;
      console.log("[Socket] ✅ Display visitor cleared after 3 seconds");
    }, 3000);

    // ⭐ Set serverVisitor - Dữ liệu gốc từ server (xóa sau 8s)
    if (contextCallbacks.setServerVisitor) {
      contextCallbacks.setServerVisitor(visitor);
      console.log("[Socket] ✅ Server visitor set for context management");
    }

    // Tự động clear server visitor sau 8 giây (quản lý dữ liệu gốc)
    clearVisitorTimeout = setTimeout(() => {
      if (contextCallbacks.clearServerVisitor) {
        contextCallbacks.clearServerVisitor();
      }
      clearVisitorTimeout = null;
      console.log("[Socket] ✅ Server visitor cleared after 8 seconds");
    }, 8000);

    console.log(
      "[Socket] ✅ Visitor processing complete - display 3s + server 8s"
    );
  } catch (error) {
    console.error("[Socket] ❌ Error updating context:", error);
    console.error("[Socket] Error details:", error.message);
    console.error("[Socket] Stack:", error.stack);
  }
};

/**
 * Map data từ socket sang format hiển thị
 *
 * Dữ liệu từ server có 2 format:
 * 1. Raw server data: {SoCMND, HoVaTen, TenCoQuan, AnhChanDungBase64, GioVao, GioiTinh, ...}
 * 2. Đã mapped: {id, fullName, cccd, organization, faceImage, checkInTime, gender, ...}
 *
 * Cần chuyển về format hiển thị với key gốc từ server:
 * {
 *   id, SoCMND, HoVaTen, TenCoQuan, AnhChanDungBase64,
 *   GioVao, GioiTinh, checkInTime, fullName, cccd, organization, ...
 * }
 */
const mapSocketDataToVisitor = (data) => {
  if (!data) {
    return null;
  }
  console.log("[Socket] mapSocketDataToVisitor input:", data);

  // Check if data là đã mapped (có checkInTime key)

  // Lấy giá trị với logic fallback
  let cccd, fullName, organization, faceImage, gioVao, gender, id;
  cccd = data.cccd || "";
  fullName = data.name || "";
  organization = data.coQuan || "";
  faceImage = data.tenFileHeThong || "";
  gender = data.gioiTinh || "";
  id = data.cccd || "";
  gioVao = data.time;

  // Validate required fields
  if (!cccd && !fullName) {
    console.warn(
      "[Socket] Missing required fields (SoCMND/HoVaTen or cccd/fullName):",
      data
    );
    return null;
  }

  // Parse checkInTime - convert GioVao to Date nếu cần
  let checkInTime = new Date();
  if (gioVao) {
    try {
      if (typeof gioVao === "string") {
        checkInTime = new Date(gioVao);
      } else if (gioVao instanceof Date) {
        checkInTime = gioVao;
      }
      if (isNaN(checkInTime.getTime())) {
        checkInTime = new Date();
      }
    } catch (e) {
      console.warn("[Socket] Error parsing GioVao/checkInTime:", gioVao);
      checkInTime = new Date();
    }
  }

  // Normalize gender
  const normalizedGender =
    gender === "Nam" || gender === "Nữ" ? gender : undefined;

  // Return object với CÁCH KEY GỐCBẮT cũng như key mới
  const result = {
    // ID fields
    id: id,
    SoCMND: cccd, // Key gốc từ server
    cccd: cccd, // Key mới

    // Name fields
    HoVaTen: fullName, // Key gốc từ server
    fullName: fullName, // Key mới
    name: fullName, // Fallback

    // Organization fields
    TenCoQuan: organization, // Key gốc từ server
    organization: organization, // Key mới
    coQuan: organization, // Fallback

    // Image fields
    AnhChanDungBase64: faceImage, // Key gốc từ server
    faceImage: faceImage, // Key mới
    tenFileHeThong: faceImage, // Fallback

    // Time fields
    GioVao: gioVao, // Key gốc từ server (string)
    checkInTime: checkInTime, // Key mới (Date)

    // Gender fields
    GioiTinh: gender, // Key gốc từ server
    gender: normalizedGender, // Key mới
    gioiTinh: gender, // Fallback
  };

  console.log("[Socket] mapSocketDataToVisitor output:", result);
  return result;
};

/**
 * Ngắt kết nối SignalR
 */
export const disconnectSocket = async () => {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }

  if (clearVisitorTimeout) {
    clearTimeout(clearVisitorTimeout);
    clearVisitorTimeout = null;
  }

  if (
    connection &&
    connection.state !== SignalR.HubConnectionState.Disconnected
  ) {
    await connection.stop();
    connection = null;
    console.log("[Socket] Disconnected");
  }
};

/**
 * Lấy connection instance hiện tại
 */
export const getSocket = () => {
  return connection;
};

/**
 * Kiểm tra connection đã kết nối chưa
 */
export const isSocketConnected = () => {
  return connection?.state === SignalR.HubConnectionState.Connected;
};

/**
 * Lấy connection state
 */
export const getConnectionState = () => {
  return connection?.state ?? null;
};
