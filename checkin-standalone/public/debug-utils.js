// 🧪 DEBUGGING UTILITIES - Copy & Paste into Browser Console
// This helps quickly diagnose manual capture video issues

// ============================================
// 1. CHECK REDUX STATE
// ============================================
window.checkReduxState = () => {
  const state = window.__REDUX_DEVTOOLS_EXTENSION__
    ? JSON.parse(sessionStorage.getItem("persist:root"))
    : null;

  if (!state) {
    console.log("❌ Cannot access Redux state directly");
    console.log("💡 Try using Redux DevTools Extension instead");
    return;
  }

  const captureSession = JSON.parse(state.CaptureSession);
  console.log(
    "%c========== REDUX STATE ==========",
    "color: #4caf50; font-weight: bold"
  );
  console.log("📊 CaptureSession:", {
    isActive: captureSession.isActive,
    mode: captureSession.mode,
    sessionId: captureSession.sessionId,
    captureDelayMs: captureSession.captureDelayMs,
    hasCapturedImage: !!captureSession.capturedImage.base64,
    capturedImageSource: captureSession.capturedImage.source,
    isRetaking: captureSession.isRetaking,
  });
};

// ============================================
// 2. CHECK VIDEO URL
// ============================================
window.checkVideoUrl = () => {
  const url = "http://127.0.0.1:5000/video_feed";
  console.log(
    "%c========== VIDEO URL ==========",
    "color: #2196F3; font-weight: bold"
  );
  console.log("📹 Video Feed URL:", url);
  console.log("✅ Testing connection to video feed...");

  fetch(url, { method: "HEAD" })
    .then((res) => {
      console.log("✅ Video feed responds:", {
        status: res.status,
        statusText: res.statusText,
        contentType: res.headers.get("content-type"),
      });
    })
    .catch((err) => {
      console.error("❌ Video feed error:", err.message);
      console.log(
        "💡 Face-server might not be running on http://127.0.0.1:5000"
      );
    });
};

// ============================================
// 3. CHECK COMPONENT PROPS
// ============================================
window.checkVideoStreamProps = () => {
  console.log(
    "%c========== VIDEOSTREAM PROPS ==========",
    "color: #FF9800; font-weight: bold"
  );
  console.log("📐 Video settings:");
  console.log({
    faceServerUrl: "http://127.0.0.1:5000",
    videoFeedUrl: "http://127.0.0.1:5000/video_feed",
    cameraWidth: 340,
    cameraHeight: 340,
    avatarSize: 340,
  });
};

// ============================================
// 4. CHECK SHOULD SHOW VIDEO LOGIC
// ============================================
window.checkVideoDisplayLogic = () => {
  console.log(
    "%c========== VIDEO DISPLAY LOGIC ==========",
    "color: #9C27B0; font-weight: bold"
  );

  // Simulate the logic from CheckinOut.js
  const hasCardData = false; // No card data in manual mode
  const hasCapturedImage = false; // No captured image yet
  const isManualModeActive = true; // Assume manual mode active

  const shouldShowVideo =
    (hasCardData || isManualModeActive) && !hasCapturedImage;

  console.log("📊 Logic breakdown:");
  console.log({
    hasCardData,
    isManualModeActive,
    hasCapturedImage,
    shouldShowVideo: shouldShowVideo ? "✅ TRUE" : "❌ FALSE",
    formula: "(hasCardData || isManualModeActive) && !hasCapturedImage",
  });

  if (shouldShowVideo) {
    console.log("✅ Video SHOULD be displayed");
  } else {
    console.log("❌ Video SHOULD NOT be displayed - check state values above");
  }
};

// ============================================
// 5. TRIGGER MANUAL CAPTURE TEST
// ============================================
window.triggerManualCaptureTest = () => {
  console.log(
    "%c========== TESTING MANUAL CAPTURE ==========",
    "color: #E91E63; font-weight: bold"
  );
  console.log("⏳ Simulating manual capture...");

  // This assumes Redux store is accessible through a global
  // In real app, you'd need Redux DevTools or access through component
  console.log("📝 Manual capture would:");
  console.log("  1. dispatch setCaptureDelay(1000)");
  console.log("  2. dispatch startManualCapture()");
  console.log("  3. Wait 1000ms");
  console.log("  4. Call faceServerService.startCapture()");
  console.log("  5. Render VideoStream with manual mode active");
  console.log("");
  console.log(
    "💡 Check console for logs with prefix: [FE1], [RENDER_DEBUG], [VideoStream]"
  );
};

