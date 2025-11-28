# import base64
# import time
# import threading
# import cv2
# import logging
# from flask import Flask, Response, request
# from flask_socketio import SocketIO
# from flask_cors import CORS

# # --- IMPORT MODULE CÁ NHÂN ---
# from camera_service import CameraStream
# from face_logic import FaceProcessor
# import config as cfg

# # --- SETUP LOGGING ---
# logging.basicConfig(
#     level=logging.INFO,
#     format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
# )
# logger = logging.getLogger(__name__)

# # --- KHỞI TẠO FLASK & CONFIG ---
# app = Flask(__name__)

# # 1. Cấu hình CORS (HTTP)
# # Cho phép tất cả domain
# logger.info("🌐 CORS: Cho phép TẤT CẢ domain")
# CORS(app, resources={r"/*": {
#     "origins": "*",
#     "methods": ["GET", "POST", "OPTIONS", "PUT", "DELETE"],
#     "allow_headers": ["Content-Type", "Authorization", "X-Requested-With"],
#     "supports_credentials": False  # Phải False khi dùng "*"
# }})
# socketio_cors_origins = "*"  # Socket.IO cũng cho phép tất cả domain

# # 2. Cấu hình Socket.IO
# socketio = SocketIO(
#     app,
#     cors_allowed_origins=socketio_cors_origins,
#     async_mode='threading',
#     ping_timeout=cfg.SOCKET_PING_TIMEOUT,
#     ping_interval=cfg.SOCKET_PING_INTERVAL,
#     transports=['websocket', 'polling'],
#     engineio_logger=False,
#     logger=False,
#     manage_ack=False
# )

# # --- SINGLETON FACE PROCESSOR ---
# # Tạo 1 instance duy nhất để tái sử dụng, tránh load model nhiều lần
# _face_processor = None
# _processor_lock = threading.Lock()

# def get_face_processor():
#     """Lấy singleton instance của FaceProcessor"""
#     global _face_processor
#     if _face_processor is None:
#         with _processor_lock:
#             if _face_processor is None:
#                 logger.info("🔄 Khởi tạo FaceProcessor (lần đầu)...")
#                 _face_processor = FaceProcessor()
#                 logger.info("✅ FaceProcessor đã sẵn sàng")
#     return _face_processor

# # --- TRẠNG THÁI TOÀN CỤC VỚI THREAD SAFETY ---
# app_state = {
#     "is_capturing": False,
#     "mode": None,  # "card" hoặc "manual"
#     "active_sessions": {},  # {sessionId: {"client_id": sid, "timestamp": ...}}
#     "card_client_id": None,  # Client ID của FE1 khi ở card mode
# }
# app_state_lock = threading.Lock()  # Lock để đảm bảo thread safety

# def set_capturing(value, mode=None):
#     """Thread-safe setter cho is_capturing và mode"""
#     with app_state_lock:
#         app_state["is_capturing"] = value
#         if mode is not None:
#             app_state["mode"] = mode

# def get_capturing():
#     """Thread-safe getter cho is_capturing"""
#     with app_state_lock:
#         return app_state["is_capturing"]

# def get_mode():
#     """Thread-safe getter cho mode"""
#     with app_state_lock:
#         return app_state["mode"]

# def set_mode(mode):
#     """Thread-safe setter cho mode"""
#     with app_state_lock:
#         app_state["mode"] = mode

# def set_card_client_id(client_id):
#     """Set client ID cho card mode"""
#     with app_state_lock:
#         app_state["card_client_id"] = client_id

# def get_card_client_id():
#     """Get client ID cho card mode"""
#     with app_state_lock:
#         return app_state["card_client_id"]

# def add_session(session_id, client_id):
#     """Thêm session cho manual mode"""
#     with app_state_lock:
#         app_state["active_sessions"][session_id] = {
#             "client_id": client_id,
#             "timestamp": time.time()
#         }

# def remove_session(session_id):
#     """Xóa session"""
#     with app_state_lock:
#         if session_id in app_state["active_sessions"]:
#             del app_state["active_sessions"][session_id]

# def get_active_sessions():
#     """Get tất cả active sessions"""
#     with app_state_lock:
#         return dict(app_state["active_sessions"])

# # --- CÁC SỰ KIỆN SOCKET ---

# @socketio.on('connect')
# def handle_connect():
#     """Xử lý khi client kết nối"""
#     logger.info(f"✅ [SOCKET] Client kết nối thành công!")
#     logger.info(f"   └─ SID: {request.sid}")
#     logger.info(f"   └─ IP: {request.remote_addr}")


# @socketio.on('disconnect')
# def handle_disconnect():
#     """Xử lý khi client ngắt kết nối"""
#     logger.info(f"❌ [SOCKET] Client ngắt kết nối!")
#     logger.info(f"   └─ SID: {request.sid}")
    
