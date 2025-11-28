import React, { useEffect, useRef, useState } from "react";
import { Modal, Button, message } from "antd";
import settings from "../../config/settings";
import "./manual-capture-modal.css";

const ManualCaptureModal = ({ visible, onClose, onCaptureSuccess }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [isCounting, setIsCounting] = useState(false);
  const [countdown, setCountdown] = useState(3);

  // Start camera
  useEffect(() => {
    if (visible) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [visible]);

  const startCamera = async () => {
    try {
      const userStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = userStream;
        setStream(userStream);
      }
    } catch (error) {
      console.error("❌ Camera error:", error);
      message.error("Không thể truy cập camera. Vui lòng kiểm tra quyền!");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) {
      return;
    }

    setIsCounting(true);
    setCountdown(3);

    // Countdown
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          performCapture();
          setIsCounting(false);
          return 3;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const performCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && canvas) {
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert to base64
      const imageBase64 = canvas.toDataURL("image/jpeg", 0.85);
      
      console.log("📸 Image captured:", imageBase64.substring(0, 50) + "...");
      onCaptureSuccess(imageBase64);
      
      // Close modal after capture
      setTimeout(() => {
        onClose();
      }, 500);
    }
  };

  return (
    <Modal
      title="🎥 Chụp Ảnh Khuôn Mặt"
      visible={visible}
      onCancel={onClose}
      footer={[
        <Button key="cancel" onClick={onClose}>
          Đóng
        </Button>,
        <Button
          key="capture"
          type="primary"
          onClick={handleCapture}
          loading={isCounting}
        >
          {isCounting ? `📷 Chụp (${countdown})` : "📷 Chụp Ảnh"}
        </Button>,
      ]}
      width={800}
      className="manual-capture-modal"
    >
      <div className="capture-modal-content">
        {/* Using video stream from face-server */}
        <div className="camera-feed-wrapper">
          <img
            src={`${settings.faceServerUrl}/video_feed`}
            alt="Camera from face-server"
            className="camera-feed"
          />
          <div className="capture-status">
            {isCounting && (
              <div className="countdown-badge">{countdown}</div>
            )}
          </div>
        </div>

        {/* Hidden canvas for local capture (alternative) */}
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          style={{ display: "none" }}
        />
        <video
          ref={videoRef}
          width={640}
          height={480}
          autoPlay
          playsInline
          style={{ display: "none" }}
        />

        <p className="capture-instruction">
          ✅ Hướng mặt về phía camera và nhấn "📷 Chụp Ảnh"
        </p>
      </div>
    </Modal>
  );
};

export default ManualCaptureModal;
