import { motion, AnimatePresence } from "motion/react";
import { Users, Clock, CreditCard, Building2 } from "lucide-react";
import type { Visitor } from "../types/visitor.types";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { formatNameWithGender, maskCccd } from "../utils/visitor.utils";

interface VisitorsListProps {
  visitors: Visitor[];
}

export function VisitorsList({ visitors }: VisitorsListProps) {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl h-[calc(100vh-280px)] min-h-[600px] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 text-white p-6">
        <div className="flex items-center gap-3 mb-2">
          <Users className="w-6 h-6" />
          <h2 className="text-2xl">Khách đã đến</h2>
        </div>
        <p className="text-green-100">
          Tổng số: <span className="text-xl">{visitors.length}</span> khách
        </p>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <AnimatePresence initial={false}>
          {visitors.map((visitor, index) => {
            return (
              <motion.div
                key={visitor.id}
                initial={{ opacity: 0, x: -50, height: 0 }}
                animate={{ opacity: 1, x: 0, height: "auto" }}
                exit={{ opacity: 0, x: 50, height: 0 }}
                transition={{
                  duration: 0.4,
                  ease: "easeOut",
                  delay: index < 3 ? index * 0.1 : 0,
                }}
                className="bg-gradient-to-br from-purple-50 via-pink-50 to-white rounded-2xl p-4 shadow-md hover:shadow-lg transition-shadow border border-purple-100 relative"
              >
                <div className="flex items-start gap-4">
                  {/* Face Image */}
                  <div className="flex-shrink-0 relative">
                    <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-purple-200 shadow-sm ring-2 ring-purple-100 relative">
                      <ImageWithFallback
                        src={visitor.faceImage}
                        alt={visitor.fullName}
                        className={`w-full h-full object-cover ${
                          visitor.isVip ? "opacity-30" : ""
                        }`}
                      />
                      {visitor.isVip && (
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-50/95 via-pink-50/95 to-white/95 backdrop-blur-sm rounded-xl" />
                      )}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 relative">
                    {visitor.isVip ? (
                      <>
                        {/* VIP: Chỉ hiển thị "Khách VIP" và thời gian */}
                        <div className="mb-2">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-gradient-to-r from-yellow-400 via-orange-400 to-pink-500 text-white shadow-md">
                            Khách VIP
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-sm text-purple-600">
                          <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                          <span>{formatTime(visitor.checkInTime)}</span>
                        </div>
                      </>
                    ) : (
                      <>
                        {/* Khách thường: Hiển thị đầy đủ thông tin */}
                        <h3 className="mb-1 truncate text-gray-900">
                          {formatNameWithGender(visitor)}
                        </h3>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-sm text-gray-600">
                            <CreditCard className="w-3.5 h-3.5 flex-shrink-0" />
                            <p className="truncate">{maskCccd(visitor.cccd)}</p>
                          </div>
                          <div className="flex items-center gap-1.5 text-sm text-gray-600">
                            <Building2 className="w-3.5 h-3.5 flex-shrink-0" />
                            <p className="truncate">
                              {visitor.organization || "—"}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 text-sm text-purple-600">
                            <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                            <span>{formatTime(visitor.checkInTime)}</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* New Badge */}
                {index === 0 && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-2 right-2"
                  >
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-lg">
                      Mới
                    </span>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {visitors.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <Users className="w-16 h-16 mb-4" />
            <p className="text-lg">Chưa có khách đến</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-gray-50 p-4 border-t border-gray-200">
        <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
          <span>Cập nhật thời gian thực</span>
        </div>
      </div>
    </div>
  );
}