#     # Cleanup sessions nếu FE2 disconnect
#     sessions_to_remove = []
#     for session_id, session_data in get_active_sessions().items():
#         if session_data.get("client_id") == request.sid:
#             sessions_to_remove.append(session_id)
    
#     for session_id in sessions_to_remove:
#         remove_session(session_id)
#         logger.info(f"   └─ Xóa session: {session_id}")


# @socketio.on('start_capture')
# def handle_start_capture(data=None):
#     """FE1 yêu cầu bắt đầu chụp ảnh (card mode)"""
#     logger.info(f"✅ [SOCKET] start_capture - Card Mode")
#     logger.info(f"   └─ Client SID: {request.sid}")
    
#     set_capturing(True, mode="card")
#     set_card_client_id(request.sid)
    
#     # Reset counter khi bắt đầu capture
#     processor = get_face_processor()
#     with _processor_lock:
#         processor.consecutive_success_frames = 0
    
#     logger.info(f"   └─ Status: Ready to capture")


# @socketio.on('stop_capture')
# def handle_stop_capture():
#     """FE1 yêu cầu dừng chụp (card mode)"""
#     logger.info(f"⏹️ [SOCKET] stop_capture")
#     logger.info(f"   └─ Client SID: {request.sid}")
    
#     set_capturing(False)
#     set_mode(None)
    
#     # Reset counter khi stop capture
#     processor = get_face_processor()
#     with _processor_lock:
#         processor.consecutive_success_frames = 0
    
#     # Gửi thông báo về trạng thái idle
#     try:
#         socketio.emit('face_status', {
#             'status': 'idle',
#             'message': 'Vui lòng thử lại'
#         }, room=request.sid)
#         logger.info(f"   └─ Sent face_status: idle")
#     except Exception as e:
#         logger.error(f"❌ Lỗi khi emit face_status: {e}")


# # ===== MANUAL MODE EVENTS =====

# @socketio.on('manual_checkin_request')
# def handle_manual_checkin_request(data):
#     """FE2 yêu cầu bắt đầu chụp ảnh manual"""
#     logger.info(f"📋 [SOCKET] manual_checkin_request")
#     logger.info(f"   └─ Client SID: {request.sid} (FE2)")
    
#     session_id = data.get('sessionId') if data else None
#     if not session_id:
#         session_id = str(int(time.time() * 1000))
    
#     fe2_client_id = request.sid
    
#     logger.info(f"   └─ Session ID: {session_id}")
#     add_session(session_id, fe2_client_id)
    
#     # Khởi động capture mode
#     set_capturing(True, mode="manual")
    
#     # Reset counter
#     processor = get_face_processor()
#     with _processor_lock:
#         processor.consecutive_success_frames = 0
    
#     # Gửi event tới FE1 để chuyển sang manual mode
#     logger.info(f"   └─ Broadcasting manual_capture_start to all clients")
#     try:
#         socketio.emit('manual_capture_start', {
#             'sessionId': session_id,
#             'featureType': data.get('featureType', 'face') if data else 'face',
#         }, broadcast=True)
#         logger.info(f"   └─ ✅ Broadcasted successfully")
#     except Exception as e:
#         logger.error(f"❌ Lỗi khi emit manual_capture_start: {e}")


# @socketio.on('take_photo')
# def handle_take_photo(data=None):
#     """FE1 hoặc FE2 yêu cầu chụp ảnh trong manual mode"""
#     logger.info(f"📸 [SOCKET] take_photo")  
#     logger.info(f"   └─ Client SID: {request.sid}")
    
#     session_id = data.get('sessionId') if data else None
#     logger.info(f"   └─ Session ID: {session_id}")
    
#     set_capturing(True, mode="manual")
#     logger.info(f"   └─ Mode set to: manual")


# @socketio.on('retake_photo')
# def handle_retake_photo(data=None):
#     """FE1 hoặc FE2 yêu cầu chụp lại trong manual mode"""
#     logger.info(f"🔄 [SOCKET] retake_photo")
#     logger.info(f"   └─ Client SID: {request.sid}")
    
#     session_id = data.get('sessionId') if data else None
#     logger.info(f"   └─ Session ID: {session_id}")
    
#     set_capturing(True, mode="manual")
#     logger.info(f"   └─ Mode set to: manual (retake)")


# @socketio.on('end_manual_capture')
# def handle_end_manual_capture(data=None):
#     """Kết thúc manual mode"""
#     logger.info(f"⏹️ [SOCKET] end_manual_capture")
#     logger.info(f"   └─ Client SID: {request.sid}")
    
