# camera_service.py
import cv2
import numpy as np
import time
import logging
from config import FRAME_WIDTH, FRAME_HEIGHT, CAMERA_INDEX, USE_WEBCAM, RTSP_URL

# Setup logging
logger = logging.getLogger(__name__)


class CameraStream:
    def __init__(self, max_reconnect_attempts=5, reconnect_delay=3):
        """
        Khởi tạo CameraStream - hỗ trợ Webcam + RTSP Camera IP
        
        Args:
            max_reconnect_attempts: Số lần thử reconnect tối đa
            reconnect_delay: Thời gian chờ giữa các lần reconnect (giây)
        """
        self.max_reconnect_attempts = max_reconnect_attempts
        self.reconnect_delay = reconnect_delay
        self.client = None
        self.reconnect_count = 0
        self.last_frame_time = 0
        self.frame_timeout = 5.0  # Timeout nếu không nhận được frame trong 5s
        self.use_webcam = USE_WEBCAM
        self.camera_index = CAMERA_INDEX if USE_WEBCAM else 0
        self.rtsp_url = RTSP_URL
        
        if self.use_webcam:
            logger.info(f"📷 [CAMERA] Sử dụng Webcam (index={self.camera_index})")
        else:
            logger.info(f"📷 [CAMERA] Sử dụng Camera IP RTSP: {self.rtsp_url}")
        
        self._connect()

    def _connect(self):
        """Kết nối đến camera (Webcam hoặc RTSP IP)"""
        try:
            # Đóng connection cũ nếu có
            if self.client is not None:
                try:
                    self.client.release()
                    logger.info("🔄 [CAMERA] Đã release connection cũ")
                except Exception as e:
                    logger.warning(f"⚠️ [CAMERA] Lỗi khi đóng connection cũ: {e}")
            
            if self.use_webcam:
                # ===== WEBCAM =====
                logger.info(f"🔌 [CAMERA] Đang kết nối Webcam (index={self.camera_index})...")
                self.client = cv2.VideoCapture(self.camera_index)
            else:
                # ===== RTSP CAMERA IP =====
                logger.info(f"🔌 [CAMERA] Đang kết nối RTSP: {self.rtsp_url}...")
                
                # ⭐ Thiết lập OpenCV để kết nối RTSP tốt hơn
                self.client = cv2.VideoCapture(self.rtsp_url)
                
                # Set buffer size để tránh delay
                self.client.set(cv2.CAP_PROP_BUFFERSIZE, 1)
            
            # Kiểm tra mở thành công
            if not self.client.isOpened():
                camera_type = "Webcam" if self.use_webcam else "RTSP"
                logger.error(f"❌ [CAMERA] Không thể mở {camera_type}!")
                self.client = None
                return False
            
            # Thiết lập độ phân giải
            self.client.set(cv2.CAP_PROP_FRAME_WIDTH, FRAME_WIDTH)
            self.client.set(cv2.CAP_PROP_FRAME_HEIGHT, FRAME_HEIGHT)
            self.client.set(cv2.CAP_PROP_FPS, 30)
            
            # Kiểm tra lại để chắc chắn
            test_ret, test_frame = self.client.read()
            if not test_ret or test_frame is None:
                camera_type = "Webcam" if self.use_webcam else "RTSP"
                logger.error(f"❌ [CAMERA] {camera_type} mở nhưng không thể đọc frame!")
                self.client.release()
                self.client = None
                return False
            
            camera_type = "Webcam" if self.use_webcam else "RTSP"
            logger.info(f"✅ [CAMERA] Kết nối {camera_type} thành công!")
            self.reconnect_count = 0
            self.last_frame_time = time.time()
            return True
                    
        except Exception as e:
            logger.error(f"❌ [CAMERA] Lỗi khởi tạo camera: {e}", exc_info=True)
            self.client = None
            return False

    def _try_reconnect(self):
        """Thử reconnect nếu connection bị mất"""
        if self.reconnect_count >= self.max_reconnect_attempts:
            logger.error(f"❌ [CAMERA] Đã thử reconnect {self.max_reconnect_attempts} lần nhưng thất bại")
            return False
        
        self.reconnect_count += 1
        logger.warning(f"🔄 [CAMERA] Đang thử reconnect lần {self.reconnect_count}/{self.max_reconnect_attempts}...")
        time.sleep(self.reconnect_delay)
        return self._connect()

    def is_opened(self):
        """Kiểm tra camera có đang mở không"""
        if self.client is None:
            return False
        
        try:
            return self.client.isOpened()
        except Exception as e:
            logger.error(f"❌ [CAMERA] Lỗi khi kiểm tra camera status: {e}")
            return False

    def get_frame(self):
        """
        Trả về frame định dạng OpenCV (BGR) đã resize
        Tự động reconnect nếu connection bị mất
        """
        # Kiểm tra connection
        if not self.is_opened():
            logger.warning("⚠️ [CAMERA] Camera không mở, thử reconnect...")
            if not self._try_reconnect():
                logger.error("❌ [CAMERA] Reconnect thất bại")
                return None
        
        try:
            # Đọc frame từ Webcam
            ret, frame = self.client.read()
            
            if not ret:
                logger.warning("⚠️ [CAMERA] Không thể đọc frame từ Webcam (ret=False)")
                # Thử reconnect
                if not self._try_reconnect():
                    return None
                return None
            
            if frame is None:
                logger.warning("⚠️ [CAMERA] Frame là None từ Webcam")
                return None
            
            # Cập nhật thời gian nhận frame thành công
            self.last_frame_time = time.time()
            
            # Resize chuẩn
            frame = cv2.resize(frame, (FRAME_WIDTH, FRAME_HEIGHT))
            
            # Lật gương (Mirror) cho tự nhiên
            frame = cv2.flip(frame, 1)
            
            return frame
            
        except Exception as e:
            logger.error(f"❌ [CAMERA] Lỗi khi đọc frame: {e}", exc_info=True)
            if not self.is_opened():
                logger.warning("⚠️ [CAMERA] Camera bị ngắt, thử reconnect...")
                self._try_reconnect()
            return None

    def release(self):
        """Đóng camera connection và giải phóng tài nguyên"""
        if self.client is not None:
            try:
                self.client.release()
                logger.info("✅ [CAMERA] Đã đóng camera connection")
            except Exception as e:
                logger.error(f"❌ [CAMERA] Lỗi khi đóng camera: {e}", exc_info=True)
            finally:
                self.client = None

    def __del__(self):
        """Destructor - đảm bảo camera được đóng khi object bị xóa"""
        self.release()
