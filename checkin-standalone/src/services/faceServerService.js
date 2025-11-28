import io from "socket.io-client";
import axios from "axios";
import settings from "../config/settings";
import reduxEventEmitter from "../redux/emitter";
import {
  startManualCapture,
  setCapturedImage,
  requestRetake,
  resetCaptureSession,
} from "../redux/captureSession/actions";

class FaceServerService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.currentMode = null; // "card" hoặc "manual"
    this.sessionId = null; // Session ID cho manual mode

    // Callbacks
    this.onCaptureSuccess = null;
    this.onError = null;
    this.onFaceStatus = null;
    this.onConnect = null;
    this.onPhotoTaken = null;
    this.onPhotoRetaken = null;
    this.onManualCaptureStart = null;
    // Track last face_status to avoid flooding the UI with identical events
    this._lastFaceStatus = null;
    this._lastFaceStatusTs = 0;
  }

  connect(
    onCaptureSuccess,
    onError,
    onFaceStatus,
    onConnect,
    onPhotoTaken = null, // NOT USED - Redux manages this
    onPhotoRetaken = null, // NOT USED - Redux manages this
    onManualCaptureStart = null // NOT USED - Redux manages this
  ) {
    console.log("🔌 [FACE_SERVER] Kiểm tra kết nối face-server...");
    if (this.socket && this.isConnected) {
      console.log("✅ [FACE_SERVER] Face-server đã kết nối, bỏ qua");
      // Nếu đã kết nối, gọi onConnect callback ngay
      if (onConnect) {
        onConnect();
      }
      return;
    }

    // Lưu lại các callbacks
    this.onCaptureSuccess = onCaptureSuccess;
    this.onError = onError;
    this.onFaceStatus = onFaceStatus;
    this.onConnect = onConnect;
    // NOTE: onPhotoTaken, onPhotoRetaken, onManualCaptureStart không còn dùng
    // Redux state sẽ quản lý tất cả

    const serverUrl =
      settings.faceServerUrl || `http://localhost:${settings.faceServerPort}`;
    console.log(`🔌 [FACE_SERVER] Kết nối đến face-server: ${serverUrl}`);

    this.socket = io(serverUrl, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: settings.socketReconnectDelay,
      reconnectionAttempts: settings.socketReconnectAttempts,
    });

    this.socket.on("connect", () => {
      console.log("✅ [FACE_SERVER] Kết nối face-server thành công");
      console.log("📡 [FACE_SERVER] Sẵn sàng nhận lệnh capture và gửi ảnh");
      this.isConnected = true;
      // Gọi callback để component cập nhật connectionStatus
      if (this.onConnect) {
        this.onConnect();
      }
    });

    this.socket.on("disconnect", () => {
      console.log("❌ [FACE_SERVER] Mất kết nối face-server");
      console.log("⚠️ [FACE_SERVER] Camera có thể không hoạt động");
      this.isConnected = false;
      this.currentMode = null;
      this.sessionId = null;
    });

    this.socket.on("connect_error", (error) => {
      console.error("❌ [FACE_SERVER] Lỗi kết nối face-server:", error);
      console.log(
        "🔧 [FACE_SERVER] Kiểm tra face-server có đang chạy trên port 5000"
      );
      this.isConnected = false;
      if (this.onError) this.onError(error);
    });

    // ===== CARD MODE EVENTS =====
    // Nhận event khi chụp ảnh thành công (card mode)
    this.socket.on("capture_success", async (data) => {
      console.log("📸 [FACE_SERVER] Nhận capture_success:", data);
      if ((data.image || data.url) && this.onCaptureSuccess) {
        // ⭐ FIX: Handle both image (base64 trực tiếp) và url (backward compat)
        if (data.image && data.image.startsWith("data:")) {
          // Image là base64 trực tiếp - không cần download
          console.log("✅ [FACE_SERVER] Base64 image nhận trực tiếp");
          this.onCaptureSuccess(data.image);
        } else if (data.url) {
          // URL cũ - cần download
          console.log(`📥 [FACE_SERVER] Đang tải ảnh từ: ${data.url}`);
          try {
            const base64Image = await this.downloadImageAsBase64(data.url);
            console.log(
              "✅ [FACE_SERVER] Đã chuyển đổi ảnh sang base64 thành công"
            );
            this.onCaptureSuccess(base64Image);
          } catch (error) {
            console.error("❌ [FACE_SERVER] Lỗi xử lý ảnh đã chụp:", error);
            if (this.onError) this.onError(error);
          }
        }
      }
    });

    // Nhận event status và message từ BE
    // Deduplicate and throttle identical status messages to avoid UI spam
    this.socket.on("face_status", (data) => {
      try {
        const now = Date.now();
        const normalized = data
          ? { status: data.status || null, message: data.message || null }
          : { status: null, message: null };
        const key = JSON.stringify(normalized);

        // If same as last and within throttle window, ignore
        const THROTTLE_MS = 300; // allow updates at most every 300ms for same payload
        if (
          this._lastFaceStatus === key &&
          now - this._lastFaceStatusTs < THROTTLE_MS
        ) {
          // skip duplicate
          // Minimal logging to help debugging without spamming console
          // console.debug("[FACE_SERVER] Skipping duplicate face_status");
          return;
        }

        // Update last seen
        this._lastFaceStatus = key;
        this._lastFaceStatusTs = now;

        // Log concisely
        if (data && data.status) {
          console.log(`🔄 [FACE_SERVER] Trạng thái camera: ${data.status}`);
          if (data.message) {
            console.log(`💬 [FACE_SERVER] Message: ${data.message}`);
          }
        }

        if (this.onFaceStatus) {
          this.onFaceStatus(normalized);
        }
      } catch (err) {
        console.error("❌ [FACE_SERVER] Error handling face_status:", err);
      }
    });

    // ===== MANUAL MODE EVENTS =====
    // Nhận event khi Python bắt đầu manual capture mode
    this.socket.on("manual_capture_start", (data) => {
      console.log("🎬 [FACE_SERVER] Nhận manual_capture_start:", data);
      console.log("   └─ sessionId:", data?.sessionId);
      console.log("   └─ featureType:", data?.featureType);

      // ⭐ FIX: Dispatch Redux action để FE1 hiển thị modal
      reduxEventEmitter.dispatch(
        startManualCapture({
          sessionId: data.sessionId || `manual_${Date.now()}`,
          formData: {},
        })
      );
      console.log(
        "✅ [FACE_SERVER] Redux action dispatched: startManualCapture"
      );
    });

    // Nhận event khi chụp ảnh thành công (manual mode)
    this.socket.on("photo_taken", async (data) => {
      console.log("📸 [FACE_SERVER] Nhận photo_taken (manual mode):", data);
      console.log("   └─ data.image exists:", !!data?.image);
      console.log("   └─ data.url exists:", !!data?.url);
      console.log("   └─ onCaptureSuccess exists:", !!this.onCaptureSuccess);

      if ((data.image || data.url) && this.onCaptureSuccess) {
        // ⭐ FIX: Handle both image (base64 trực tiếp) và url (backward compat)
        if (data.image && data.image.startsWith("data:")) {
          // Image là base64 trực tiếp - không cần download
          console.log(
            "✅ [FACE_SERVER] Base64 image nhận trực tiếp (manual mode)"
          );
          this.onCaptureSuccess(data.image);

          // ⭐ FIX: Also dispatch Redux action for consistency
          reduxEventEmitter.dispatch(
            setCapturedImage({
              base64: data.image,
              source: "manual",
              timestamp: data.timestamp || Date.now(),
            })
          );
          console.log(
            "✅ [FACE_SERVER] Redux action dispatched: setCapturedImage"
          );
        } else if (data.url) {
          // URL cũ - cần download
          console.log(`📥 [FACE_SERVER] Đang tải ảnh từ: ${data.url}`);
          try {
            const base64Image = await this.downloadImageAsBase64(data.url);
            console.log(
              "✅ [FACE_SERVER] Đã chuyển đổi ảnh sang base64 thành công (manual mode)"
            );
            this.onCaptureSuccess(base64Image);

            // ⭐ FIX: Also dispatch Redux action
            reduxEventEmitter.dispatch(
              setCapturedImage({
                base64: base64Image,
                source: "manual",
                timestamp: data.timestamp || Date.now(),
              })
            );
            console.log(
              "✅ [FACE_SERVER] Redux action dispatched: setCapturedImage (from URL)"
            );
          } catch (error) {
            console.error("❌ [FACE_SERVER] Lỗi xử lý ảnh photo_taken:", error);
            if (this.onError) this.onError(error);
          }
        }
      } else {
        console.warn(
          "⚠️ [FACE_SERVER] photo_taken event missing image/url data"
        );
      }
    });

    // Nhận event khi chụp ảnh lại (manual mode)
    this.socket.on("photo_retaken", async (data) => {
      console.log("🔄 [FACE_SERVER] Nhận photo_retaken (manual mode):", data);
      console.log("   └─ data.image exists:", !!data?.image);
      console.log("   └─ data.url exists:", !!data?.url);

      if ((data.image || data.url) && this.onCaptureSuccess) {
        if (data.image && data.image.startsWith("data:")) {
          console.log(
            "✅ [FACE_SERVER] Base64 image nhận trực tiếp (photo_retaken)"
          );
          this.onCaptureSuccess(data.image);

          // ⭐ FIX: Dispatch Redux action
          reduxEventEmitter.dispatch(
            setCapturedImage({
              base64: data.image,
              source: "manual",
              timestamp: data.timestamp || Date.now(),
            })
          );
          console.log(
            "✅ [FACE_SERVER] Redux action dispatched: setCapturedImage (retaken)"
          );
        } else if (data.url) {
          console.log(`📥 [FACE_SERVER] Đang tải ảnh retaken từ: ${data.url}`);
          try {
            const base64Image = await this.downloadImageAsBase64(data.url);
            console.log(
              "✅ [FACE_SERVER] Đã chuyển đổi ảnh retaken sang base64 thành công"
            );
            this.onCaptureSuccess(base64Image);

            // ⭐ FIX: Dispatch Redux action
            reduxEventEmitter.dispatch(
              setCapturedImage({
                base64: base64Image,
                source: "manual",
                timestamp: data.timestamp || Date.now(),
              })
            );
            console.log(
              "✅ [FACE_SERVER] Redux action dispatched: setCapturedImage (retaken from URL)"
            );
          } catch (error) {
            console.error(
              "❌ [FACE_SERVER] Lỗi xử lý ảnh photo_retaken:",
              error
            );
            if (this.onError) this.onError(error);
          }
        }
      }
    });
  }

  startCapture() {
    console.log("📷 [FACE_SERVER] Yêu cầu bắt đầu capture...");
    if (!this.socket || !this.isConnected) {
      console.warn(
        "⚠️ [FACE_SERVER] Face-server chưa kết nối. Đang thử kết nối lại..."
      );
      this.connect(
        this.onCaptureSuccess,
        this.onError,
        this.onFaceStatus,
        this.onConnect
      );
      // Đợi một chút rồi gửi lại
      setTimeout(() => {
        if (this.socket && this.isConnected) {
          console.log("📢 [FACE_SERVER] Gửi start_capture sau khi reconnect");
          this.socket.emit("start_capture");
          console.log("✅ [FACE_SERVER] Đã gửi lệnh start_capture thành công");
        } else {
          console.log("❌ [FACE_SERVER] Vẫn chưa kết nối được sau reconnect");
        }
      }, settings.socketReconnectDelay);
      return;
    }

    console.log("📢 [FACE_SERVER] Gửi start_capture");
    this.socket.emit("start_capture");
    console.log("✅ [FACE_SERVER] Đã gửi lệnh start_capture");
  }

  stopCapture() {
    console.log("⏹️ [FACE_SERVER] Yêu cầu dừng capture...");
    if (this.socket && this.isConnected) {
      this.socket.emit("stop_capture");
      console.log("✅ [FACE_SERVER] Đã gửi lệnh stop_capture");
    } else {
      console.log(
        "⚠️ [FACE_SERVER] Không thể dừng capture - face-server chưa kết nối"
      );
    }
  }

  // ⭐ FIX: Generic emit method để gửi bất kỳ event nào tới server
  emit(eventName, data = {}) {
    console.log(`📡 [FACE_SERVER] emit('${eventName}')`, data);
    if (this.socket && this.isConnected) {
      this.socket.emit(eventName, data);
      console.log(`✅ [FACE_SERVER] Đã gửi event: ${eventName}`);
    } else {
      console.error(
        `❌ [FACE_SERVER] Không thể gửi event '${eventName}' - face-server chưa kết nối`
      );
    }
  }

  // ⭐ FIX: Manual checkin request (FE2 bắt đầu chụp ảnh)
  requestManualCheckin(sessionId, featureType = "face") {
    console.log(
      `📋 [FACE_SERVER] Yêu cầu manual checkin - sessionId: ${sessionId}`
    );
    this.emit("manual_checkin_request", {
      sessionId,
      featureType,
    });
  }

  // ⭐ FIX: Chụp lại (FE2 yêu cầu chụp lại)
  retakePhoto(sessionId) {
    console.log(`🔄 [FACE_SERVER] Yêu cầu chụp lại - sessionId: ${sessionId}`);
    this.emit("retake_photo", {
      sessionId,
    });
  }

  // ⭐ FIX: Kết thúc manual mode (FE2 gửi hoặc bỏ)
  endManualCapture(sessionId) {
    console.log(
      `⏹️ [FACE_SERVER] Kết thúc manual capture - sessionId: ${sessionId}`
    );
    this.emit("end_manual_capture", {
      sessionId,
    });
  }

  disconnect() {
    console.log("🔌 [FACE_SERVER] Đang ngắt kết nối face-server...");
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.currentMode = null;
      this.sessionId = null;
      console.log("✅ [FACE_SERVER] Đã ngắt kết nối face-server");
    } else {
      console.log("ℹ️ [FACE_SERVER] Không có socket để ngắt kết nối");
    }
  }

  async downloadImageAsBase64(imageUrl) {
    console.log(`📥 [FACE_SERVER] Bắt đầu tải ảnh từ URL: ${imageUrl}`);
    try {
      console.log("🌐 [FACE_SERVER] Gửi HTTP request...");
      const response = await axios.get(imageUrl, {
        responseType: "blob",
      });
      console.log(`✅ [FACE_SERVER] HTTP response status: ${response.status}`);
      console.log(
        `📏 [FACE_SERVER] Kích thước blob: ${response.data.size} bytes`
      );

      console.log("🔄 [FACE_SERVER] Chuyển đổi blob sang base64...");
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64String = reader.result;
          console.log("✅ [FACE_SERVER] Chuyển đổi base64 thành công");
          console.log(
            `📏 [FACE_SERVER] Độ dài base64 string: ${base64String.length} characters`
          );
          resolve(base64String);
        };
        reader.onerror = (error) => {
          console.error("❌ [FACE_SERVER] Lỗi FileReader:", error);
          reject(error);
        };
        reader.readAsDataURL(response.data);
      });
    } catch (error) {
      console.error("❌ [FACE_SERVER] Lỗi tải ảnh:", error);
      console.log("🔧 [FACE_SERVER] Kiểm tra URL ảnh và kết nối mạng");
      throw error;
    }
  }

  getVideoFeedUrl() {
    const serverUrl =
      settings.faceServerUrl || `http://localhost:${settings.faceServerPort}`;
    return `${serverUrl}/video_feed`;
  }

  getCurrentMode() {
    return this.currentMode;
  }

  getSessionId() {
    return this.sessionId;
  }
}

// Export singleton instance
const faceServerService = new FaceServerService();
export default faceServerService;
