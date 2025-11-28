import React, { useEffect, useState, useRef } from "react";
import { MainWrapper } from "./style";
import { Spin, message } from "antd";
import moment from "moment";
import { useDispatch, useSelector } from "react-redux";
import settings from "../../config/settings";
import checkinApi from "../../services/checkinApi";
import faceServerService from "../../services/faceServerService";
import { useCheckinContext } from "../../context/CheckinContext";
import {
  initSocket,
  disconnectSocket,
  isSocketConnected,
  registerSocketContextCallbacks,
} from "../../lib/socket";
import anhbg from "../../assets/insert-card-animation-gif-download-6988052.webp";
import {
  setCapturedImage,
  setFe1FaceStatus,
  resetCaptureSession,
  captureSuccessAck,
} from "../../redux/captureSession/actions";
// Import các component con
import VideoStream from "./VideoStream";
import CapturedImage from "./CapturedImage";
import UserInfo from "./UserInfo";
import StatusMessage from "./StatusMessage";
import Statistics from "./Statistics";
import CheckinList from "./CheckinList";
import StatusMessage2 from "./StatusMessage2";
import WelcomeScreen from "../WelcomeScreen";
import banner from "../../assets/2611.jpg";
const TYPE = {
  ERROR: 1,
  SUCCESS: 2,
};

const STATE_SCAN = {
  ERROR: 1,
  SUCCESS: 2,
};

