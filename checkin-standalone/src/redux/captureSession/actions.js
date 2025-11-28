// ============================================
// CAPTURE SESSION ACTION CREATORS
// ============================================

import { CAPTURE_SESSION_TYPES } from "./types";

/**
 * FE2 bắt đầu manual capture mode
 * @param {Object} sessionData - {sessionId, formData}
 */
export const startManualCapture = (sessionData) => ({
  type: CAPTURE_SESSION_TYPES.START_MANUAL_CAPTURE,
  payload: {
    sessionId: sessionData.sessionId || `manual_${Date.now()}`,
    fe2FormData: sessionData.formData || {},
    timestamp: Date.now(),
  },
});

/**
 * Cập nhật ảnh đã chụp được (từ FE1 face-server)
 * @param {Object} imageData - {base64, source, timestamp}
 */
export const setCapturedImage = (imageData) => ({
  type: CAPTURE_SESSION_TYPES.SET_CAPTURED_IMAGE,
  payload: {
    base64: imageData.base64,
    source: imageData.source || "manual", // "card" | "manual"
    timestamp: imageData.timestamp || Date.now(),
  },
});

/**
 * Xóa ảnh đã chụp (reset)
 */
export const clearCapturedImage = () => ({
  type: CAPTURE_SESSION_TYPES.CLEAR_CAPTURED_IMAGE,
});

/**
 * FE2 yêu cầu chụp lại
 */
export const requestRetake = () => ({
  type: CAPTURE_SESSION_TYPES.REQUEST_RETAKE,
});

/**
 * Cập nhật FE1 video/face status
 * @param {Object} status - {videoStatus, faceStatus, message}
 */
export const setFe1Status = (status) => ({
  type: CAPTURE_SESSION_TYPES.SET_FE1_STATUS,
  payload: status,
});

/**
 * Cập nhật FE1 face detection status từ backend
 * @param {Object} faceData - {status, message}
 */
export const setFe1FaceStatus = (faceData) => ({
  type: CAPTURE_SESSION_TYPES.SET_FE1_FACE_STATUS,
  payload: faceData,
});

/**
 * Reset toàn bộ capture session về trạng thái ban đầu
 */
export const captureSuccessAck = () => ({
  type: CAPTURE_SESSION_TYPES.CAPTURE_SUCCESS_ACK,
});

export const resetCaptureSession = () => ({
  type: CAPTURE_SESSION_TYPES.RESET_CAPTURE_SESSION,
});

/**
 * Điều khiển hiển thị video face detection từ FE2 (FE1 sử dụng)
 * @param {boolean} show - true: hiển thị video, false: ẩn video
 */
export const setShowFaceDetectionVideo = (show) => ({
  type: CAPTURE_SESSION_TYPES.SET_SHOW_FACE_DETECTION_VIDEO,
  payload: show,
});

/**
 * Set delay ms trước khi capture (để cả 2 FE hiển thị video đồng bộ)
 * @param {number} delayMs - milliseconds to delay
 */
export const setCaptureDelay = (delayMs = 1000) => ({
  type: CAPTURE_SESSION_TYPES.SET_CAPTURE_DELAY,
  payload: delayMs,
});

/**
 * ⭐ NEW: Hiển thị video trên FE1 khi manual capture (đơn giản hơn)
 * @param {boolean} show - true: hiển thị video, false: ẩn video
 */
export const setShowManualVideoFE1 = (show) => ({
  type: CAPTURE_SESSION_TYPES.SET_SHOW_MANUAL_VIDEO_FE1,
  payload: show,
});