// ============================================
// 6. CHECK FACE SERVER CONNECTION
// ============================================
window.checkFaceServerConnection = () => {
  console.log(
    "%c========== FACE SERVER CONNECTION ==========",
    "color: #FF5722; font-weight: bold"
  );

  const testUrl = "http://127.0.0.1:5000";

  console.log("🔌 Testing face-server connection...");

  fetch(testUrl, { method: "GET" })
    .then((res) => {
      console.log("✅ Face-server is running!");
      console.log({
        status: res.status,
        statusText: res.statusText,
      });
    })
    .catch((err) => {
      console.error("❌ Face-server is NOT running");
      console.error("Error:", err.message);
      console.log("");
      console.log("💡 Start face-server with:");
      console.log("  cd face-server");
      console.log("  python main.py");
    });
};

// ============================================
// 7. FULL DIAGNOSTIC
// ============================================
window.fullDiagnostic = () => {
  console.log(
    "%c" + "=".repeat(50),
    "color: #673AB7; font-size: 16px; font-weight: bold"
  );
  console.log(
    "%c🧪 FULL DIAGNOSTIC REPORT",
    "color: #673AB7; font-size: 14px; font-weight: bold"
  );
  console.log(
    "%c" + "=".repeat(50),
    "color: #673AB7; font-size: 16px; font-weight: bold"
  );
  console.log("");

  console.log("📌 Step 1: Check Face Server Connection");
  window.checkFaceServerConnection();

  console.log("\n📌 Step 2: Check Video URL");
  window.checkVideoUrl();

  console.log("\n📌 Step 3: Check Video Display Logic");
  window.checkVideoDisplayLogic();

  console.log("\n📌 Step 4: Check Component Props");
  window.checkVideoStreamProps();

  console.log("\n📌 Step 5: Check Redux State");
  window.checkReduxState();

  console.log("\n✅ Diagnostic complete!");
  console.log("💡 Check console for any ❌ errors above");
};

// ============================================
// 8. PRINT HELP
// ============================================
window.debugHelp = () => {
  console.log(
    "%c" + "=".repeat(50),
    "color: #607D8B; font-size: 16px; font-weight: bold"
  );
  console.log(
    "%c📚 DEBUGGING UTILITIES AVAILABLE",
    "color: #607D8B; font-size: 14px; font-weight: bold"
  );
  console.log(
    "%c" + "=".repeat(50),
    "color: #607D8B; font-size: 16px; font-weight: bold"
  );
  console.log("");
  console.log("Use these functions in browser console:");
  console.log("");
  console.log("1️⃣  fullDiagnostic()");
  console.log("    └─ Runs complete diagnostic check");
  console.log("");
  console.log("2️⃣  checkReduxState()");
  console.log("    └─ Shows current Redux CaptureSession state");
  console.log("");
  console.log("3️⃣  checkFaceServerConnection()");
  console.log("    └─ Tests if face-server is running");
  console.log("");
  console.log("4️⃣  checkVideoUrl()");
  console.log("    └─ Tests video_feed endpoint");
  console.log("");
  console.log("5️⃣  checkVideoDisplayLogic()");
  console.log("    └─ Shows video display logic breakdown");
  console.log("");
  console.log("6️⃣  checkVideoStreamProps()");
  console.log("    └─ Shows VideoStream component props");
  console.log("");
  console.log("7️⃣  triggerManualCaptureTest()");
  console.log("    └─ Shows what happens during manual capture");
  console.log("");
};

// ============================================
// 9. AUTO-DISPLAY HELP ON LOAD
// ============================================
console.log(
  "%c✨ Debugging utilities loaded!",
  "color: #4CAF50; font-weight: bold"
);
console.log("💡 Type: debugHelp() for available functions");
window.debugHelp();
