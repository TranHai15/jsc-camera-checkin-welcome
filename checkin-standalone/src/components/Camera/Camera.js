import React, { useEffect, useState, useRef } from "react";
import { Spin } from "antd";
import styled from "styled-components";
import settings from "../../config/settings";

const CameraWrapper = styled.div`
  position: relative;
  width: ${(props) => props.width || "100%"};
  height: ${(props) => props.height || "auto"};
  background: #000;
  border-radius: 8px;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const StatusOverlay = styled.div`
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  padding: 8px 12px;
  font-size: 12px;
  text-align: center;
`;

const FaceStatusMessage = styled.div`
  color: ${(props) => {
    switch (props.status) {
      case "ready":
        return "#4ade80";
      case "error":
        return "#ef4444";
      case "adjusting":
        return "#fbbf24";
      case "capturing":
        return "#60a5fa";
      default:
        return "#9ca3af";
    }
  }};
  font-weight: bold;
`;

/**
 * Camera Component - Dùng chung cho FE1 cả 2 mode (card/manual)
 *
 * Props:
 * - videoUrl: URL stream video từ Python
 * - mode: "card" hoặc "manual"
 * - faceStatus: {status: string, message: string}
 * - width: CSS width
 * - height: CSS height
 * - showStatus: boolean (default: true)
 * - isLoading: boolean (khi camera đang warmup)
 */
const Camera = ({
  videoUrl,
  mode = "card",
  faceStatus = {},
  width = "100%",
  height = "auto",
  showStatus = true,
  isLoading = false,
}) => {
  const [imageKey, setImageKey] = useState(0);
  const imgRef = useRef(null);

  // Refresh ảnh định kỳ để có video stream effect
  useEffect(() => {
    if (!videoUrl) return;

    const interval = setInterval(() => {
      // Force reload image với timestamp cache buster
      setImageKey((prev) => prev + 1);
    }, 100); // Khoảng 10 FPS

    return () => clearInterval(interval);
  }, [videoUrl]);

  return (
    <CameraWrapper width={width} height={height}>
      {isLoading ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
          }}
        >
          <Spin size="large" tip="Đang khởi động camera..." />
        </div>
      ) : (
        <>
          <img
            ref={imgRef}
            src={`${videoUrl}?t=${imageKey}`}
            alt="Video Stream"
            onError={() => {
              console.warn("⚠️ Lỗi tải video stream");
            }}
          />

          {showStatus && (
            <StatusOverlay>
              <FaceStatusMessage status={faceStatus.status}>
                {faceStatus.message || "Chờ..."}
              </FaceStatusMessage>
              <div
                style={{ fontSize: "10px", color: "#ccc", marginTop: "4px" }}
              >
                {mode === "manual" ? "Manual Mode" : "Card Mode"}
              </div>
            </StatusOverlay>
          )}
        </>
      )}
    </CameraWrapper>
  );
};

export default Camera;