#     session_id = data.get('sessionId') if data else None
#     logger.info(f"   └─ Session ID: {session_id}")
    
#     set_capturing(False)
#     set_mode(None)
    
#     if session_id:
#         remove_session(session_id)
#         logger.info(f"   └─ Session removed")
    
#     # Reset counter
#     processor = get_face_processor()
#     with _processor_lock:
#         processor.consecutive_success_frames = 0
    
#     logger.info(f"   └─ Status: Idle")


# # --- HÀM XỬ LÝ VIDEO STREAM ---

# def compress_image_for_base64(image, max_size_kb=100, quality=65):
#     """
#     Nén ảnh để giảm kích thước Base64 (tối ưu cho WebSocket transmission)
    
#     Args:
#         image: OpenCV image (numpy array)
#         max_size_kb: Kích thước tối đa (KB) - giảm từ 200 xuống 100
#         quality: JPEG quality (0-100) - giảm từ 85 xuống 65
    
#     Returns:
#         Base64 string hoặc None nếu lỗi
#     """
#     try:
#         # Bước 1: Thử với quality ban đầu
#         encode_params = [cv2.IMWRITE_JPEG_QUALITY, quality]
#         retval, buffer = cv2.imencode('.jpg', image, encode_params)
        
#         if not retval:
#             logger.error("❌ Lỗi khi encode ảnh")
#             return None
        
#         size_kb = len(buffer) / 1024
        
#         # Bước 2: Nếu vẫn quá lớn, giảm quality dần dần
#         while size_kb > max_size_kb and quality > 30:
#             quality = max(30, quality - 5)  # Giảm 5% mỗi lần
#             encode_params = [cv2.IMWRITE_JPEG_QUALITY, quality]
#             retval, buffer = cv2.imencode('.jpg', image, encode_params)
#             if not retval:
#                 return None
#             size_kb = len(buffer) / 1024
        
#         # Bước 3: Nếu vẫn quá lớn, resize ảnh
#         if size_kb > max_size_kb:
#             h, w = image.shape[:2]
#             # Resize đến 80% kích thước gốc
#             scale = 0.8
#             new_w = int(w * scale)
#             new_h = int(h * scale)
#             image_resized = cv2.resize(image, (new_w, new_h), interpolation=cv2.INTER_AREA)
            
#             # Thử encode lại với ảnh nhỏ hơn
#             encode_params = [cv2.IMWRITE_JPEG_QUALITY, quality]
#             retval, buffer = cv2.imencode('.jpg', image_resized, encode_params)
#             if not retval:
#                 return None
#             size_kb = len(buffer) / 1024
#             logger.info(f"🔄 Ảnh đã resize: {h}x{w} → {new_h}x{new_w}")
        
#         # Encode Base64
#         jpg_as_text = base64.b64encode(buffer).decode('utf-8')
#         base64_string = f"data:image/jpeg;base64,{jpg_as_text}"
        
#         logger.info(f"📦 Ảnh đã nén: {size_kb:.2f} KB (quality={quality})")
#         return base64_string
        
#     except Exception as e:
#         logger.error(f"❌ Lỗi khi nén ảnh: {e}", exc_info=True)
#         return None


# def generate_frames():
#     """
#     Generator function để stream video frames
#     Hỗ trợ 2 mode: card và manual
#     Tự động quản lý camera và resource cleanup
#     """
#     camera = None
#     processor = None
    
#     try:
#         # Khởi tạo camera
#         logger.info("🔄 Đang khởi tạo camera...")
#         camera = CameraStream()
#         processor = get_face_processor()  # Sử dụng singleton

#         # Kiểm tra kết nối camera
#         if not camera.is_opened():
#             logger.error("❌ Camera không kết nối được!")
#             error_msg = b'--frame\r\nContent-Type: text/plain\r\n\r\nError Connect Camera - Please check RTSP connection\r\n'
#             yield error_msg
#             return

#         logger.info("=> Server Ready. Waiting for 'start_capture' event...")
        
#         # Frame rate control
#         target_fps = 30  # Giới hạn 30 FPS
#         frame_interval = 1.0 / target_fps
#         last_frame_time = 0

#         while True:
#             current_time = time.time()
            
#             # Kiểm tra frame rate
#             elapsed = current_time - last_frame_time
#             if elapsed < frame_interval:
#                 time.sleep(frame_interval - elapsed)
            
#             last_frame_time = time.time()
            
#             # Đọc frame từ camera
#             frame = camera.get_frame()
#             if frame is None:
#                 time.sleep(0.01)
#                 continue

#             # --- LOGIC XỬ LÝ ---
#             is_capturing = get_capturing()
#             current_mode = get_mode()

