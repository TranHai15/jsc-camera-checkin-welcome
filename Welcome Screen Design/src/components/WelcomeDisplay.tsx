import { motion, AnimatePresence } from "motion/react";
import { User, CreditCard, Building2, Clock } from "lucide-react";
import type { Visitor } from "../types/visitor.types";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { formatNameWithGender, maskCccd } from "../utils/visitor.utils";
import { useState, useEffect } from "react";
interface WelcomeDisplayProps {
  visitor: Visitor | null;
}

export function WelcomeDisplay({ visitor }: WelcomeDisplayProps) {
  const [currentTime, setCurrentTime] = useState(new Date());

  // 3. Sử dụng useEffect để tạo bộ đếm cập nhật mỗi giây
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date()); // Cập nhật state -> Kích hoạt re-render
    }, 1000);

    // Dọn dẹp timer khi component bị hủy (unmount)
    return () => clearInterval(timer);
  }, []);

  // Hàm format thời gian dựa trên state currentTime
  const getFormattedTime = () => {
    return currentTime.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <div className="relative h-[calc(100vh-280px)] min-h-[600px]">
      <AnimatePresence mode="wait">
        {visitor ? (
          <motion.div
            key={visitor.id}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="absolute inset-0"
          >
            <div className="h-full bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 rounded-3xl shadow-2xl p-12 text-white flex flex-col items-center justify-center relative overflow-hidden">
              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-96 h-96 bg-pink-400/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
              <div className="absolute bottom-0 left-0 w-96 h-96 bg-orange-400/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
              <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-yellow-400/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>

              {/* Khách VIP: Chỉ hiển thị "Chào mừng quý khách" */}
              {visitor.isVip ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    duration: 0.6,
                    ease: "easeOut",
                  }}
                  className="text-center relative z-10"
                >
                  <motion.h2
                    initial={{ opacity: 0, y: -30 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: [1, 1.05, 1],
                    }}
                    transition={{
                      delay: 0.2,
                      duration: 0.8,
                      scale: {
                        delay: 0.5,
                        duration: 2,
                        repeat: Infinity,
                        repeatType: "reverse",
                        ease: "easeInOut",
                      },
                    }}
                    className="  text-5xl md:text-5xl mb-12 font-bold bg-gradient-to-r from-yellow-200 via-white to-yellow-200 bg-clip-text text-transparent drop-shadow-2xl"
                  >
                    Chào Mừng Quý Khách
                  </motion.h2>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6, duration: 0.6 }}
                    className="mt-8"
                  >
                    <motion.p
                      animate={{
                        opacity: [0.7, 1, 0.7],
                      }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className="text-4xl md:text-5xl text-purple-100 font-medium"
                    >
                      Chúc quý khách có một buổi trải nghiệm thú vị!
                    </motion.p>
                  </motion.div>
                </motion.div>
              ) : (
                <>
                  {/* Khách thường: Hiển thị đầy đủ thông tin */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                    className="relative z-10"
                  >
                    <div className="w-48 h-48 rounded-full overflow-hidden border-8 border-white/40 shadow-2xl mb-8 ring-4 ring-pink-300/50">
                      <ImageWithFallback
                        src={visitor.faceImage}
                        alt={visitor.fullName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-center relative z-10 mb-8"
                  >
                    <h2 className="text-6xl mb-4">Xin Chào!</h2>
                    <p className="text-4xl mb-2">
                      {formatNameWithGender(visitor)}
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl relative z-10"
                  >
                    <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-6 border border-white/30 shadow-lg">
                      <div className="flex items-center gap-3 mb-2">
                        <CreditCard className="w-6 h-6" />
                        <span className="text-purple-100">CCCD</span>
                      </div>
                      <p className="text-2xl">{maskCccd(visitor.cccd)}</p>
                    </div>

                    <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-6 border border-white/30 shadow-lg">
                      <div className="flex items-center gap-3 mb-2">
                        <Building2 className="w-6 h-6" />
                        <span className="text-purple-100">Cơ quan</span>
                      </div>
                      <p className="text-2xl">{visitor.organization}</p>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="mt-8 text-center relative z-10"
                  >
                    <p className="text-2xl text-purple-100">
                      Chúc quý khách có một buổi trải nghiệm thú vị!
                    </p>
                  </motion.div>
                </>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="standby"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0"
          >
            <div className="h-full bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl shadow-xl flex flex-col items-center justify-center border-2  border-gray-300 relative overflow-hidden">
              {/* Decorative background */}
              <div className="absolute inset-0 opacity-5">
                <div className="absolute top-10 left-10 w-32 h-32 bg-purple-400 rounded-full blur-2xl"></div>
                <div className="absolute bottom-10 right-10 w-32 h-32 bg-pink-400 rounded-full blur-2xl"></div>
                <div className="absolute top-1/2 left-1/2 w-32 h-32 bg-orange-400 rounded-full blur-2xl -translate-x-1/2 -translate-y-1/2"></div>
              </div>

              <motion.div
                animate={{
                  scale: [1, 1.1, 1],
                  opacity: [0.5, 0.8, 0.5],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="mb-8 relative z-10"
              >
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-purple-400 via-pink-400 to-orange-400 flex items-center justify-center">
                  <User className="w-16 h-16 text-white" />
                </div>
              </motion.div>

              <div className="flex items-center gap-3 text-gray-500">
                <Clock className="w-5 h-5" />
                <motion.span
                  className="text-lg font-medium tabular-nums" // tabular-nums giúp số không bị nhảy khi độ rộng các số khác nhau
                >
                  {getFormattedTime()}
                </motion.span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
