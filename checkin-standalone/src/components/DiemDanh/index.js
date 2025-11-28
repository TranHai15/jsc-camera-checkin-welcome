import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import moment from "moment";
import faceServerService from "../../services/faceServerService";
import customerSearchService from "../../services/customerSearchService";
import settings from "../../config/settings";
import checkinApi from "../../services/checkinApi";
import { useCheckinContext } from "../../context/CheckinContext";
import axios from "axios";
import {
  formatPayloadWithSoCMND,
  validateFormData,
  generateSoCMND,
} from "../../utils/diemDanhUtils";
import {
  MainWrapper,
  HeaderContainer,
  Title,
  StatusBadge,
  ContentGrid,
  LeftColumn,
  RightColumn,
  InfoCard,
  InfoGrid,
  InfoRow,
  InfoLabel,
  InfoValue,
  ImageContainer,
  ImageLabel,
  CameraContainer,
  CameraTitle,
  VideoStreamWrapper,
  StatusBox,
  StatusText,
  ActionContainer,
  ActionButtonGroup,
  SuccessButton,
  DangerButton,
  AlertBox,
  ModalBackdrop,
  ModalContent,
  ModalIcon,
  ModalTitle,
  ModalMessage,
  ModalButtonGroup,
  ModalButton,
  PrimaryButton,
} from "./style";
import {
  WifiOutlined,
  DisconnectOutlined,
  ExclamationCircleOutlined,
  SearchOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import CheckinForm from "./CheckinForm";
import { useFormData } from "./hooks";
import {
  startManualCapture,
  requestRetake,
  resetCaptureSession,
  setCapturedImage,
} from "../../redux/captureSession/actions";

export default function DiemDanh() {
  const dispatch = useDispatch();
  const captureSession = useSelector((state) => state.CaptureSession);
  const form = useFormData();
  const { addNewCheckin } = useCheckinContext();

  console.log("🔍 [DIEMDANH-RENDER] Current captureSession:", captureSession);

  // ===== SEARCH STATE =====
  const [searchQuery, setSearchQuery] = useState("");
  const [allCustomers, setAllCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [loadingCustomers, setLoadingCustomers] = useState(true);

  const [successModal, setSuccessModal] = useState({
    show: false,
    isSuccess: false,
    message: "",
  });
  const [isLoadingForm, setIsLoadingForm] = useState(false);
  const [isLoadingSubmit, setIsLoadingSubmit] = useState(false);
  const [faceServerConnected, setFaceServerConnected] = useState(false);

  // ⭐ REF để lấy state mới nhất trong callback (không bị closure)
  const captureSessionRef = React.useRef(captureSession);
  React.useEffect(() => {
    captureSessionRef.current = captureSession;
  }, [captureSession]);

  // ===== LOAD DANH SÁCH KHÁCH HÀng =====
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        setLoadingCustomers(true);
        const customers = await customerSearchService.fetchCustomers();
        setAllCustomers(customers);
      } catch (error) {
        console.error("❌ [DIEMDANH] Failed to load customers:", error);
        setAllCustomers([]);
      } finally {
        setLoadingCustomers(false);
      }
    };

    loadCustomers();
  }, []);

  // ===== HANDLE SEARCH =====
  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (!query.trim()) {
      setFilteredCustomers([]);
      setShowSearchDropdown(false);
      return;
    }

    const filtered = customerSearchService.searchCustomers(allCustomers, query);
    setFilteredCustomers(filtered);
    setShowSearchDropdown(filtered.length > 0);
  };

  // ===== HANDLE SELECT CUSTOMER =====
  const handleSelectCustomer = (customer) => {
    console.log("✅ [DIEMDANH] Selected customer:", customer.HoVaTen);

    // Use service to format customer data
    const formattedData = customerSearchService.formatCustomerForForm(customer);

    // Auto-fill form
    Object.entries(formattedData).forEach(([key, value]) => {
      if (key.includes("Ngay") || key.includes("Cap")) {
        // Handle date fields
        form.updateField(key, value ? moment(value) : null);
      } else {
        form.updateField(key, value);
      }
    });

    // Clear search
    setSearchQuery("");
    setFilteredCustomers([]);
    setShowSearchDropdown(false);
  };

  // ⭐ Track states - Video LUÔN hiển thị
  const hasCapturedImage = !!captureSession.capturedImage.base64;
  const isWaitingForCapture = captureSession.isActive && !hasCapturedImage;
  const hasCapture = captureSession.isActive && hasCapturedImage;

  // ⭐ Subscribe to Redux state changes
  useEffect(() => {
    console.log("🔥🔥🔥 [DIEMDANH-SUBSCRIBE] captureSession CHANGED:", {
      isActive: captureSession.isActive,
      mode: captureSession.mode,
      hasCapturedImage: !!captureSession.capturedImage.base64,
    });
  }, [
    captureSession.isActive,
    captureSession.mode,
    captureSession.capturedImage.base64,
  ]);

  // Initialize face-server connection (MỘT LẦN DUY NHẤT)
  useEffect(() => {
    console.log("🔌 [DIEMDANH] Khởi tạo kết nối face-server...");

    faceServerService.connect(
      (base64Image) => {
        // ⭐ Khi nhận capture_success từ server = đã chụp được ảnh
        // Chỉ dispatch nếu chưa có ảnh (tránh duplicate)
        if (!captureSessionRef.current.capturedImage.base64) {
          console.log(
            "✅ [DIEMDANH] Nhận ảnh từ face-server, dispatch to Redux"
          );
          dispatch(
            setCapturedImage({
              base64: base64Image,
              source: "manual",
              timestamp: Date.now(),
            })
          );
          console.log("✅ [DIEMDANH] Ảnh đã được dispatch vào Redux");
        } else {
          // Ảnh đã có từ trước
          console.log("⚠️ [DIEMDANH] Đã có ảnh, bỏ qua ảnh mới");
        }
      },
      (error) => {
        console.error("❌ [DIEMDANH] Face-server error:", error);
        setFaceServerConnected(false);
      },
      (data) => {
        console.log("📊 [DIEMDANH] Face status:", data);
      },
      () => {
        console.log("✅ [DIEMDANH] Face-server connected");
        setFaceServerConnected(true);
        // ⭐ FIX: Chỉ kết nối, KHÔNG tự động chụp
        console.log(
          "🎬 [DIEMDANH] Connected, waiting for user to click 'Chụp Ảnh'"
        );
      }
    );

    return () => {
      console.log("🔌 [DIEMDANH] Unmount - dừng capture và disconnect");
      faceServerService.stopCapture();
      faceServerService.disconnect();
    };
  }, [dispatch]); // ⭐ FIX: Chỉ chạy 1 lần mount

  // Handle form submission - User nhấn "Chụp Ảnh"
  const handleStartCapture = () => {
    console.log("📝 [DIEMDANH] Form submitted, locking form...");

    if (!form.submitForm()) {
      console.warn("⚠️ [DIEMDANH] Form validation failed");
      return;
    }

    if (!faceServerConnected) {
      alert("Face-server chưa kết nối. Vui lòng chờ...");
      return;
    }

    console.log("🎬 [DIEMDANH] User ready to capture, locking form state");
    setIsLoadingForm(true);

    // ⭐ Lock form to "waiting for capture" state
    const actionData = {
      sessionId: `manual_${Date.now()}`,
      formData: {
        hoTen: form.formData.hoTen,
        soGiayTo: form.formData.soGiayTo,
        gioiTinh: form.formData.gioiTinh || "Nam",
        diaChi: form.formData.diaChi || "",
        ngaySinh: form.formData.ngaySinh || "",
        soDienThoai: form.formData.soDienThoai || "",
        noiCongTac: form.formData.noiCongTac || "",
        loaiGiayTo: form.formData.loaiGiayTo || "CCCD",
        ngayCapCMND: form.formData.ngayCapCMND || "",
      },
    };

    console.log(
      "📤 [DIEMDANH] Locking form with sessionId:",
      actionData.sessionId
    );
    dispatch(startManualCapture(actionData));
    console.log("✅ [DIEMDANH] Form locked, waiting for image capture...");

    // ⭐ FIX: Gửi event manual_checkin_request tới SERVER
    // Server sẽ nhận và bắt đầu capture
    console.log("📡 [DIEMDANH] Sending manual_checkin_request to server...");
    faceServerService.requestManualCheckin(actionData.sessionId, "face");
    console.log("✅ [DIEMDANH] Manual checkin request sent to server");

    setTimeout(() => {
      setIsLoadingForm(false);
    }, 500);
  };

  // Handle send data - User nhấn "Gửi"
  const handleSendData = async () => {
    console.log("📤 [DIEMDANH] Gửi dữ liệu check-in...");

    if (!captureSession.capturedImage.base64) {
      alert("Vui lòng chụp ảnh trước khi gửi");
      return;
    }

    // Validate form data
    const validation = validateFormData(form.formData);
    if (!validation.isValid) {
      alert(`❌ Lỗi:\n${validation.errors.join("\n")}`);
      return;
    }

    setIsLoadingSubmit(true);

    // ⭐ TIMEOUT BACKUP: Nếu chờ quá 10s mà không xong, tự reset
    const timeoutId = setTimeout(() => {
      console.error(
        "⚠️ [DIEMDANH] API timeout 10s, forcing reset to prevent hanging"
      );
      setIsLoadingSubmit(false);
      handleReset();
    }, 10000);

    try {
      // Build payload
      let payload = {
        HoVaTen: form.formData.hoTen,
        SoCMND: form.formData.soGiayTo || "",
        LoaiGiayTo: form.formData.loaiGiayTo || "CCCD",
        GioiTinh: form.formData.gioiTinh || "Nam",
        NgaySinh: form.formData.ngaySinh || "",
        NgayCapCMND: form.formData.ngayCapCMND || "",
        DiaChi: form.formData.diaChi || "",
        NoiCongTac: form.formData.noiCongTac || "",
        AnhChanDungBase64: captureSession.capturedImage.base64,
        LyDoGap: 1,
        GapCanBo: 0,
        DonViCaNhan: 0,
      };

      // ⭐ AUTO-GENERATE SoCMND if empty
      payload = formatPayloadWithSoCMND(payload);

      console.log("🌐 [DIEMDANH] Calling API Checkinv4...");
      console.log("📋 [DIEMDANH] Payload SoCMND:", payload.SoCMND);

      // ⭐ TRACK TIME
      const startTime = Date.now();
      const response = await checkinApi.Checkinv4(payload);
      const apiDuration = Date.now() - startTime;

      console.log(
        `⏱️ [DIEMDANH] API took ${apiDuration}ms, response:`,
        response
      );
      console.log(
        "📊 [DIEMDANH] Response Status:",
        response?.data?.Status,
        "| Message:",
        response?.data?.Message
      );

      // ⭐ CLEAR TIMEOUT ngay khi API response về
      clearTimeout(timeoutId);

      // ⭐ CHECK RESPONSE - Nếu Status > 0 hoặc Data có kết quả
      const isSuccess =
        response?.data?.Status > 0 ||
        (response?.status === 200 && response?.data);

      if (isSuccess) {
        console.log("✅ [DIEMDANH] CHECK-IN THÀNH CÔNG!");

        // ⭐ Tạo object khách hàng để thêm vào danh sách
        const newCheckinData = {
          id: `manual_${Date.now()}`,
          HoVaTen: form.formData.hoTen,
          SoCMND: payload.SoCMND, // Use generated SoCMND
          GioiTinh: form.formData.gioiTinh || "Nam",
          GioVao: moment().format("YYYY-MM-DD HH:mm:ss"),
          AnhChanDungBase64: captureSession.capturedImage.base64,
          DiaChi: form.formData.diaChi || "",
          NoiCongTac: form.formData.noiCongTac || "",
        };

        // Add to Context
        console.log("[DIEMDANH] New checkin data:", newCheckinData);
        console.log("[DIEMDANH] Adding to CheckinContext...");
        addNewCheckin(newCheckinData);
        console.log("[DIEMDANH] Customer added to list");

        setSuccessModal({
          show: true,
          isSuccess: true,
          message:
            response?.data?.Message ||
            `✅ Check-in thành công! Chào ${form.formData.hoTen}`,
        });

        // ⭐ AUTO-RESET sau 2s (UI ready nhanh hơn)
        setTimeout(() => {
          handleReset();
        }, 2000);
      } else {
        console.error(
          "❌ [DIEMDANH] CHECK-IN THẤT BẠI - Status:",
          response?.data?.Status
        );
        setSuccessModal({
          show: true,
          isSuccess: false,
          message:
            response?.data?.Message || "❌ Lỗi khi check-in (DB đã cập nhật)",
        });

        // ⭐ FORCE RESET sau 3s để không bị stuck
        setTimeout(() => {
          setIsLoadingSubmit(false);
          handleReset();
        }, 3000);
      }
    } catch (error) {
      console.error("❌ [DIEMDANH] API Error:", error);

      // ⭐ CLEAR TIMEOUT khi lỗi
      clearTimeout(timeoutId);

      let errorMessage = "❌ Lỗi: Không thể gửi dữ liệu";
      if (
        error.response &&
        error.response.data &&
        error.response.data.Message
      ) {
        errorMessage = error.response.data.Message;
      } else if (error.message) {
        errorMessage = `❌ Lỗi: ${error.message}`;
      }

      setSuccessModal({
        show: true,
        isSuccess: false,
        message: errorMessage,
      });

      // ⭐ FORCE RESET sau 3s để không bị stuck
      setTimeout(() => {
        setIsLoadingSubmit(false);
        handleReset();
      }, 3000);
    }
  };

  // Handle retake - User nhấn "Chụp Lại"
  const handleRetakePhoto = () => {
    console.log("🔄 [DIEMDANH] Retaking photo...");

    // ⭐ FIX: Gửi event retake_photo tới server
    if (captureSession.sessionId) {
      faceServerService.retakePhoto(captureSession.sessionId);
      console.log("✅ [DIEMDANH] Retake request sent to server");
    }

    dispatch(requestRetake());
  };

  // Handle reset - Quay lại form
  const handleReset = () => {
    console.log("🔄 [DIEMDANH] Reset to form...");

    // ⭐ FIX: Gửi event end_manual_capture tới server
    if (captureSession.sessionId) {
      faceServerService.endManualCapture(captureSession.sessionId);
      console.log("✅ [DIEMDANH] End manual capture sent to server");
    }

    form.resetForm();
    dispatch(resetCaptureSession());
    setSuccessModal({ show: false, isSuccess: false, message: "" });
  };

  return (
    <MainWrapper>
      {/* Header */}
      <HeaderContainer>
        <Title>Quầy đăng ký thông tin trải nghiệm</Title>
        <StatusBadge connected={faceServerConnected}>
          {faceServerConnected ? (
            <>
              <WifiOutlined style={{ fontSize: 18, marginRight: 6 }} /> Đã kết
              nối
            </>
          ) : (
            <>
              <DisconnectOutlined style={{ fontSize: 18, marginRight: 6 }} />{" "}
              Chưa kết nối
            </>
          )}
        </StatusBadge>
      </HeaderContainer>

      {/* Main Content */}
      <ContentGrid>
        {/* Left Column - Form hoặc Thông tin + Ảnh preview */}
        <LeftColumn>
          {!hasCapture ? (
            // ===== FORM SCREEN (Chưa chụp ảnh) =====
            <>
              {/* ⭐ SEARCH BOX */}
              <div
                style={{
                  marginBottom: "20px",
                  position: "relative",
                }}
              >
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    type="text"
                    placeholder="🔍 Tìm kiếm khách hàng (Tên, SĐT, Cơ quan, CMND)..."
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onFocus={() => {
                      if (filteredCustomers.length > 0) {
                        setShowSearchDropdown(true);
                      }
                    }}
                    style={{
                      flex: 1,
                      padding: "10px 14px",
                      border: "2px solid #d9d9d9",
                      borderRadius: "6px",
                      fontSize: "14px",
                      fontFamily: "inherit",
                      transition: "all 0.3s",
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setShowSearchDropdown(false);
                      }
                    }}
                  />
                  {loadingCustomers && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        paddingRight: "12px",
                        color: "#1890ff",
                      }}
                    >
                      <LoadingOutlined spin style={{ fontSize: "18px" }} />
                    </div>
                  )}
                </div>

                {/* Search Dropdown */}
                {showSearchDropdown && filteredCustomers.length > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      right: 0,
                      backgroundColor: "#fff",
                      border: "1px solid #d9d9d9",
                      borderTop: "none",
                      borderRadius: "0 0 6px 6px",
                      maxHeight: "300px",
                      overflowY: "auto",
                      zIndex: 100,
                      boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                    }}
                  >
                    {filteredCustomers.slice(0, 10).map((customer, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSelectCustomer(customer)}
                        style={{
                          padding: "12px 14px",
                          borderBottom: "1px solid #f0f0f0",
                          cursor: "pointer",
                          transition: "background 0.2s",
                          backgroundColor: idx % 2 === 0 ? "#fafafa" : "#fff",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = "#e6f7ff";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor =
                            idx % 2 === 0 ? "#fafafa" : "#fff";
                        }}
                      >
                        <div style={{ fontWeight: "600", color: "#333" }}>
                          {customer.HoVaTen}
                        </div>
                        <div
                          style={{
                            fontSize: "12px",
                            color: "#666",
                            marginTop: "4px",
                          }}
                        >
                          📱 {customer.DienThoai || "N/A"} | 🏢{" "}
                          {customer.TenCoQuan || "N/A"} | 🆔{" "}
                          {customer.SoCMND || "N/A"}
                        </div>
                      </div>
                    ))}
                    {filteredCustomers.length > 10 && (
                      <div
                        style={{
                          padding: "8px 14px",
                          textAlign: "center",
                          color: "#999",
                          fontSize: "12px",
                        }}
                      >
                        ... và {filteredCustomers.length - 10} kết quả khác
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Form */}
              <CheckinForm
                formData={form.formData}
                onFormChange={form.updateField}
                onSubmit={handleStartCapture}
                isLoading={isLoadingForm || isWaitingForCapture}
              />
            </>
          ) : (
            // ===== REVIEW SCREEN (Đã chụp ảnh, cho phép edit thông tin) =====
            <>
              <InfoCard>
                <h3 style={{ margin: "0 0 16px 0", color: "#333" }}>
                  👤 Thông Tin Khách - Có thể chỉnh sửa
                </h3>
                <CheckinForm
                  formData={form.formData}
                  onFormChange={form.updateField}
                  onSubmit={() => {}} // Disable submit on review
                  isLoading={false}
                  hideSubmitButton={true}
                />
              </InfoCard>

              {/* Action Buttons */}
              <ActionContainer>
                <ActionButtonGroup>
                  <DangerButton
                    onClick={handleRetakePhoto}
                    disabled={isLoadingSubmit}
                  >
                    🔄 Chụp Lại
                  </DangerButton>
                  <SuccessButton
                    onClick={handleSendData}
                    disabled={isLoadingSubmit}
                  >
                    {isLoadingSubmit ? "⏳ Đang gửi..." : "📤 Gửi"}
                  </SuccessButton>
                </ActionButtonGroup>
                <ModalButton onClick={handleReset}>⬅️ Quay Lại</ModalButton>
              </ActionContainer>
            </>
          )}
        </LeftColumn>

        {/* Right Column - Camera Stream (LUÔN hiển thị video) */}
        <RightColumn>
          {/* ⭐ VIDEO LUÔN HIỂN THỊ */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: hasCapture ? "1fr 1fr" : "1fr",
              gap: "12px",
              flex: 1,
              overflow: "hidden",
            }}
          >
            <CameraContainer>
              <CameraTitle>
                🎥 Camera
                {isWaitingForCapture && " - Đang chụp..."}
                {hasCapture && " - Xong"}
              </CameraTitle>
              <VideoStreamWrapper>
                <img
                  src={`${settings.faceServerUrl}/video_feed`}
                  alt="Camera"
                  onError={(e) => {
                    console.error("Video stream error");
                    e.target.src = "";
                  }}
                />
              </VideoStreamWrapper>
            </CameraContainer>

            {hasCapture && captureSession.capturedImage.base64 && (
              <CameraContainer>
                <CameraTitle>📸 Ảnh Chụp</CameraTitle>
                <ImageContainer>
                  <img
                    src={captureSession.capturedImage.base64}
                    alt="Ảnh chụp"
                  />
                  <ImageLabel>✅ Ảnh đã chụp</ImageLabel>
                </ImageContainer>
              </CameraContainer>
            )}
          </div>

          {isWaitingForCapture && (
            <StatusBox status="capturing">
              <StatusText animate={true}>
                ⏳ Đang chụp ảnh... Vui lòng nhìn vào camera
              </StatusText>
            </StatusBox>
          )}

          {!faceServerConnected && (
            <AlertBox type="error">
              <ExclamationCircleOutlined
                style={{ fontSize: 20, marginRight: 8 }}
              />
              ⚠️ Chưa kết nối tới face-server. Vui lòng khởi động server
            </AlertBox>
          )}
        </RightColumn>
      </ContentGrid>

      {/* Success Modal */}
      {successModal.show && (
        <ModalBackdrop
          onClick={() => setSuccessModal({ ...successModal, show: false })}
        >
          <ModalContent onClick={(e) => e.stopPropagation()}>
            <ModalIcon>{successModal.isSuccess ? "✅" : "❌"}</ModalIcon>
            <ModalTitle>
              {successModal.isSuccess ? "Thành Công!" : "Lỗi"}
            </ModalTitle>
            <ModalMessage>{successModal.message}</ModalMessage>
            <ModalButtonGroup>
              <ModalButton
                onClick={() =>
                  setSuccessModal({ ...successModal, show: false })
                }
                style={{
                  background: successModal.isSuccess ? "#4caf50" : "#f44336",
                  color: "white",
                }}
              >
                Đóng
              </ModalButton>
            </ModalButtonGroup>
          </ModalContent>
        </ModalBackdrop>
      )}
    </MainWrapper>
  );
}
