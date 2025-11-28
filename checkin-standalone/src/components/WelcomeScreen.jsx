import React, { useEffect, useState } from "react";

// CSS Animations
const styles = `
  @keyframes fadeInScale {
    from {
      opacity: 0;
      transform: scale(0.8);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes zoomIn {
    from {
      opacity: 0;
      transform: scale(0);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.7;
    }
  }

  .welcome-screen-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    animation: fadeInScale 0.5s ease-out;
  }

  .welcome-screen-container {
    background: white;
    border-radius: 16px;
    padding: 40px;
    max-width: 500px;
    width: 90%;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    animation: fadeInScale 0.6s ease-out;
  }

  .welcome-avatar-wrapper {
    text-align: center;
    margin-bottom: 30px;
    animation: zoomIn 0.7s ease-out 0.2s both;
  }

  .welcome-avatar {
    width: 100px;
    height: 100px;
    border-radius: 50%;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 40px;
    font-weight: bold;
    margin: 0 auto;
    box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
    overflow: hidden;
  }

  .welcome-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .welcome-title {
    font-size: 24px;
    font-weight: bold;
    color: #333;
    margin-top: 20px;
    animation: fadeInUp 0.6s ease-out 0.4s both;
  }

  .welcome-subtitle {
    font-size: 16px;
    color: #666;
    margin-top: 8px;
    animation: fadeInUp 0.6s ease-out 0.5s both;
  }

  .welcome-info-cards {
    margin-top: 30px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 15px;
    animation: fadeInUp 0.6s ease-out 0.6s both;
  }

  .info-card {
    background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
    border-radius: 12px;
    padding: 16px;
    text-align: center;
  }

  .info-card-label {
    font-size: 12px;
    color: #666;
    text-transform: uppercase;
    font-weight: 600;
    margin-bottom: 8px;
  }

  .info-card-value {
    font-size: 14px;
    font-weight: bold;
    color: #333;
    word-break: break-all;
  }

  .welcome-organization {
    margin-top: 25px;
    padding: 16px;
    background: #f0f4ff;
    border-left: 4px solid #667eea;
    border-radius: 8px;
    animation: fadeInUp 0.6s ease-out 0.7s both;
  }

  .org-label {
    font-size: 11px;
    color: #999;
    text-transform: uppercase;
    font-weight: 600;
    margin-bottom: 6px;
  }

  .org-value {
    font-size: 14px;
    font-weight: 600;
    color: #667eea;
  }

  .welcome-status {
    text-align: center;
    margin-top: 25px;
    animation: fadeInUp 0.6s ease-out 0.8s both;
  }

  .status-icon {
    font-size: 32px;
    margin-bottom: 10px;
    animation: pulse 1.5s ease-in-out infinite;
  }

  .status-text {
    font-size: 14px;
    color: #27ae60;
    font-weight: 600;
  }

  /* Standby Mode Styles */
  .welcome-standby {
    position: fixed;
    bottom: 30px;
    right: 30px;
    background: white;
    border-radius: 16px;
    padding: 20px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
    min-width: 250px;
    animation: fadeInUp 0.5s ease-out;
    z-index: 100;
  }

  .standby-title {
    font-size: 12px;
    color: #999;
    text-transform: uppercase;
    font-weight: 600;
    margin-bottom: 12px;
  }

  .standby-clock {
    font-size: 36px;
    font-weight: bold;
    color: #333;
    text-align: center;
    font-family: "Courier New", monospace;
    letter-spacing: 2px;
  }

  .standby-ampm {
    font-size: 14px;
    color: #666;
    text-align: center;
    margin-top: 8px;
    font-weight: 500;
  }
`;

/**
 * WelcomeScreen - Hiển thị thông tin người check-in thành công
 * Tự động ẩn sau 3 giây
 * Props:
 *   - visitor: Object chứa thông tin khách {fullName, cccd, organization, faceImage, checkInTime}
 */
const WelcomeScreen = ({ visitor }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isVisible, setIsVisible] = useState(true);

  // ⭐ Tự động ẩn sau 3 giây
  useEffect(() => {
    console.log("⏳ [WELCOME] Auto-hide timer started (3 seconds)");
    const hideTimer = setTimeout(() => {
      console.log("✅ [WELCOME] 3 seconds passed, hiding welcome screen");
      setIsVisible(false);
    }, 3000); // 3 giây

    return () => {
      clearTimeout(hideTimer);
      console.log("🧹 [WELCOME] Timer cleared");
    };
  }, []);

  // Update clock mỗi giây
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // ⭐ Kiểm tra visible SAU tất cả hooks
  if (!isVisible) {
    return null;
  }

  // Format time
  const formatTime = (date) => {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
  };

  const formatAMPM = (date) => {
    const hours = date.getHours();
    const ampm = hours >= 12 ? "PM" : "AM";
    return ampm;
  };

  const formatCheckInTime = (date) => {
    if (!date) return "--:--";
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
  };
  // Chế độ Visitor - Hiển thị info người check-in
  return (
    <>
      <style>{styles}</style>
      <div className="welcome-screen-overlay">
        <div className="welcome-screen-container">
          {/* Avatar */}
          <div className="welcome-avatar-wrapper">
            <div className="welcome-avatar">
              {visitor.faceImage ? (
                <img src={visitor.faceImage} alt={visitor.fullName} />
              ) : (
                visitor.fullName.charAt(0).toUpperCase()
              )}
            </div>
          </div>

          {/* Tên và trạng thái */}
          <div className="welcome-title">{visitor.fullName}</div>
          <div className="welcome-subtitle">✅ Check-in thành công</div>

          {/* Thông tin chi tiết */}
          <div className="welcome-info-cards">
            {visitor.cccd && (
              <div className="info-card">
                <div className="info-card-label">CCCD</div>
                <div className="info-card-value">{visitor.cccd}</div>
              </div>
            )}

            <div className="info-card">
              <div className="info-card-label">Giờ Check-in</div>
              <div className="info-card-value">
                {formatCheckInTime(visitor.checkInTime)}
              </div>
            </div>
          </div>

          {/* Tổ chức */}
          {visitor.organization && (
            <div className="welcome-organization">
              <div className="org-label">Tổ chức / Công ty</div>
              <div className="org-value">{visitor.organization}</div>
            </div>
          )}

          {/* Trạng thái */}
          <div className="welcome-status">
            <div className="status-icon">🎉</div>
            <div className="status-text">Chào mừng bạn</div>
          </div>
        </div>
      </div>
    </>
  );
};

export default WelcomeScreen;