#             if is_capturing:
#                 # === TRẠNG THÁI: ĐANG CAPTURE ===
#                 try:
#                     # Xử lý AI, vẽ khung
#                     frame, face_image, status, message = processor.process_and_draw(frame)

#                     # Gửi status realtime về Client
#                     try:
#                         socketio.emit('face_status', {
#                             'status': status,
#                             'message': message
#                         })
#                     except Exception as e:
#                         logger.error(f"Lỗi khi emit face_status: {e}")

#                     # KHI CHỤP ĐƯỢC ẢNH
#                     if face_image is not None:
#                         logger.info(f"✅ Đã chụp được khuôn mặt hợp lệ!")
#                         logger.info(f"   └─ Mode: {current_mode}")

#                         # Nén và encode ảnh
#                         base64_string = compress_image_for_base64(face_image)
#                         logger.info(f"   └─ base64_string: {'✅ OK' if base64_string else '❌ NONE'}")
                        
#                         if base64_string:
#                             if current_mode == "card":
#                                 # === CARD MODE: Gửi capture_success về FE1 ===
#                                 logger.info("📤 [SOCKET] Gửi capture_success (card mode)")
#                                 try:
#                                     # ⭐ FIX: Gửi base64 trực tiếp thay vì URL
#                                     socketio.emit('capture_success', {
#                                         'image': base64_string,
#                                         'url': base64_string,  # Backward compatible
#                                         'timestamp': int(time.time() * 1000)
#                                     })
#                                     logger.info(f"   └─ ✅ Sent successfully")
#                                 except Exception as e:
#                                     logger.error(f"❌ Lỗi khi emit capture_success: {e}")

#                             elif current_mode == "manual":
#                                 # === MANUAL MODE: Gửi photo_taken về FE1 + FE2 ===
#                                 logger.info("📤 [SOCKET] Gửi photo_taken (manual mode)")
#                                 try:
#                                     # ⭐ FIX: Gửi base64 trực tiếp + backward compatible URL
#                                     socketio.emit('photo_taken', {
#                                         'image': base64_string,
#                                         'url': base64_string,  # Backward compatible
#                                         'timestamp': int(time.time() * 1000)
#                                     })
#                                     logger.info(f"   └─ ✅ Sent successfully")
#                                 except Exception as e:
#                                     logger.error(f"❌ Lỗi khi emit photo_taken: {e}")

#                         # ⭐ FIX: Tự động DỪNG capture sau khi chụp được ảnh
#                         # FE sẽ xử lý: hiển thị ảnh → cho phép "Chụp Lại" hoặc "Gửi"
#                         set_capturing(False)
#                         set_mode(None)
                        
#                         # Reset bộ đếm AI
#                         with _processor_lock:
#                             processor.consecutive_success_frames = 0

#                         # Gửi thông báo về trạng thái idle
#                         try:
#                             socketio.emit('face_status', {
#                                 'status': 'idle',
#                                 'message': 'Chụp ảnh xong. Vui lòng chọn Gửi hoặc Chụp Lại.'
#                             })
#                         except Exception as e:
#                             logger.error(f"Lỗi khi emit face_status: {e}")
                        
#                         logger.info("   └─ Capture dừng tự động. FE xử lý tiếp.")

#                 except Exception as e:
#                     logger.error(f"Lỗi trong quá trình xử lý face: {e}", exc_info=True)
#                     # Tiếp tục stream ngay cả khi có lỗi

#             else:
#                 # === TRẠNG THÁI: IDLE (CHỜ) ===
#                 # Reset bộ đếm để lần sau quét lại từ đầu
#                 with _processor_lock:
#                     if processor.consecutive_success_frames > 0:
#                         processor.consecutive_success_frames = 0

#                 # Không gọi process_and_draw để frame sạch, tiết kiệm CPU

#             # --- STREAM HÌNH ẢNH VỀ TRÌNH DUYỆT ---
#             try:
#                 if frame is None:
#                     logger.warning("⚠️ Frame là None, bỏ qua")
#                     continue
                    
#                 ret, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
#                 if ret:
#                     frame_bytes = buffer.tobytes()
#                     yield (b'--frame\r\nContent-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
#                 else:
#                     logger.warning("⚠️ Không thể encode frame")
#             except Exception as e:
#                 logger.error(f"❌ Lỗi khi encode frame: {e}", exc_info=True)
#                 continue

#     except GeneratorExit:
#         # Client đã disconnect
#         logger.info("Client đã disconnect, đang cleanup...")
#     except Exception as e:
#         logger.error(f"Lỗi nghiêm trọng trong generate_frames: {e}", exc_info=True)
#     finally:
#         # Cleanup resources
#         if camera is not None:
#             try:
#                 camera.release()
#                 logger.info("✅ Đã release camera")
#             except Exception as e:
#                 logger.error(f"Lỗi khi release camera: {e}")


