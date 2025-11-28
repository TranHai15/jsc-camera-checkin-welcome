import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  HttpTransportType,
} from "@microsoft/signalr";
import { SOCKET_URL, SOCKET_EVENTS } from "../config/api.config";
import type { Visitor } from "../types/visitor.types";
import { useVisitorStore } from "../store/visitor.store";

/**
 * SignalR Client
 * Kết nối với SignalR Hub để nhận events real-time
 */

let connection: HubConnection | null = null;
let reconnectTimeout: NodeJS.Timeout | null = null;
let clearVisitorTimeout: NodeJS.Timeout | null = null; // Timeout để clear current visitor

/**
 * Khởi tạo và kết nối SignalR
 */
export const initSocket = async (): Promise<HubConnection> => {
  if (connection && connection.state === HubConnectionState.Connected) {
    return connection;
  }

  // Tạo connection mới
  connection = new HubConnectionBuilder()
    .withUrl(SOCKET_URL, {
      transport: HttpTransportType.WebSockets,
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

  // Event: Kết nối thành công
  connection.onclose((error) => {
    if (error) {
      console.error("[SignalR] Connection closed with error:", error);
    } else {
      console.log("[SignalR] Connection closed");
    }
  });

  // Event: Kết nối lại
  connection.onreconnecting((error) => {
    console.log("[SignalR] Reconnecting...", error);
  });

  connection.onreconnected((connectionId) => {
    console.log("[SignalR] Reconnected. Connection ID:", connectionId);
  });

  // Event: Nhận event từ server
  // Server gửi event với tên "ReceiveEvent"
  connection.on(SOCKET_EVENTS.RECEIVE_EVENT, (data: any) => {
    console.log("[SignalR] ReceiveEvent:", data);

    try {
      // Xử lý data từ server
      // Data có thể là Visitor object hoặc có structure khác
      // Cần kiểm tra và map đúng format
      handleReceiveEvent(data);
    } catch (error) {
      console.error("[SignalR] Error handling ReceiveEvent:", error);
    }
  });

  // Bắt đầu kết nối
  await startConnection();

  return connection;
};

/**
 * Bắt đầu kết nối với retry logic
 */
const startConnection = async (): Promise<void> => {
  if (!connection) return;

  try {
    await connection.start();
    console.log("[SignalR] Connected to Hub:", SOCKET_URL);
    console.log("[SignalR] Connection ID:", connection.connectionId);
  } catch (err) {
    console.error("[SignalR] Connect error:", err);

    // Retry sau 3 giây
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
 */
const handleReceiveEvent = (data: any): void => {
  console.log("[SignalR] Received event data:", data);

  // Format mới từ socket: {cccd, name, time, coQuan, tenFileHeThong, isShow, gioiTinh}
  // Kiểm tra format socket mới trước
  if (data && typeof data === "object" && (data.cccd || data.name)) {
    const visitor = mapSocketDataToVisitor(data);

    // Xử lý cả VIP (isShow = false) và khách thường (isShow = true)
    if (visitor) {
      const store = useVisitorStore.getState();

      // Clear timeout cũ nếu đang có visitor đang hiển thị
      // Để visitor mới hiển thị ngay lập tức
      if (clearVisitorTimeout) {
        clearTimeout(clearVisitorTimeout);
        clearVisitorTimeout = null;
        console.log(
          "[SignalR] Cleared previous visitor timeout, showing new visitor immediately"
        );
      }

      // Thêm vào danh sách
      store.addVisitor(visitor);

      // Hiển thị welcome screen ngay lập tức
      store.setCurrentVisitor(visitor);

      // Tự động clear current visitor sau 8 giây (hiển thị welcome screen)
      clearVisitorTimeout = setTimeout(() => {
        store.clearCurrentVisitor();
        clearVisitorTimeout = null;
        console.log("[SignalR] Welcome screen cleared after 8 seconds");
      }, 8000);

      console.log(
        "[SignalR] Visitor added and welcome screen displayed for 8 seconds"
      );
      return;
    }
  }

  // Format cũ (backward compatibility)
  let visitor: Visitor | null = null;

  // Case 1: Data là Visitor object trực tiếp
  if (data && typeof data === "object" && data.id && data.fullName) {
    visitor = mapToVisitor(data);
  }
  // Case 2: Data có property visitor hoặc data
  else if (data?.visitor || data?.data) {
    const visitorData = data.visitor || data.data;
    visitor = mapToVisitor(visitorData);
  }
  // Case 3: Data có eventType để phân biệt
  else if (data?.eventType) {
    switch (data.eventType) {
      case "new_visitor":
      case "visitor_check_in":
        visitor = mapToVisitor(data.payload || data);
        break;
      case "visitor_update":
        visitor = mapToVisitor(data.payload || data);
        updateVisitor(visitor);
        return; // Không cần hiển thị welcome screen cho update
      default:
        console.log("[SignalR] Unknown event type:", data.eventType);
        return;
    }
  }

  // Nếu có visitor, cập nhật store
  if (visitor) {
    const store = useVisitorStore.getState();

    // Clear timeout cũ nếu đang có visitor đang hiển thị
    if (clearVisitorTimeout) {
      clearTimeout(clearVisitorTimeout);
      clearVisitorTimeout = null;
      console.log(
        "[SignalR] Cleared previous visitor timeout, showing new visitor immediately"
      );
    }

    store.addVisitor(visitor);
    store.setCurrentVisitor(visitor);

    // Tự động clear current visitor sau 8 giây
    clearVisitorTimeout = setTimeout(() => {
      store.clearCurrentVisitor();
      clearVisitorTimeout = null;
      console.log("[SignalR] Welcome screen cleared after 8 seconds");
    }, 8000);
  } else {
    console.warn("[SignalR] Could not parse visitor from data:", data);
  }
};

/**
 * Map data từ socket event sang Visitor type
 * Format: {cccd, name, time, coQuan, tenFileHeThong, isShow, gioiTinh?}
 */
const mapSocketDataToVisitor = (data: any): Visitor | null => {
  if (!data || (!data.cccd && !data.name)) {
    return null;
  }

  // Tạo Date từ Time (format: "HH:mm")
  const today = new Date();
  let checkInTime = new Date(today);

  if (data.time) {
    const [hours, minutes] = data.time.split(":").map(Number);
    checkInTime.setHours(hours || 0, minutes || 0, 0, 0);
  }

  // Map gender từ gioiTinh (chữ thường) hoặc GioiTinh (chữ hoa đầu)
  const genderValue = data.gioiTinh || data.GioiTinh || data.gender;
  const normalizedGender =
    genderValue === "Nam" || genderValue === "Nữ"
      ? (genderValue as "Nam" | "Nữ")
      : undefined;

  // isShow = false → Khách VIP
  const isVip = data.isShow === false;

  return {
    id: data.cccd || `visitor-${Date.now()}`,
    fullName: data.name || "",
    cccd: data.cccd || "",
    organization: data.coQuan || "",
    faceImage: data.tenFileHeThong || "",
    checkInTime: checkInTime,
    gender: normalizedGender,
    isVip: isVip,
  };
};

/**
 * Map data từ server sang Visitor type
 * Hỗ trợ cả format API và format SignalR event
 */
const mapToVisitor = (data: any): Visitor => {
  // Format từ API (có các field như ThongTinVaoRaID, HoVaTen, etc.)
  if (data.ThongTinVaoRaID || data.HoVaTen) {
    const organization =
      data.TenCanBoGap || data.TenCoQuan || data.TenDonViSuDung || "";

    return {
      id: String(data.ThongTinVaoRaID || data.id || Date.now()),
      fullName: data.HoVaTen || "",
      cccd: data.SoCMND || "",
      organization: organization,
      faceImage: data.AnhChanDungBase64 || "",
      checkInTime: data.GioVao
        ? new Date(data.GioVao)
        : data.checkInTime
        ? new Date(data.checkInTime)
        : new Date(),
    };
  }

  // Format cũ (backward compatibility)
  return {
    id: data.id || data.Id || String(data.id || Date.now()),
    fullName: data.fullName || data.FullName || data.name || data.Name || "",
    cccd: data.cccd || data.CCCD || data.cccdNumber || "",
    organization:
      data.organization || data.Organization || data.org || data.company || "",
    faceImage:
      data.faceImage ||
      data.FaceImage ||
      data.image ||
      data.avatar ||
      data.photo ||
      "",
    checkInTime:
      data.checkInTime instanceof Date
        ? data.checkInTime
        : data.checkInTime
        ? new Date(data.checkInTime)
        : data.CheckInTime
        ? new Date(data.CheckInTime)
        : new Date(),
  };
};

/**
 * Cập nhật visitor trong danh sách
 */
const updateVisitor = (visitor: Visitor): void => {
  const store = useVisitorStore.getState();
  const { visitors } = store;
  const updatedVisitors = visitors.map((v) =>
    v.id === visitor.id ? visitor : v
  );
  store.setVisitors(updatedVisitors);
};

/**
 * Ngắt kết nối SignalR
 */
export const disconnectSocket = async (): Promise<void> => {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }

  if (clearVisitorTimeout) {
    clearTimeout(clearVisitorTimeout);
    clearVisitorTimeout = null;
  }

  if (connection && connection.state !== HubConnectionState.Disconnected) {
    await connection.stop();
    connection = null;
    console.log("[SignalR] Disconnected");
  }
};

/**
 * Lấy connection instance hiện tại
 */
export const getSocket = (): HubConnection | null => {
  return connection;
};

/**
 * Kiểm tra connection đã kết nối chưa
 */
export const isSocketConnected = (): boolean => {
  return connection?.state === HubConnectionState.Connected;
};

/**
 * Lấy connection state
 */
export const getConnectionState = (): HubConnectionState | null => {
  return connection?.state ?? null;
};
