import { useState, useCallback } from "react";
import faceServerService from "../../services/faceServerService";

/**
 * Hook quản lý kết nối socket và capture flow
 */
export const useSocketConnection = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [faceStatus, setFaceStatus] = useState({
    status: "idle",
    message: "Chờ kết nối...",
  });
  const [capturedImage, setCapturedImage] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const handleConnect = useCallback(() => {
    console.log("✅ [DIEMDANH] Socket connected");
    setIsConnected(true);
  }, []);

  const handleFaceStatus = useCallback(
    (data) => {
      console.log("📊 [DIEMDANH] Face status:", data);
      setFaceStatus(data);

      // ⭐ FIX: Auto-restart capture khi nhận "ready" status
      if (data.status === "ready" && isCapturing) {
        console.log("🔄 [DIEMDANH] Auto-restarting capture for next image...");
        // Tiếp tục capture ảnh tiếp theo (không cần gọi lại startCapture)
      }
    },
    [isCapturing]
  );

  const handleCaptureSuccess = useCallback((base64Image) => {
    console.log("✅ [DIEMDANH] Card mode - Capture success!");
    setCapturedImage(base64Image);
    setIsCapturing(false);
  }, []);

  const handlePhotoTaken = useCallback((data) => {
    console.log("✅ [DIEMDANH] Manual mode - Photo taken!");
    setCapturedImage(data.image);
    setIsCapturing(false);
  }, []);

  const handlePhotoRetaken = useCallback((data) => {
    console.log("🔄 [DIEMDANH] Manual mode - Photo retaken!");
    setCapturedImage(data.image);
  }, []);

  const handleError = useCallback((error) => {
    console.error("❌ [DIEMDANH] Socket error:", error);
    setIsConnected(false);
  }, []);

  const handleManualCaptureStart = useCallback((data) => {
    console.log("📋 [DIEMDANH] Manual capture started");
    setIsCapturing(true);
  }, []);

  return {
    isConnected,
    setIsConnected,
    faceStatus,
    setFaceStatus,
    capturedImage,
    setCapturedImage,
    isCapturing,
    setIsCapturing,
    callbacks: {
      onConnect: handleConnect,
      onFaceStatus: handleFaceStatus,
      onCaptureSuccess: handleCaptureSuccess,
      onPhotoTaken: handlePhotoTaken,
      onPhotoRetaken: handlePhotoRetaken,
      onError: handleError,
      onManualCaptureStart: handleManualCaptureStart,
    },
  };
};

/**
 * Hook quản lý dữ liệu form
 */
export const useFormData = (initialData = {}) => {
  const [formData, setFormData] = useState({
    hoTen: "",
    soGiayTo: "",
    loaiGiayTo: "CCCD",
    gioiTinh: "Nam",
    soDienThoai: "",
    diaChi: "",
    noiCongTac: "",
    ...initialData,
  });

  const [isSubmitted, setIsSubmitted] = useState(false);

  const updateField = useCallback((field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  const resetForm = useCallback(() => {
    setFormData({
      hoTen: "",
      soGiayTo: "",
      loaiGiayTo: "CCCD",
      gioiTinh: "Nam",
      soDienThoai: "",
      diaChi: "",
      noiCongTac: "",
    });
    setIsSubmitted(false);
  }, []);

  const submitForm = useCallback(() => {
    if (!formData.hoTen) {
      console.warn("⚠️ [FORM] Vui lòng điền họ và tên");
      return false;
    }
    setIsSubmitted(true);
    return true;
  }, [formData]);

  return {
    formData,
    setFormData,
    updateField,
    resetForm,
    submitForm,
    isSubmitted,
  };
};

/**
 * Hook quản lý capture flow
 */
export const useCaptureFlow = () => {
  const [step, setStep] = useState("form"); // form, capture, review
  const [isCardMode, setIsCardMode] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [captureMode, setCaptureMode] = useState(null); // "card" or "manual"

  const startCardCapture = useCallback(() => {
    console.log("🎫 [CAPTURE] Starting card mode capture");
    setIsCardMode(true);
    setCaptureMode("card");
    setStep("capture");
    faceServerService.startCapture();
  }, []);

  const startManualCapture = useCallback(() => {
    console.log("📸 [CAPTURE] Starting manual mode capture");
    setIsCardMode(false);
    setCaptureMode("manual");
    setStep("capture");
    faceServerService.takePhoto();
  }, []);

  const retakePhoto = useCallback(() => {
    console.log("🔄 [CAPTURE] Retaking photo");
    if (isCardMode) {
      faceServerService.retakePhoto();
    } else {
      faceServerService.retakePhoto();
    }
  }, [isCardMode]);

  const stopCapture = useCallback(() => {
    console.log("⏹️ [CAPTURE] Stopping capture");
    faceServerService.stopCapture();
  }, []);

  const goBack = useCallback(() => {
    console.log("⬅️ [CAPTURE] Going back to form");
    setStep("form");
    stopCapture();
  }, [stopCapture]);

  const goToReview = useCallback(() => {
    console.log("📋 [CAPTURE] Going to review");
    setStep("review");
  }, []);

  return {
    step,
    setStep,
    isCardMode,
    setIsCardMode,
    isLoading,
    setIsLoading,
    captureMode,
    startCardCapture,
    startManualCapture,
    retakePhoto,
    stopCapture,
    goBack,
    goToReview,
  };
};