# # --- ROUTES HTTP ---

# @app.route('/video_feed')
# def video_feed():
#     """Endpoint để stream video"""
#     return Response(generate_frames(), mimetype='multipart/x-mixed-replace; boundary=frame')


# @app.route('/test')
# def test():
#     """Test endpoint"""
#     return {"status": "ok", "message": "Server is running & CORS enabled"}


# @app.route('/health')
# def health():
#     """Health check endpoint với camera status"""
#     try:
#         # Test camera connection
#         test_camera = CameraStream()
#         camera_ok = test_camera.is_opened()
#         test_camera.release()
        
#         return {
#             "status": "ok",
#             "camera": "connected" if camera_ok else "disconnected",
#             "face_processor": "ready" if _face_processor is not None else "not_initialized"
#         }
#     except Exception as e:
#         logger.error(f"Lỗi trong health check: {e}")
#         return {
#             "status": "error",
#             "message": str(e)
#         }, 500


# # --- MAIN ---
# if __name__ == '__main__':
#     logger.info(f"🚀 Starting server on http://{cfg.SERVER_HOST}:{cfg.SERVER_PORT}")
    
#     # Pre-initialize FaceProcessor để tránh delay lần đầu
#     logger.info("🔄 Pre-initializing FaceProcessor...")
#     get_face_processor()
    
#     socketio.run(app, host=cfg.SERVER_HOST, port=cfg.SERVER_PORT, debug=True, allow_unsafe_werkzeug=True)
import base64
import time
import threading
import cv2
import logging
from flask import Flask, Response, request
from flask_socketio import SocketIO
from flask_cors import CORS

# --- IMPORT MODULE CÁ NHÂN ---
from camera_service import CameraStream
from face_logic import FaceProcessor
import config as cfg

# --- SETUP LOGGING ---
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# --- KHỞI TẠO FLASK & CONFIG ---
app = Flask(__name__)

# 1. Cấu hình CORS (HTTP)
logger.info("🌐 CORS: Cho phép TẤT CẢ domain")
CORS(app, resources={r"/*": {
    "origins": "*",
    "methods": ["GET", "POST", "OPTIONS", "PUT", "DELETE"],
    "allow_headers": ["Content-Type", "Authorization", "X-Requested-With"],
    "supports_credentials": False
}})
socketio_cors_origins = "*"

# 2. Cấu hình Socket.IO
socketio = SocketIO(
    app,
    cors_allowed_origins=socketio_cors_origins,
    async_mode='threading',
    ping_timeout=cfg.SOCKET_PING_TIMEOUT,
    ping_interval=cfg.SOCKET_PING_INTERVAL,
    transports=['websocket', 'polling'],
    engineio_logger=False,
    logger=False,
    manage_ack=False
)

# --- THREAD-LOCAL STORAGE CHO MEDIAPIPE ---
# Mỗi thread sẽ có FaceProcessor riêng để tránh xung đột timestamps
thread_local = threading.local()

def get_thread_processor():
    """
    Lấy FaceProcessor instance riêng cho thread hiện tại
    Mỗi video stream (mỗi client) sẽ chạy trên thread riêng
    """
    if not hasattr(thread_local, 'processor'):
        thread_id = threading.current_thread().ident
        logger.info(f"🔄 [Thread {thread_id}] Tạo FaceProcessor instance mới")
        thread_local.processor = FaceProcessor()
        logger.info(f"✅ [Thread {thread_id}] FaceProcessor đã sẵn sàng")
    return thread_local.processor

# --- TRẠNG THÁI TOÀN CỤC VỚI THREAD SAFETY ---
app_state = {
    "is_capturing": False,
    "mode": None,
    "active_sessions": {},
    "card_client_id": None,
}
app_state_lock = threading.Lock()

def set_capturing(value, mode=None):
    """Thread-safe setter cho is_capturing và mode"""
    with app_state_lock:
        app_state["is_capturing"] = value
        if mode is not None:
            app_state["mode"] = mode

def get_capturing():
    """Thread-safe getter cho is_capturing"""
    with app_state_lock:
        return app_state["is_capturing"]

def get_mode():
    """Thread-safe getter cho mode"""
    with app_state_lock:
        return app_state["mode"]

def set_mode(mode):
    """Thread-safe setter cho mode"""
    with app_state_lock:
        app_state["mode"] = mode

def set_card_client_id(client_id):
    """Set client ID cho card mode"""
    with app_state_lock:
        app_state["card_client_id"] = client_id

def get_card_client_id():
    """Get client ID cho card mode"""
    with app_state_lock:
        return app_state["card_client_id"]

