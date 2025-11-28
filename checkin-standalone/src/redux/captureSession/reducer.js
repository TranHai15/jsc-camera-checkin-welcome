// ============================================
// CAPTURE SESSION REDUCER
// ============================================

import { CAPTURE_SESSION_TYPES } from "./types";

const initialState = {
  // ===== CAPTURE MODE STATE =====
  isActive: false, // Có đang trong capture mode ko?
  mode: null, // "card" | "manual" | null
  sessionId: null, // Session ID cho manual mode

  // ===== FE1 (CARD SCANNER) STATUS =====
  fe1Status: {
    videoStatus: "idle", // idle | capturing | success | error
    faceStatus: "waiting", // waiting | adjusting | ready | capturing | idle
    message: "", // Message từ backend
  },

  // ===== FE2 (MANUAL FORM) DATA =====
  fe2FormData: {
    hoTen: "",
    soGiayTo: "",
    gioiTinh: "",
    diaChi: "",
    ngaySinh: "",
    soDienThoai: "",
    noiCongTac: "",
    loaiGiayTo: "",
    ngayCapCMND: "",
  },

  // ===== CAPTURED IMAGE (SHARED) =====
  capturedImage: {
    base64: null, // ảnh đã chụp (base64)
    timestamp: null, // thời gian chụp
    source: null, // "card" | "manual"
  },

  // ===== UI MODAL STATE =====
  showManualCaptureModal: false, // Hiển thị modal chụp ảnh?
  isRetaking: false, // Đang chụp lại?
  isLoading: false, // Đang loading API?
  error: null, // Error message nếu có

  // ===== CAPTURE DELAY (for syncing video display) =====
  captureDelayMs: 0, // Delay ms trước khi capture (để hiển thị video đồng bộ)

  // ===== MANUAL VIDEO DISPLAY ON FE1 (NEW & SIMPLE) =====
  showManualVideoFE1: false, // true: hiển thị video, false: ẩn video

  // ===== VIDEO VISIBILITY (FE2 -> FE1) =====
  showFaceDetectionVideo: false, // true: hiển thị video, false: ẩn video
};

export default function captureSessionReducer(state = initialState, action) {
  // ⭐ DEBUG: Log every action for troubleshooting
  if (action.type.includes("CAPTURE_SESSION")) {
    console.log("🔴 [REDUX_REDUCER] Action received:", {
      type: action.type,
      payload: action.payload,
      stateBefore: {
        isActive: state.isActive,
        mode: state.mode,
        captureDelayMs: state.captureDelayMs,
      },
    });
  }

  switch (action.type) {
    // ===== START MANUAL CAPTURE =====
    case CAPTURE_SESSION_TYPES.START_MANUAL_CAPTURE:
      console.log("🟡 [REDUX_REDUCER] START_MANUAL_CAPTURE case triggered");
      const newStateManual = {
        ...state,
        isActive: true,
        mode: "manual",
        sessionId: action.payload.sessionId,
        fe2FormData: action.payload.fe2FormData,
        showManualCaptureModal: true,
        capturedImage: {
          base64: null,
          timestamp: null,
          source: null,
        },
        isRetaking: false,
        error: null,
      };
      console.log("🟢 [REDUX_REDUCER] START_MANUAL_CAPTURE state after:", {
        isActive: newStateManual.isActive,
        mode: newStateManual.mode,
        sessionId: newStateManual.sessionId,
      });
      return newStateManual;

    // ===== SET CAPTURED IMAGE =====
    case CAPTURE_SESSION_TYPES.SET_CAPTURED_IMAGE:
      return {
        ...state,
        capturedImage: {
          base64: action.payload.base64,
          timestamp: action.payload.timestamp,
          source: action.payload.source,
        },
        isRetaking: false,
        fe1Status: {
          ...state.fe1Status,
          videoStatus: "success",
        },
      };

    // ===== CLEAR CAPTURED IMAGE =====
    case CAPTURE_SESSION_TYPES.CLEAR_CAPTURED_IMAGE:
      return {
        ...state,
        capturedImage: {
          base64: null,
          timestamp: null,
          source: null,
        },
      };

    // ===== REQUEST RETAKE =====
    case CAPTURE_SESSION_TYPES.REQUEST_RETAKE:
      return {
        ...state,
        isRetaking: true,
        capturedImage: {
          base64: null,
          timestamp: null,
          source: null,
        },
        fe1Status: {
          ...state.fe1Status,
          videoStatus: "idle",
          faceStatus: "waiting",
        },
      };

    // ===== SET FE1 STATUS =====
    case CAPTURE_SESSION_TYPES.SET_FE1_STATUS:
      return {
        ...state,
        fe1Status: {
          ...state.fe1Status,
          ...action.payload,
        },
      };

    // ===== SET FE1 FACE STATUS (từ backend) =====
    case CAPTURE_SESSION_TYPES.SET_FE1_FACE_STATUS:
      return {
        ...state,
        fe1Status: {
          ...state.fe1Status,
          faceStatus: action.payload.status || "waiting",
          message: action.payload.message || "",
        },
      };

    // ===== CAPTURE SUCCESS ACK =====
    // Reset isRetaking flag khi capture thành công
    case CAPTURE_SESSION_TYPES.CAPTURE_SUCCESS_ACK:
      return {
        ...state,
        isRetaking: false,
      };

    // ===== SET SHOW FACE DETECTION VIDEO =====
    case CAPTURE_SESSION_TYPES.SET_SHOW_FACE_DETECTION_VIDEO:
      return {
        ...state,
        showFaceDetectionVideo: action.payload,
      };

    // ===== SET CAPTURE DELAY =====
    case CAPTURE_SESSION_TYPES.SET_CAPTURE_DELAY:
      console.log(
        "🟡 [REDUX_REDUCER] SET_CAPTURE_DELAY case triggered with delay:",
        action.payload
      );
      const newStateDelay = {
        ...state,
        captureDelayMs: action.payload,
      };
      console.log("🟢 [REDUX_REDUCER] SET_CAPTURE_DELAY state after:", {
        captureDelayMs: newStateDelay.captureDelayMs,
      });
      return newStateDelay;

    // ===== SET SHOW MANUAL VIDEO FE1 (NEW & SIMPLE) =====
    case CAPTURE_SESSION_TYPES.SET_SHOW_MANUAL_VIDEO_FE1:
      console.log(
        "🟡 [REDUX_REDUCER] SET_SHOW_MANUAL_VIDEO_FE1 triggered with value:",
        action.payload
      );
      return {
        ...state,
        showManualVideoFE1: action.payload,
      };

    // ===== RESET CAPTURE SESSION =====
    case CAPTURE_SESSION_TYPES.RESET_CAPTURE_SESSION:
      return initialState;

    default:
      return state;
  }
}
