import { useEffect, useState } from "react";
import { WelcomeDisplay } from "./components/WelcomeDisplay";
import { VisitorsList } from "./components/VisitorsList";
import { useVisitorStore } from "./store/visitor.store";
import { initSocket, disconnectSocket } from "./lib/socket";
import { autoLogin } from "./services/auth.service";
import { isAuthenticated } from "./utils/auth";
import banner from "./assets/2611.jpg";
// Export Visitor type để các component khác có thể sử dụng
export type { Visitor } from "./types/visitor.types";

export default function App() {
  const { visitors, currentVisitor, isLoading, error, fetchVisitors } =
    useVisitorStore();

  const [isAuthenticating, setIsAuthenticating] = useState(true);

  // Khởi tạo authentication, socket và fetch data khi component mount
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Bước 1: Kiểm tra và đăng nhập nếu cần
        if (!isAuthenticated()) {
          console.log("[App] No token found, attempting auto login...");
          setIsAuthenticating(true);
          const loginSuccess = await autoLogin();

          if (!loginSuccess) {
            console.error("[App] Auto login failed");
            setIsAuthenticating(false);
            return;
          }
        } else {
          console.log("[App] Token found, skipping login");
        }

        setIsAuthenticating(false);

        // Bước 2: Khởi tạo socket connection
        try {
          await initSocket();
        } catch (error) {
          console.error("[App] Failed to initialize SignalR:", error);
        }

        // Bước 3: Fetch danh sách visitors
        fetchVisitors();
      } catch (error) {
        console.error("[App] Initialization error:", error);
        setIsAuthenticating(false);
      }
    };

    initializeApp();

    // Cleanup: disconnect socket khi unmount
    return () => {
      disconnectSocket();
    };
  }, [fetchVisitors]);

  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat "
      style={{
        transform: "translateY(0px)",
        backgroundImage: `url(${banner})`,
        backgroundSize: "contain",
        backgroundPosition: "center center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Header */}

      <div className="max-w-[1920px] mx-auto p-8 absolute right-0 left-0 bottom-0">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 ">
          {/* Welcome Display - Takes 2/3 of the space */}
          <div className="lg:col-span-2">
            <WelcomeDisplay visitor={currentVisitor} />
          </div>

          {/* Visitors List - Takes 1/3 of the space */}
          <div className="lg:col-span-1">
            <VisitorsList visitors={visitors} />
          </div>
        </div>
      </div>

      {/* Footer */}
      {/* <footer className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-sm border-t border-gray-200 py-3 px-8">
        <div className="max-w-[1920px] mx-auto flex justify-between items-center text-sm text-gray-600">
          <div>© 2025 AI Face Recognition System</div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>Camera AI đang hoạt động</span>
          </div>
        </div>
      </footer> */}
    </div>
  );
}