def add_session(session_id, client_id):
    """Thêm session cho manual mode"""
    with app_state_lock:
        app_state["active_sessions"][session_id] = {
            "client_id": client_id,
            "timestamp": time.time()
        }

def remove_session(session_id):
    """Xóa session"""
    with app_state_lock:
        if session_id in app_state["active_sessions"]:
            del app_state["active_sessions"][session_id]

def get_active_sessions():
    """Get tất cả active sessions"""
    with app_state_lock:
        return dict(app_state["active_sessions"])

# --- CÁC SỰ KIỆN SOCKET ---

@socketio.on('connect')
def handle_connect():
    """Xử lý khi client kết nối"""
    logger.info(f"✅ [SOCKET] Client kết nối thành công!")
    logger.info(f"   └─ SID: {request.sid}")
    logger.info(f"   └─ IP: {request.remote_addr}")

@socketio.on('disconnect')
def handle_disconnect():
    """Xử lý khi client ngắt kết nối"""
    logger.info(f"❌ [SOCKET] Client ngắt kết nối!")
    logger.info(f"   └─ SID: {request.sid}")
    
    sessions_to_remove = []
    for session_id, session_data in get_active_sessions().items():
        if session_data.get("client_id") == request.sid:
            sessions_to_remove.append(session_id)
    
    for session_id in sessions_to_remove:
        remove_session(session_id)
        logger.info(f"   └─ Xóa session: {session_id}")

@socketio.on('start_capture')
def handle_start_capture(data=None):
    """FE1 yêu cầu bắt đầu chụp ảnh (card mode)"""
    logger.info(f"✅ [SOCKET] start_capture - Card Mode")
    logger.info(f"   └─ Client SID: {request.sid}")
    
    set_capturing(True, mode="card")
    set_card_client_id(request.sid)
    
    logger.info(f"   └─ Status: Ready to capture")

@socketio.on('stop_capture')
def handle_stop_capture():
    """FE1 yêu cầu dừng chụp (card mode)"""
    logger.info(f"ℹ️ [SOCKET] stop_capture")
    logger.info(f"   └─ Client SID: {request.sid}")
    
    set_capturing(False)
    set_mode(None)
    
    try:
        socketio.emit('face_status', {
            'status': 'idle',
            'message': 'Vui lòng thử lại'
        }, room=request.sid)
        logger.info(f"   └─ Sent face_status: idle")
    except Exception as e:
        logger.error(f"❌ Lỗi khi emit face_status: {e}")

@socketio.on('manual_checkin_request')
def handle_manual_checkin_request(data):
    """FE2 yêu cầu bắt đầu chụp ảnh manual"""
    logger.info(f"📋 [SOCKET] manual_checkin_request")
    logger.info(f"   └─ Client SID: {request.sid} (FE2)")
    
    session_id = data.get('sessionId') if data else None
    if not session_id:
        session_id = str(int(time.time() * 1000))
    
    fe2_client_id = request.sid
    
    logger.info(f"   └─ Session ID: {session_id}")
    add_session(session_id, fe2_client_id)
    
    set_capturing(True, mode="manual")
    
    logger.info(f"   └─ Broadcasting manual_capture_start to all clients")
    try:
        socketio.emit('manual_capture_start', {
            'sessionId': session_id,
            'featureType': data.get('featureType', 'face') if data else 'face',
        }, broadcast=True)
        logger.info(f"   └─ ✅ Broadcasted successfully")
    except Exception as e:
        logger.error(f"❌ Lỗi khi emit manual_capture_start: {e}")

@socketio.on('take_photo')
def handle_take_photo(data=None):
    """FE1 hoặc FE2 yêu cầu chụp ảnh trong manual mode"""
    logger.info(f"📸 [SOCKET] take_photo")  
    logger.info(f"   └─ Client SID: {request.sid}")
    
    session_id = data.get('sessionId') if data else None
    logger.info(f"   └─ Session ID: {session_id}")
    
    set_capturing(True, mode="manual")
    logger.info(f"   └─ Mode set to: manual")

@socketio.on('retake_photo')
def handle_retake_photo(data=None):
    """FE1 hoặc FE2 yêu cầu chụp lại trong manual mode"""
    logger.info(f"🔄 [SOCKET] retake_photo")
    logger.info(f"   └─ Client SID: {request.sid}")
    
    session_id = data.get('sessionId') if data else None
    logger.info(f"   └─ Session ID: {session_id}")
    
    set_capturing(True, mode="manual")
    logger.info(f"   └─ Mode set to: manual (retake)")