export default function CheckinOut() {
  const dispatch = useDispatch();
  const captureSession = useSelector((state) => state.CaptureSession);
  const {
    checkinList,
    checkInCount,
    updateCheckinList,
    addNewCheckin,
    fetchCheckinList,
    setServerVisitor,
    clearServerVisitor,
    addVisitor,
    serverVisitor,
    displayVisitor,
    setDisplayVisitor,
    clearDisplayVisitor,
  } = useCheckinContext();

  console.log(
    "[CHECKIN_OUT] checkinList from Context:",
    checkinList.length,
    "items"
  );

  const socketRef = useRef();
  // ⭐ Card data từ WebSocket Card Reader (local state)
  const [cardData, setCardData] = useState({});
  // Remove local listCheckin state - use checkinList from Context instead
  const [loadingCheckIn, setLoadingCheckIn] = useState(false);
  const [loadingDataScan, setLoadingDataScan] = useState(false);
  const [StateScan, setStateScan] = useState(0);
  const [isCallingApi, setIsCallingApi] = useState(false);
  const [delayCC, setdelayCC] = useState(0);
  const [totalCheckInOut, setTotalCheckinOut] = useState({
    checkIn: 0,
    checkOut: 0,
  });
  const [statusRes, setStatusRes] = useState({
    message: settings.defaultMessages.waitingCard,
    type: TYPE.ERROR,
    Score: null,
  });
  const [faceStatus, setFaceStatus] = useState({
    status: "idle", // idle, waiting, adjusting, ready, capturing, error
    message: settings.defaultMessages.waitingFaceServer,
  });
  const [connectionStatus, setConnectionStatus] = useState({
    faceServer: "connecting", // connecting, connected, error
    webSocket: "connecting", // connecting, connected, error
  });
  const [faceRetryCount, setFaceRetryCount] = useState(0);
  const [videoReady, setVideoReady] = useState(false); // Track video stream đã sẵn sàng

  const listCheckinRef = useRef(checkinList);
  const currentRefCheckin = useRef(null);
  const refCallingApi = useRef(isCallingApi);
  const delayDetectFace = useRef(delayCC);
  const scoreCompareFace = settings.scoreCompare;
  const wsReconnectAttemptsRef = useRef(0);
  const wsReconnectTimerRef = useRef(null);
  const videoPreloadRef = useRef(null);
  const lastCaptureTimeRef = useRef(0);
  let delayChamCong = null;

  useEffect(() => {
    listCheckinRef.current = checkinList;
  }, [checkinList]);

  // ⭐ Register socket callbacks để update context
  useEffect(() => {
    console.log("[CHECKIN_OUT] Registering socket callbacks");
    registerSocketContextCallbacks({
      setServerVisitor,
      setDisplayVisitor,
      clearServerVisitor,
      clearDisplayVisitor,
      addVisitor,
    });
  }, [
    setServerVisitor,
    setDisplayVisitor,
    clearServerVisitor,
    clearDisplayVisitor,
    addVisitor,
  ]);

  // ⭐ Theo dõi serverVisitor từ socket
  useEffect(() => {
    console.log("[CHECKIN_OUT] serverVisitor changed:", serverVisitor);
    if (serverVisitor) {
      console.log("✅ [SERVER_VISITOR] Visitor detected from server signal");
      console.log("👤 [SERVER_VISITOR] Visitor info:", {
        fullName: serverVisitor.fullName,
        cccd: serverVisitor.cccd,
        organization: serverVisitor.organization,
        faceImage: serverVisitor.faceImage,
      });
    }
  }, [serverVisitor]);

  useEffect(() => {
    delayDetectFace.current = delayCC;
  }, [delayCC]);

  useEffect(() => {
    refCallingApi.current = isCallingApi;
  }, [isCallingApi]);

  // ===== SUBSCRIBE TO CAPTURE SESSION REDUX STATE =====
  useEffect(() => {
    console.log("🔥🔥🔥 [REDUX] useEffect FIRED - CaptureSession changed:", {
      isActive: captureSession.isActive,
      mode: captureSession.mode,
      hasCapturedImage: !!captureSession.capturedImage.base64,
    });

    // ✅ MANUAL MODE STARTED (từ FE2 dispatch)
    if (captureSession.isActive && captureSession.mode === "manual") {
      console.log("🎬 [FE1] Manual capture mode started!");
      // Mở modal chụp ảnh
      // Mở camera
      console.log("📸 [FE1] Calling faceServerService.startCapture()...");
      faceServerService.startCapture();
      console.log("📸 [FE1] Camera mở cho manual mode");
    }

    // ✅ RETAKE REQUESTED (từ FE2)
    if (captureSession.isRetaking && captureSession.mode === "manual") {
      console.log("🔄 [FE1] Retake requested, mở camera lại...");
      faceServerService.startCapture();
    }

    // ✅ RESET CAPTURE SESSION
    if (!captureSession.isActive && captureSession.mode === null) {
      console.log("🔄 [FE1] Reset capture session - quay về card mode");
      faceServerService.stopCapture();
    }
  }, [captureSession.isActive, captureSession.mode, captureSession.isRetaking]);

  useEffect(() => {
    console.log("📋 [INIT] CheckinList component sẽ tự động load danh sách...");
    console.log("🔌 [INIT] Khởi tạo kết nối WebSocket quét thẻ...");
    handleConnectSocketScan();

    // ⭐ Khởi tạo SignalR Socket để lắng nghe events real-time
    console.log("🔌 [INIT] Khởi tạo kết nối SignalR Socket...");
    initSocket()
      .then(() => {
        console.log("✅ [SOCKET] SignalR Socket initialized successfully");
      })
      .catch((error) => {
        console.error("❌ [SOCKET] Error initializing SignalR Socket:", error);
      });

    // Kết nối face-server - Kết nối sớm khi load web
    console.log("🔌 [INIT] Khởi tạo kết nối face-server...");
    faceServerService.connect(
      // onCaptureSuccess: Khi nhận được ảnh từ face-server (CARD MODE)
      (base64Image) => {
        console.log("📸 [FACE_SERVER] Nhận ảnh từ face-server");
        // Kiểm tra connection status trước khi xử lý (kiểm tra trực tiếp từ service)
        if (!faceServerService.isConnected) {
          console.log("⚠️ [FACE_SERVER] Face-server chưa kết nối, bỏ qua ảnh");
          return;
        }

        const isManualMode = captureSession.mode === "manual";
        const isCardMode = !isManualMode;

        if (isManualMode) {
          // ✅ MANUAL MODE: Cập nhật Redux state (FE2 sẽ handle xác minh)
          console.log("📸 [MANUAL MODE] Cập nhật Redux với ảnh đã chụp");
          dispatch(
            setCapturedImage({
              base64: base64Image,
              source: "manual",
              timestamp: Date.now(),
            })
          );
        } else if (isCardMode) {
          // ✅ CARD MODE: FE1 tự xác minh (như cũ)
          console.log(
            "📸 [CARD MODE] Nhận ảnh từ face-server, bắt đầu so sánh..."
          );

          // ⭐ FIX: Ngăn chặn gọi handleCompareFace liên tục
          // Chỉ cho gọi 1 lần mỗi 500ms
          const now = Date.now();
          if (now - lastCaptureTimeRef.current < 500) {
            console.log(
              "⚠️ [CARD MODE] Gọi handleCompareFace quá nhanh, bỏ qua"
            );
            return;
          }
          lastCaptureTimeRef.current = now;

          if (!refCallingApi.current && currentRefCheckin.current) {
            console.log(
              "✅ [CARD MODE] Điều kiện hợp lệ, gọi handleCompareFace"
            );
            handleCompareFace(base64Image, currentRefCheckin.current);
            // ⭐ FIX: Dừng capture ngay lập tức sau khi gọi handleCompareFace
            console.log(
              "⏹️ [CARD MODE] Dừng capture để tránh gọi API liên tục"
            );
            faceServerService.stopCapture();
          } else {
            console.log(
              "⚠️ [CARD MODE] Bỏ qua ảnh vì đang xử lý API hoặc chưa có thông tin thẻ"
            );
          }
        }
      },
      // onError: Xử lý lỗi kết nối
      (error) => {
        console.error("❌ [INIT] Lỗi kết nối face-server:", error);
        setConnectionStatus((prev) => ({ ...prev, faceServer: "error" }));
        setStatusRes({
          message: "Không thể kết nối đến face-server. Đang thử kết nối lại...",
          type: TYPE.ERROR,
          Score: null,
        });
        // Dừng tất cả hành động liên quan đến face-server
        setCardData({});
        currentRefCheckin.current = null;
        faceServerService.stopCapture();
      },
      // onFaceStatus: Nhận status và message từ BE
      (data) => {
        console.log("📊 [FACE_SERVER] Nhận face status:", data);
        if (data && data.status) {
          console.log(
            `🔄 [FACE_SERVER] Trạng thái camera: ${data.status} - ${
              data.message || ""
            }`
          );
          setFaceStatus({
            status: data.status,
            message: data.message || settings.defaultMessages.waitingFaceServer,
          });

          // ✅ Cập nhật Redux state với face status (để FE2 cũng thấy được)
          dispatch(
            setFe1FaceStatus({
              status: data.status,
              message: data.message || "",
            })
          );

          // Cập nhật connection status khi có lỗi
          if (data.status === "error") {
            setConnectionStatus((prev) => ({ ...prev, faceServer: "error" }));
          }
        }
      },
      // onConnect: Khi socket kết nối thành công
      () => {
        console.log(
          "✅ [FACE_SERVER] Face-server socket đã kết nối, cập nhật connectionStatus"
        );
        setConnectionStatus((prev) => {
          if (prev.faceServer !== "connected") {
            console.log(
              "✅ [FACE_SERVER] Cập nhật connectionStatus.faceServer = 'connected'"
            );
          }
          return { ...prev, faceServer: "connected" };
        });
      },
      // onPhotoTaken: NOT USED (thay bằng Redux state)
      null,
      // onPhotoRetaken: NOT USED (thay bằng Redux state)
      null,
      // onManualCaptureStart: NOT USED (thay bằng Redux state)
      null
    );

    delayChamCong = setInterval(() => {
      setdelayCC((prev) => {
        if (prev > 0) {
          return prev - 1;
        }
        return prev;
      });
    }, 1000);

    console.log("📊 [INIT] Load thống kê check-in/check-out ban đầu...");
    getTotalCheckInOut();

    return () => {
      console.log("🧹 [CLEANUP] Dọn dẹp resources khi component unmount...");
      if (delayChamCong) {
        console.log("⏰ [CLEANUP] Clear interval delayChamCong");
        clearInterval(delayChamCong);
      }
      if (wsReconnectTimerRef.current) {
        console.log("⏰ [CLEANUP] Clear WebSocket reconnect timer");
        clearTimeout(wsReconnectTimerRef.current);
      }
      if (socketRef.current) {
        console.log("🔌 [CLEANUP] Đóng kết nối WebSocket");
        socketRef.current.close();
      }
      // Disconnect SignalR Socket
      console.log("🔌 [CLEANUP] Ngắt kết nối SignalR Socket");
      disconnectSocket();
      // Disconnect face-server
      console.log("🔌 [CLEANUP] Ngắt kết nối face-server");
      faceServerService.disconnect();
      console.log("✅ [CLEANUP] Hoàn thành dọn dẹp");
    };
  }, []);

  // Preload video stream ngay khi face-server connected để tối ưu hiển thị
  useEffect(() => {
    if (connectionStatus.faceServer === "connected" && !videoReady) {
      console.log("📹 [VIDEO_PRELOAD] Bắt đầu preload video stream...");
      const videoFeedUrl = faceServerService.getVideoFeedUrl();

      // Tạo hidden img element để preload video stream (MJPEG)
      const preloadImg = document.createElement("img");
      preloadImg.src = videoFeedUrl;
      preloadImg.style.position = "absolute";
      preloadImg.style.width = "1px";
      preloadImg.style.height = "1px";
      preloadImg.style.opacity = "0";
      preloadImg.style.pointerEvents = "none";
      preloadImg.style.zIndex = "-1";

      // Với MJPEG stream, onload có thể không được gọi
      // Sử dụng onloadstart để detect khi stream bắt đầu
      let loadStartTimer = null;
      let errorRetryTimer = null;

      preloadImg.onloadstart = () => {
        console.log("📹 [VIDEO_PRELOAD] Video stream bắt đầu load...");
        // Coi như ready sau 500ms khi stream đã bắt đầu
        loadStartTimer = setTimeout(() => {
          console.log(
            "✅ [VIDEO_PRELOAD] Video stream đã sẵn sàng (warmup hoàn tất)"
          );
          setVideoReady(true);
        }, 500);
      };

      // Fallback: Coi như ready sau 1 giây nếu không có onloadstart
      const fallbackTimer = setTimeout(() => {
        if (!videoReady) {
          console.log(
            "✅ [VIDEO_PRELOAD] Video stream coi như sẵn sàng (fallback timer)"
          );
          setVideoReady(true);
        }
      }, 1000);

      preloadImg.onerror = (e) => {
        console.error("❌ [VIDEO_PRELOAD] Lỗi preload video stream:", e);
        // Clear timers
        if (loadStartTimer) clearTimeout(loadStartTimer);
        clearTimeout(fallbackTimer);

        // Retry sau 2 giây nếu lỗi
        errorRetryTimer = setTimeout(() => {
          if (
            connectionStatus.faceServer === "connected" &&
            !videoReady &&
            videoPreloadRef.current
          ) {
            console.log("🔄 [VIDEO_PRELOAD] Retry preload video stream...");
            videoPreloadRef.current.src = videoFeedUrl + "?t=" + Date.now(); // Thêm timestamp để bypass cache
          }
        }, 2000);
      };

      document.body.appendChild(preloadImg);
      videoPreloadRef.current = preloadImg;

      return () => {
        // Clear all timers
        if (loadStartTimer) clearTimeout(loadStartTimer);
        if (errorRetryTimer) clearTimeout(errorRetryTimer);
        clearTimeout(fallbackTimer);

        // Cleanup preload element
        if (
          videoPreloadRef.current &&
          document.body.contains(videoPreloadRef.current)
        ) {
          console.log("🧹 [VIDEO_PRELOAD] Cleanup preload element");
          document.body.removeChild(videoPreloadRef.current);
          videoPreloadRef.current = null;
        }
      };
    }
  }, [connectionStatus.faceServer, videoReady]);

  // Cleanup video preload khi component unmount
  useEffect(() => {
    return () => {
      if (
        videoPreloadRef.current &&
        document.body.contains(videoPreloadRef.current)
      ) {
        console.log("🧹 [VIDEO_PRELOAD] Cleanup preload element on unmount");
        document.body.removeChild(videoPreloadRef.current);
        videoPreloadRef.current = null;
      }
    };
  }, []);

  const getTotalCheckInOut = () => {
    console.log("📊 [STATS] Lấy thống kê check-in/check-out trong ngày...");
    checkinApi
      .TongHopNgay()
      .then((res) => {
        console.log("📥 [STATS] Response thống kê:", res);
        if (res && res.data && res.data.Status > 0) {
          const data = res.data.Data;
          console.log("✅ [STATS] Thống kê thành công:", {
            tongCheckIn: data.Tong,
            daVe: data.DaVe,
          });
          setTotalCheckinOut({
            checkIn: data.Tong,
            checkOut: data.DaVe,
          });
        } else {
          console.log("❌ [STATS] Lỗi lấy thống kê:", res?.data?.Message);
          message.destroy();
          message.warning(res?.data?.Message || "Lỗi khi lấy thống kê");
        }
      })
      .catch((err) => {
        console.log("❌ [STATS] Lỗi API thống kê:", err);
        message.destroy();
        message.warning(err.toString());
      });
  };

  const isJsonString = (str) => {
    try {
      const parsed = JSON.parse(str);
      return typeof parsed === "object" && parsed !== null;
    } catch (e) {
      return false;
    }
  };

  const handleConnectSocketScan = () => {
    console.log(
      `🔌 [SOCKET_CARD] Bắt đầu kết nối WebSocket đến port ${settings.socketPort}...`
    );
    setConnectionStatus((prev) => ({ ...prev, webSocket: "connecting" }));
    const socket = new WebSocket(`ws://localhost:${settings.socketPort}`);
    socketRef.current = socket;
    console.log("🔌 [SOCKET_CARD] WebSocket instance được tạo");

    socket.onopen = () => {
      console.log(
        `✅ [SOCKET_CARD] Kết nối WebSocket thành công đến port ${settings.socketPort}`
      );
      console.log(
        "📡 [SOCKET_CARD] Sẵn sàng nhận dữ liệu từ thiết bị quét thẻ CCCD"
      );
      setConnectionStatus((prev) => ({ ...prev, webSocket: "connected" }));
      wsReconnectAttemptsRef.current = 0; // Reset counter khi kết nối thành công
    };

    socketRef.current.onmessage = (event) => {
      console.log("📨 [SOCKET_CARD] Nhận message từ WebSocket:", event.data);
      const data = isJsonString(event.data) ? JSON.parse(event.data) : {};
      console.log("📨 [SOCKET_CARD] Dữ liệu đã parse:", data);

      if (data.EventName === "READ") {
        console.log("🔄 [SOCKET_CARD] Event READ - Bắt đầu đọc thẻ...");
        setLoadingDataScan(true);
        setStatusRes({
          message: "Đang đọc thẻ căn cước...",
          type: null,
          Score: null,
        });
      }

      if (data.NewState === "EMPTY") {
        console.log(
          "🗑️ [SOCKET_CARD] Event EMPTY - Thẻ đã được lấy ra khỏi thiết bị"
        );
        console.log("🔄 [SOCKET_CARD] Reset toàn bộ trạng thái...");
        setCardData({});
        currentRefCheckin.current = null;
        setStatusRes({
          message: settings.defaultMessages.waitingCard,
          type: TYPE.ERROR,
          Score: null,
        });
        setStateScan(null);
        // Dừng chụp ảnh khi thẻ đã lấy ra
        console.log("⏹️ [SOCKET_CARD] Dừng capture ảnh khuôn mặt");
        faceServerService.stopCapture();
        console.log("✅ [SOCKET_CARD] Đã reset xong, chờ thẻ mới");
      }

      if (data.EventName === "CARD_RESULT") {
        console.log("✅ [SOCKET_CARD] Event CARD_RESULT - Đọc thẻ thành công!");
        console.log("📋 [SOCKET_CARD] Thông tin thẻ CCCD:", {
          hoVaTen: data.PersonalInfo.personName,
          soCMND: data.PersonalInfo.idCode,
          ngaySinh: data.PersonalInfo.dateOfBirth,
          gioiTinh: data.PersonalInfo.gender,
          hasChipFace: !!data.ChipFace,
          hasResidencePlace: !!data.PersonalInfo.residencePlace,
        });

        setLoadingDataScan(false);
        const checkinAt = Date.now();
        console.log(
          `🕐 [SOCKET_CARD] Timestamp checkin: ${checkinAt} (${new Date(
            checkinAt
          ).toLocaleString()})`
        );

        const dataReaded = {
          HoVaTen: data.PersonalInfo.personName,
          GioiTinh: data.PersonalInfo.gender,
          SoCMND: data.PersonalInfo.idCode,
          LoaiGiayTo: "CCCD",
          HoKhau: data.PersonalInfo.residencePlace,
          imageChanDung: data.ChipFace,
          NgayCapCMND: data.PersonalInfo.issueDate,
          NgaySinh: data.PersonalInfo.dateOfBirth,
          checkinAt,
          LyDoGap: 1,
          FaceImg: "", // Reset ảnh chụp
        };

        console.log("📝 [SOCKET_CARD] Dữ liệu checkin đã chuẩn bị:", {
          hoVaTen: dataReaded.HoVaTen,
          soCMND: dataReaded.SoCMND,
          lyDoGap: dataReaded.LyDoGap,
        });

        setStatusRes({
          message: "Đã đọc thẻ thành công. Vui lòng nhìn vào camera",
          type: TYPE.SUCCESS,
          Score: null,
        });
        setStateScan(null);
        console.log("🔄 [SOCKET_CARD] Chuyển trạng thái: chờ chụp khuôn mặt");
        setCardData(dataReaded);
        currentRefCheckin.current = dataReaded;
        setFaceRetryCount(0); // Reset retry counter khi có thẻ mới

        // Kiểm tra connection status trước khi start capture
        // Kiểm tra trực tiếp từ service để tránh closure issue
        if (!faceServerService.isConnected) {
          console.log(
            "⚠️ [SOCKET_CARD] Face-server chưa kết nối, không thể chụp ảnh"
          );
          setStatusRes({
            message: "Face-server chưa sẵn sàng. Đang chờ kết nối...",
            type: TYPE.ERROR,
            Score: null,
          });
          return;
        }

        // Khởi động camera ngay lập tức để tối ưu trải nghiệm
        console.log(
          "📷 [SOCKET_CARD] Khởi động face-server capture ngay lập tức..."
        );
        // Kiểm tra trực tiếp từ service thay vì state (tránh closure issue)
        if (faceServerService.isConnected && currentRefCheckin.current) {
          console.log(
            "✅ [SOCKET_CARD] Face-server đã kết nối, gửi lệnh start_capture"
          );
          faceServerService.startCapture();
          console.log(
            "✅ [SOCKET_CARD] Đã gửi lệnh start_capture, chờ ảnh khuôn mặt"
          );
        } else {
          console.log(
            "⚠️ [SOCKET_CARD] Face-server chưa kết nối hoặc thẻ đã lấy ra:",
            {
              isConnected: faceServerService.isConnected,
              hasCard: !!currentRefCheckin.current,
            }
          );
        }
      }

      if (data.Status === "FAILURE") {
        console.log("❌ [SOCKET_CARD] Event FAILURE - Lỗi đọc thẻ CCCD");
        console.log("🔄 [SOCKET_CARD] Reset trạng thái do lỗi...");
        setLoadingDataScan(false);
        setStatusRes({
          message: settings.defaultMessages.cardError,
          type: TYPE.ERROR,
          Score: null,
        });
        setStateScan(null);
        console.log("✅ [SOCKET_CARD] Đã reset, chờ đọc thẻ lại");
      }
    };

    socketRef.current.onerror = (error) => {
      console.log("❌ [SOCKET_CARD] Lỗi WebSocket:", error);
      setLoadingDataScan(false);
      setConnectionStatus((prev) => ({ ...prev, webSocket: "error" }));
      setStatusRes({
        message:
          "Không thể kết nối đến thiết bị quét thẻ. Đang thử kết nối lại...",
        type: TYPE.ERROR,
        Score: null,
      });
    };

    socketRef.current.onclose = (event) => {
      console.log("🔌 [SOCKET_CARD] Kết nối WebSocket đã đóng");
      setLoadingDataScan(false);
      const reason = logEventErrorSocket(event);
      console.log(`🔍 [SOCKET_CARD] Lý do đóng kết nối: ${reason}`);

      // Chỉ reconnect nếu không phải normal closure (code 1000)
      if (event.code !== 1000) {
        setConnectionStatus((prev) => ({ ...prev, webSocket: "error" }));
        setStatusRes({
          message: "Mất kết nối đến thiết bị quét thẻ. Đang thử kết nối lại...",
          type: TYPE.ERROR,
          Score: null,
        });
        reconnectWebSocket();
      } else {
        setConnectionStatus((prev) => ({ ...prev, webSocket: "connecting" }));
      }
    };
  };

  const reconnectWebSocket = () => {
    if (wsReconnectAttemptsRef.current >= settings.socketReconnectAttempts) {
      console.log("❌ [SOCKET_CARD] Đã thử reconnect tối đa, dừng lại");
      setStatusRes({
        message:
          "Không thể kết nối đến thiết bị quét thẻ. Vui lòng kiểm tra lại thiết bị.",
        type: TYPE.ERROR,
        Score: null,
      });
      return;
    }

    wsReconnectAttemptsRef.current += 1;
    const delay = Math.min(
      1000 * Math.pow(2, wsReconnectAttemptsRef.current - 1),
      16000
    ); // Exponential backoff, max 16s
    console.log(
      `🔄 [SOCKET_CARD] Thử reconnect lần ${wsReconnectAttemptsRef.current}/${settings.socketReconnectAttempts} sau ${delay}ms...`
    );

    wsReconnectTimerRef.current = setTimeout(() => {
      handleConnectSocketScan();
    }, delay);
  };

  const CheckIn = (currentCheckin, score) => {
    console.log("📝 [CHECKIN_API] Bắt đầu xử lý check-in...");
    console.log("👤 [CHECKIN_API] Thông tin check-in:", {
      hoVaTen: currentCheckin.HoVaTen,
      soCMND: currentCheckin.SoCMND,
      lyDoGap: currentCheckin.LyDoGap,
      score: score,
      checkinAt: new Date(currentCheckin.checkinAt).toLocaleString(),
    });

    const param = { ...currentCheckin };
    console.log("🔄 [CHECKIN_API] Chuyển đổi định dạng ngày tháng...");

    param.NgaySinh =
      param.NgaySinh !== ""
        ? moment(param.NgaySinh, "DD/MM/YYYY").format("YYYY-MM-DD")
        : "";
    param.NgayCapCMND =
      param.NgayCapCMND !== "" && param.NgayCapCMND
        ? moment(param.NgayCapCMND, "DD/MM/YYYY").format("YYYY-MM-DD")
        : "";
    param.AnhChanDungBase64 = param.imageChanDung;

    console.log("📅 [CHECKIN_API] Ngày đã chuyển đổi:", {
      ngaySinh: param.NgaySinh,
      ngayCapCMND: param.NgayCapCMND,
    });

    console.log(`🔍 [CHECKIN_API] LyDoGap: ${param.LyDoGap}`);
    delete param.GioVao;

    if (param.LyDoGap === undefined) {
      console.log("❌ [CHECKIN_API] Thiếu lý do vào cơ quan");
      message.destroy();
      message.warning("Chưa chọn lý do vào cơ quan");
      return;
    } else {
      if (param.LyDoGap === 2) {
        console.log("🔍 [CHECKIN_API] LyDoGap = 2, kiểm tra đối tượng gặp...");
        if (param.GapCanBo === undefined) {
          console.log("❌ [CHECKIN_API] Thiếu đối tượng gặp");
          message.destroy();
          message.warning("Chưa chọn đối tượng gặp");
          return;
        } else {
          console.log(
            "✅ [CHECKIN_API] Có thông tin đối tượng gặp:",
            param.GapCanBo
          );
          const arr = param.GapCanBo.split("_");
          param.GapCanBo = arr[0];
          param.DonViCaNhan = arr[1];
          console.log("📝 [CHECKIN_API] Đã parse GapCanBo:", {
            gapCanBo: param.GapCanBo,
            donViCaNhan: param.DonViCaNhan,
          });
        }
      } else {
        console.log("ℹ️ [CHECKIN_API] LyDoGap != 2, set GapCanBo = 0");
        param.GapCanBo = 0;
        param.DonViCaNhan = 0;
      }
    }

    console.log("🌐 [CHECKIN_API] Gọi API Checkinv4...");
    console.log("📤 [CHECKIN_API] Parameters gửi lên:", {
      hoVaTen: param.HoVaTen,
      soCMND: param.SoCMND,
      lyDoGap: param.LyDoGap,
      gapCanBo: param.GapCanBo,
      donViCaNhan: param.DonViCaNhan,
      ngaySinh: param.NgaySinh,
      ngayCapCMND: param.NgayCapCMND,
      hasAnhChanDung: !!param.AnhChanDungBase64,
      score: score,
    });

    checkinApi
      .Checkinv4(param)
      .then((response) => {
        console.log("📥 [CHECKIN_API] Response từ API Checkinv4:", response);
        console.log(
          "📊 [CHECKIN_API] Status:",
          response?.data?.Status,
          "Message:",
          response?.data?.Message
        );

        if (response && response.data && response.data.Status > 0) {
          console.log("✅ [CHECKIN_API] CHECK-IN THÀNH CÔNG!");
          console.log(
            "🎉 [CHECKIN_API] Người dùng đã được check-in thành công"
          );

          setLoadingDataScan(false);
          setStatusRes({
            message: settings.defaultMessages.checkinSuccess,
            type: TYPE.SUCCESS,
            Score: score,
          });
          refCallingApi.current = false;
          setIsCallingApi(false);

          console.log("📊 [CHECKIN_API] Cập nhật thống kê và danh sách...");
          getTotalCheckInOut();

          // Refresh danh sách check-in từ API
          fetchCheckinList(
            {
              PageSize: 10,
              PageNumber: 1,
            },
            true
          );

          // Dọn dẹp: Reset toàn bộ state sau khi check-in thành công
          console.log(
            `⏳ [CHECKIN_API] Chờ ${settings.successMessageDelay}ms trước khi reset...`
          );
          setTimeout(() => {
            resetAllState();
          }, settings.successMessageDelay); // Sau khi hiển thị thông báo thành công
        } else {
          console.log("❌ [CHECKIN_API] CHECK-IN THẤT BẠI!");
          console.log(
            "📝 [CHECKIN_API] Lỗi:",
            response?.data?.Message || "Lỗi không xác định"
          );

          refCallingApi.current = false;
          setIsCallingApi(false);
          setLoadingDataScan(false);
          setStatusRes({
            message: response?.data?.Message || "Lỗi khi check-in",
            type: TYPE.ERROR,
            Score: score,
          });

          // Reset toàn bộ dữ liệu khi check-in thất bại để chuẩn bị cho lần mới
          console.log("🧹 [CHECKIN_API] Reset trạng thái sau thất bại...");
          setTimeout(() => {
            resetAllState();
          }, settings.errorMessageDelay); // Hiển thị lỗi trong 5 giây rồi reset
        }
      })
      .catch((error) => {
        console.log("❌ [CHECKIN_API] LỖI API Checkinv4:", error);
        console.log("🔧 [CHECKIN_API] Kiểm tra kết nối đến API server");
        setLoadingDataScan(false);
        refCallingApi.current = false;
        setIsCallingApi(false);

        // Parse error message
        let errorMessage = "Lỗi khi check-in. Vui lòng thử lại.";
        if (
          error.response &&
          error.response.data &&
          error.response.data.Message
        ) {
          errorMessage = error.response.data.Message;
        } else if (error.message) {
          errorMessage = error.message;
        } else if (error.toString) {
          errorMessage = error.toString();
        }

        setStatusRes({
          message: errorMessage,
          type: TYPE.ERROR,
          Score: score,
        });

        // Reset state sau khi hiển thị lỗi
        setTimeout(() => {
          resetAllState();
        }, settings.errorMessageDelay);
      });
  };

  const resetAllState = () => {
    console.log("🧹 [RESET] Reset toàn bộ state về trạng thái ban đầu...");
    setCardData({});
    currentRefCheckin.current = null;
    setStatusRes({
      message: settings.defaultMessages.waitingCard,
      type: TYPE.ERROR,
      Score: null,
    });
    setStateScan(0);
    setLoadingDataScan(false);
    setdelayCC(0);
    setFaceRetryCount(0);
    setFaceStatus({
      status: "idle",
      message: settings.defaultMessages.waitingFaceServer,
    });
    refCallingApi.current = false;
    setIsCallingApi(false);
    faceServerService.stopCapture();
    console.log("✅ [RESET] Đã reset xong, sẵn sàng cho lần tiếp theo");
  };

  const logEventErrorSocket = (event) => {
    let reason = "";
    if (event.code === 1000) reason = "Normal closure";
    else if (event.code === 1001) reason = 'An endpoint is "going away"';
    else if (event.code === 1002)
      reason =
        "An endpoint is terminating the connection due to a protocol error";
    else if (event.code === 1006)
      reason = "The connection was closed abnormally";
    else reason = `Unknown reason (code: ${event.code})`;
    console.log(`🔌 [SOCKET_ERROR] WebSocket đóng kết nối: ${reason}`);
    return reason;
  };

  const handleRetryDelay = () => {
    console.log("⏳ [RETRY] Bắt đầu delay retry cho face detection...");
    console.log("🔄 [RETRY] Set delay counter = 1, sẽ reset sau 5 giây");
    setdelayCC(1);
    setTimeout(() => {
      console.log("✅ [RETRY] Reset delay counter về 0, cho phép retry");
      setdelayCC(0);
    }, 5000);
  };

  const handleCompareFace = async (img, currentCheckin) => {
    console.log("🔍 [FACE_COMPARE] Bắt đầu so sánh khuôn mặt...");
    console.log("👤 [FACE_COMPARE] Thông tin người dùng:", {
      hoVaTen: currentCheckin.HoVaTen,
      soCMND: currentCheckin.SoCMND,
      hasAnhCCCD: !!currentCheckin.imageChanDung,
      hasAnhChanDung: !!img,
    });

    // Kiểm tra thẻ còn trên thiết bị
    if (!currentRefCheckin.current || !currentRefCheckin.current.SoCMND) {
      console.log("⚠️ [FACE_COMPARE] Thẻ đã được lấy ra, bỏ qua so sánh");
      return;
    }

    setLoadingDataScan(true);
    setStatusRes({
      message: "Đang xác thực thông tin",
      type: null,
      Score: null,
    });
    setCardData({ ...currentRefCheckin.current, FaceImg: img });
    refCallingApi.current = true;
    setIsCallingApi(true);

    console.log(
      `🌐 [FACE_COMPARE] Gọi API CompareFace đến port ${settings.socketAPIPort}...`
    );
    const compareParams = {
      AnhCCCD: currentCheckin.imageChanDung,
      AnhChanDung: img,
    };
    console.log("📤 [FACE_COMPARE] Parameters:", {
      anhCCCDLength: compareParams.AnhCCCD?.length || 0,
      anhChanDungLength: compareParams.AnhChanDung?.length || 0,
    });

    checkinApi
      .CompareFace(compareParams)
      .then((res) => {
        console.log("📥 [FACE_COMPARE] Response từ API CompareFace:", res);
        console.log("🔍 [FACE_COMPARE] Debug response structure:");
        console.log("- res exists:", !!res);
        console.log("- res.data exists:", !!res?.data);
        console.log("- res.data.Score:", res?.data?.Score);
        console.log("- res.data.Score type:", typeof res?.data?.Score);
        console.log("- Full res.data:", JSON.stringify(res?.data, null, 2));

        const score = res?.data?.Score;
        const scoreNum = Number(score); // Convert to number just in case
        console.log(
          `🎯 [FACE_COMPARE] Điểm số so khớp: ${score} (type: ${typeof score})`
        );
        console.log(
          `🔢 [FACE_COMPARE] Score as number: ${scoreNum} (type: ${typeof scoreNum})`
        );
        console.log(
          `📊 [FACE_COMPARE] So sánh: ${scoreNum} > ${scoreCompareFace} = ${
            scoreNum > scoreCompareFace
          }`
        );

        // Use scoreNum for comparison instead of score
        if (res && res.data && scoreNum > scoreCompareFace) {
          console.log("✅ [FACE_COMPARE] So khớp khuôn mặt THÀNH CÔNG!");
          console.log("🔄 [FACE_COMPARE] Chuyển sang xử lý check-in...");
          setStateScan(STATE_SCAN.SUCCESS);
          setFaceRetryCount(0); // Reset retry counter khi thành công
          // Set status thành công ngay lập tức để hiển thị CSS success
          setStatusRes({
            message: "Khuôn mặt khớp. Đang xử lý check-in...",
            type: TYPE.SUCCESS,
            Score: scoreNum,
          });
          // ⭐ NEW: Dispatch captureSuccessAck để reset isRetaking flag
          dispatch(captureSuccessAck());
          CheckIn(currentCheckin, scoreNum);
          setLoadingDataScan(false);
        } else {
          setLoadingDataScan(false);
          console.log("❌ [FACE_COMPARE] So khớp khuôn mặt THẤT BẠI");
          console.log(
            `📊 [FACE_COMPARE] Điểm số quá thấp: ${scoreNum} <= ${scoreCompareFace}`
          );

          // Kiểm tra số lần retry
          const newRetryCount = faceRetryCount + 1;
          setFaceRetryCount(newRetryCount);

          if (newRetryCount >= settings.maxFaceRetryCount) {
            console.log(
              `❌ [FACE_COMPARE] Đã retry ${newRetryCount} lần, dừng lại`
            );
            setStatusRes({
              message: `Khuôn mặt không khớp sau ${settings.maxFaceRetryCount} lần thử. Vui lòng quét lại thẻ.`,
              type: TYPE.ERROR,
              Score: scoreNum,
            });
            refCallingApi.current = false;
            setIsCallingApi(false);
            // Reset sau 5 giây
            setTimeout(() => {
              resetAllState();
            }, settings.errorMessageDelay);
            return;
          }

          handleRetryDelay();
          setTimeout(() => {
            // Kiểm tra thẻ còn trên thiết bị trước khi retry
            if (
              !currentRefCheckin.current ||
              !currentRefCheckin.current.SoCMND
            ) {
              console.log("⚠️ [FACE_COMPARE] Thẻ đã được lấy ra, dừng retry");
              resetAllState();
              return;
            }

            console.log("🔄 [FACE_COMPARE] Reset ảnh và trạng thái...");
            setCardData({ ...currentRefCheckin.current, FaceImg: "" });
            setStateScan(STATE_SCAN.ERROR);

            refCallingApi.current = false;
            setIsCallingApi(false);
            setStatusRes({
              message: `Khuôn mặt không khớp. Đang thử lại lần ${newRetryCount}/${settings.maxFaceRetryCount}...`,
              type: TYPE.ERROR,
              Score: scoreNum,
            });
            setLoadingCheckIn(false);
            // Cho phép chụp lại sau khi thất bại
            console.log(
              `⏳ [FACE_COMPARE] Chờ ${settings.retryCaptureDelay}ms trước khi chụp lại...`
            );
            setTimeout(() => {
              // Kiểm tra lại trước khi start capture
              if (
                currentRefCheckin.current &&
                currentRefCheckin.current.SoCMND &&
                faceServerService.isConnected
              ) {
                console.log(
                  "📷 [FACE_COMPARE] Khởi động capture lại sau thất bại"
                );
                faceServerService.startCapture();
              }
            }, settings.retryCaptureDelay);
          }, settings.compareFaceDelay);
        }
      })
      .catch((err) => {
        console.log("❌ [FACE_COMPARE] Lỗi API CompareFace:", err);
        setLoadingDataScan(false);
        refCallingApi.current = false;
        setIsCallingApi(false);

        // Kiểm tra thẻ còn trên thiết bị
        if (!currentRefCheckin.current || !currentRefCheckin.current.SoCMND) {
          console.log("⚠️ [FACE_COMPARE] Thẻ đã được lấy ra, dừng retry");
          resetAllState();
          return;
        }

        setStatusRes({
          message: "Lỗi khi so sánh khuôn mặt. Vui lòng thử lại.",
          type: TYPE.ERROR,
          Score: null,
        });

        // Cho phép chụp lại sau khi lỗi (chỉ 1 lần)
        console.log(
          `⏳ [FACE_COMPARE] Chờ ${settings.retryCaptureDelay}ms trước khi chụp lại...`
        );
        setTimeout(() => {
          // Kiểm tra lại trước khi start capture
          if (
            currentRefCheckin.current &&
            currentRefCheckin.current.SoCMND &&
            faceServerService.isConnected
          ) {
            console.log("📷 [FACE_COMPARE] Khởi động capture lại sau lỗi");
            faceServerService.startCapture();
          } else {
            resetAllState();
          }
        }, settings.retryCaptureDelay);
      });
  };

  // Video stream từ face-server
  const videoFeedUrl = faceServerService.getVideoFeedUrl();

  // Logic hiển thị:
  // 1. Mặc định: Không hiển thị gì (chưa có dữ liệu thẻ)
  // 2. Có dữ liệu thẻ: Hiển thị VideoStream ngay lập tức (đã được preload sẵn)
  // 3. Có ảnh chụp: Chỉ CapturedImage (ẩn VideoStream)
  // 4. Có ảnh chụp và thành công: CapturedImage có CSS success
  // 5. Có ảnh chụp nhưng thất bại: Quay lại chỉ VideoStream (FaceImg đã được reset)

  const hasCardData = !!cardData.imageChanDung;
  const hasCapturedImage = !!cardData.FaceImg;

  // Ưu tiên SUCCESS trước, sau đó mới đến ERROR
  const isSuccess = statusRes.type === TYPE.SUCCESS && hasCapturedImage;
  const isError =
    !isSuccess &&
    statusRes.type === TYPE.ERROR &&
    hasCapturedImage &&
    statusRes.Score !== null;

  // Debug log
  if (hasCapturedImage) {
    console.log("🔍 Debug CapturedImage:", {
      hasCapturedImage,
      statusType: statusRes.type,
      TYPE_SUCCESS: TYPE.SUCCESS,
      TYPE_ERROR: TYPE.ERROR,
      isSuccess,
      isError,
      score: statusRes.Score,
      message: statusRes.message,
    });
  }
  // Hiển thị VideoStream ngay khi có dữ liệu thẻ và chưa có ảnh chụp
  // Video đã được preload sẵn khi face-server connected, nên sẽ hiển thị ngay lập tức
  const shouldShowVideo = hasCardData && !hasCapturedImage;

  // Log video ready status khi cần hiển thị video
  if (shouldShowVideo && !videoReady) {
    console.log("⏳ [VIDEO] Video stream chưa sẵn sàng, đang chờ preload...");
  } else if (shouldShowVideo && videoReady) {
    console.log("✅ [VIDEO] Video stream đã sẵn sàng, hiển thị ngay lập tức");
  }

  const COLOR_SUCCESS = "#fff";
  const COLOR_ERROR = "#fff";

  return (
    <div className="maincontrainer">
      <MainWrapper>
        <div className="left-panel">
          <div className="left-panel__top">
            {loadingDataScan && (
              <div className="spin-container">
                <Spin size="large" />
              </div>
            )}

            <div className="greeting-title" style={{ color: COLOR_SUCCESS }}>
              Xin chào quý khách
            </div>

            <div className="greeting-body">
              <div className="empty"></div>

              <div className="face-wrapper">
                {!shouldShowVideo && !hasCapturedImage && (
                  <div style={{ marginBottom: "50px" }}>
                    <img
                      src={anhbg}
                      alt="ảnh căn cước"
                      style={{
                        transform: "rotate(180deg)",
                        marginBottom: "10px",
                      }}
                    />
                  </div>
                )}
                {/* Module: Video hoặc Ảnh chụp */}
                {shouldShowVideo ? (
                  // Hiển thị VideoStream khi có dữ liệu thẻ nhưng chưa có ảnh chụp
                  <div
                    style={{
                      width: "100%",
                      display: "flex",
                      justifyContent: "center",
                    }}
                  >
                    <VideoStream
                      videoUrl={videoFeedUrl}
                      faceStatus={faceStatus}
                      width={settings.cameraWidth}
                      height={settings.cameraHeight}
                    />
                  </div>
                ) : hasCapturedImage ? (
                  // Hiển thị CapturedImage khi đã có ảnh chụp (với CSS success/error)
                  <CapturedImage
                    imageSrc={cardData.FaceImg || displayVisitor.faceImage}
                    size={settings.avatarSize}
                    isSuccess={isSuccess}
                    isError={isError}
                  />
                ) : null}
              </div>
            </div>

            {/* Thông báo status - Luôn dùng relative để nằm trong flow, không chồng lên */}
            <div className="status-message-container">
              {!shouldShowVideo ? (
                <StatusMessage
                  message={statusRes.message}
                  type={
                    statusRes.type === TYPE.SUCCESS
                      ? "SUCCESS"
                      : statusRes.type === TYPE.ERROR
                      ? "ERROR"
                      : null
                  }
                  colorSuccess={COLOR_SUCCESS}
                  colorError={COLOR_ERROR}
                />
              ) : (
                <StatusMessage2
                  message={faceStatus.message}
                  type={faceStatus.status}
                />
              )}
            </div>

            {/* Module 5: Thông tin user */}
            <div className="user-info-container">
              <UserInfo
                hoVaTen={cardData.HoVaTen}
                soCMND={cardData.SoCMND}
                checkinAt={cardData.checkinAt}
                gender={cardData.GioiTinh}
              />
            </div>
          </div>
        </div>

        <CheckinList
          listCheckin={checkinList}
          loading={loadingCheckIn}
          checkIn={totalCheckInOut.checkIn}
        />
      </MainWrapper>
      {serverVisitor && <WelcomeScreen visitor={serverVisitor} />}
    </div>
  );
}