@socketio.on('end_manual_capture')
def handle_end_manual_capture(data=None):
    """Kết thúc manual mode"""
    logger.info(f"ℹ️ [SOCKET] end_manual_capture")
    logger.info(f"   └─ Client SID: {request.sid}")
    
    session_id = data.get('sessionId') if data else None
    logger.info(f"   └─ Session ID: {session_id}")
    
    set_capturing(False)
    set_mode(None)
    
    if session_id:
        remove_session(session_id)
        logger.info(f"   └─ Session removed")
    
    logger.info(f"   └─ Status: Idle")

# --- HÀM XỬ LÝ VIDEO STREAM ---

def compress_image_for_base64(image, max_size_kb=100, quality=65):
    """
    Nén ảnh để giảm kích thước Base64 (tối ưu cho WebSocket transmission)
    """
    try:
        encode_params = [cv2.IMWRITE_JPEG_QUALITY, quality]
        retval, buffer = cv2.imencode('.jpg', image, encode_params)
        
        if not retval:
            logger.error("❌ Lỗi khi encode ảnh")
            return None
        
        size_kb = len(buffer) / 1024
        
        while size_kb > max_size_kb and quality > 30:
            quality = max(30, quality - 5)
            encode_params = [cv2.IMWRITE_JPEG_QUALITY, quality]
            retval, buffer = cv2.imencode('.jpg', image, encode_params)
            if not retval:
                return None
            size_kb = len(buffer) / 1024
        
        if size_kb > max_size_kb:
            h, w = image.shape[:2]
            scale = 0.8
            new_w = int(w * scale)
            new_h = int(h * scale)
            image_resized = cv2.resize(image, (new_w, new_h), interpolation=cv2.INTER_AREA)
            
            encode_params = [cv2.IMWRITE_JPEG_QUALITY, quality]
            retval, buffer = cv2.imencode('.jpg', image_resized, encode_params)
            if not retval:
                return None
            size_kb = len(buffer) / 1024
            logger.info(f"🔄 Ảnh đã resize: {h}x{w} → {new_h}x{new_w}")
        
        jpg_as_text = base64.b64encode(buffer).decode('utf-8')
        base64_string = f"data:image/jpeg;base64,{jpg_as_text}"
        
        logger.info(f"📦 Ảnh đã nén: {size_kb:.2f} KB (quality={quality})")
        return base64_string
        
    except Exception as e:
        logger.error(f"❌ Lỗi khi nén ảnh: {e}", exc_info=True)
        return None

def generate_frames():
    """
    Generator function để stream video frames
    MỖI CLIENT SẼ CÓ THREAD RIÊNG VÀ FACEPROCESSOR RIÊNG
    """
    camera = None
    processor = None
    thread_id = threading.current_thread().ident
    
    try:
        # Khởi tạo camera
        logger.info(f"🔄 [Thread {thread_id}] Đang khởi tạo camera...")
        camera = CameraStream()
        
        # ⭐ MỖI THREAD TẠO PROCESSOR RIÊNG
        processor = get_thread_processor()
        logger.info(f"✅ [Thread {thread_id}] Camera & Processor đã sẵn sàng")

        if not camera.is_opened():
            logger.error(f"❌ [Thread {thread_id}] Camera không kết nối được!")
            error_msg = b'--frame\r\nContent-Type: text/plain\r\n\r\nError Connect Camera\r\n'
            yield error_msg
            return

        logger.info(f"=> [Thread {thread_id}] Server Ready. Waiting for 'start_capture' event...")
        
        # Frame rate control
        target_fps = 25  # Giảm từ 30 xuống 25 để ổn định hơn
        frame_interval = 1.0 / target_fps
        last_frame_time = 0

        while True:
            current_time = time.time()
            
            elapsed = current_time - last_frame_time
            if elapsed < frame_interval:
                time.sleep(frame_interval - elapsed)
            
            last_frame_time = time.time()
            
            # Đọc frame từ camera
            frame = camera.get_frame()
            if frame is None:
                time.sleep(0.01)
                continue

            # --- LOGIC XỬ LÝ ---
            is_capturing = get_capturing()
            current_mode = get_mode()

            if is_capturing:
                try:
                    # ⭐ SỬ DỤNG PROCESSOR RIÊNG CỦA THREAD
                    frame, face_image, status, message = processor.process_and_draw(frame)

                    # Gửi status realtime về Client
                    try:
                        socketio.emit('face_status', {
                            'status': status,
                            'message': message
                        })
                    except Exception as e:
                        logger.error(f"Lỗi khi emit face_status: {e}")

                    # KHI CHỤP ĐƯỢC ẢNH
                    if face_image is not None:
                        logger.info(f"✅ [Thread {thread_id}] Đã chụp được khuôn mặt hợp lệ!")
                        logger.info(f"   └─ Mode: {current_mode}")

                        base64_string = compress_image_for_base64(face_image)
                        logger.info(f"   └─ base64_string: {'✅ OK' if base64_string else '❌ NONE'}")
                        
                        if base64_string:
                            if current_mode == "card":
                                logger.info(f"📤 [Thread {thread_id}] Gửi capture_success (card mode)")
                                try:
                                    socketio.emit('capture_success', {
                                        'image': base64_string,
                                        'url': base64_string,
                                        'timestamp': int(time.time() * 1000)
                                    })
                                    logger.info(f"   └─ ✅ Sent successfully")
                                except Exception as e:
                                    logger.error(f"❌ Lỗi khi emit capture_success: {e}")

                            elif current_mode == "manual":
                                logger.info(f"📤 [Thread {thread_id}] Gửi photo_taken (manual mode)")
                                try:
                                    socketio.emit('photo_taken', {
                                        'image': base64_string,
                                        'url': base64_string,
                                        'timestamp': int(time.time() * 1000)
                                    })
                                    logger.info(f"   └─ ✅ Sent successfully")
                                except Exception as e:
                                    logger.error(f"❌ Lỗi khi emit photo_taken: {e}")

                        # Tự động DỪNG capture sau khi chụp được ảnh
                        set_capturing(False)
                        set_mode(None)
                        
                        # Reset bộ đếm AI (thread-safe)
                        processor.consecutive_success_frames = 0

                        try:
                            socketio.emit('face_status', {
                                'status': 'idle',
                                'message': 'Chụp ảnh xong. Vui lòng chọn Gửi hoặc Chụp Lại.'
                            })
                        except Exception as e:
                            logger.error(f"Lỗi khi emit face_status: {e}")
                        
                        logger.info(f"   └─ [Thread {thread_id}] Capture dừng tự động. FE xử lý tiếp.")

                except Exception as e:
                    logger.error(f"[Thread {thread_id}] Lỗi trong quá trình xử lý face: {e}", exc_info=True)

            else:
                # TRẠNG THÁI IDLE
                if processor.consecutive_success_frames > 0:
                    processor.consecutive_success_frames = 0

            # --- STREAM HÌNH ẢNH VỀ TRÌNH DUYỆT ---
            try:
                if frame is None:
                    continue
                    
                ret, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
                if ret:
                    frame_bytes = buffer.tobytes()
                    yield (b'--frame\r\nContent-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
            except Exception as e:
                logger.error(f"[Thread {thread_id}] Lỗi khi encode frame: {e}", exc_info=True)
                continue

    except GeneratorExit:
        logger.info(f"[Thread {thread_id}] Client đã disconnect, đang cleanup...")
    except Exception as e:
        logger.error(f"[Thread {thread_id}] Lỗi nghiêm trọng: {e}", exc_info=True)
    finally:
        # Cleanup resources
        if camera is not None:
            try:
                camera.release()
                logger.info(f"✅ [Thread {thread_id}] Đã release camera")
            except Exception as e:
                logger.error(f"Lỗi khi release camera: {e}")
        
        # Cleanup thread-local processor
        if hasattr(thread_local, 'processor'):
            try:
                thread_local.processor = None
                logger.info(f"✅ [Thread {thread_id}] Đã cleanup processor")
            except Exception as e:
                logger.error(f"Lỗi khi cleanup processor: {e}")

# --- ROUTES HTTP ---

@app.route('/video_feed')
def video_feed():
    """Endpoint để stream video - MỖI REQUEST TẠO THREAD MỚI"""
    thread_id = threading.current_thread().ident
    logger.info(f"🎥 [Thread {thread_id}] New video_feed request from {request.remote_addr}")
    return Response(generate_frames(), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/test')
def test():
    """Test endpoint"""
    return {"status": "ok", "message": "Server is running & CORS enabled"}

@app.route('/health')
def health():
    """Health check endpoint với camera status"""
    try:
        test_camera = CameraStream()
        camera_ok = test_camera.is_opened()
        test_camera.release()
        
        return {
            "status": "ok",
            "camera": "connected" if camera_ok else "disconnected",
            "active_threads": threading.active_count()
        }
    except Exception as e:
        logger.error(f"Lỗi trong health check: {e}")
        return {
            "status": "error",
            "message": str(e)
        }, 500

# --- MAIN ---
if __name__ == '__main__':
    logger.info(f"🚀 Starting server on http://{cfg.SERVER_HOST}:{cfg.SERVER_PORT}")
    logger.info(f"🔧 Multi-client mode: Mỗi client có MediaPipe instance riêng")
    
    socketio.run(app, host=cfg.SERVER_HOST, port=cfg.SERVER_PORT, debug=True, allow_unsafe_werkzeug=True)