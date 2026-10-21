import type { CapacitorConfig } from "@capacitor/cli";

/**
 * JURIS — Android packaging (Capacitor).
 *
 * Architecture: the Next.js app runs as a hosted backend on Vercel
 * (server-side Gemini + Neon PostgreSQL cannot live inside an APK). The APK
 * bundles a small branded connector page (mobile/www) that automatically
 * verifies the production deployment is reachable over HTTPS and then loads
 * the real application inside the WebView. The student never enters a URL,
 * an API key, or any configuration — it just works.
 *
 * allowNavigation permits in-WebView navigation ONLY to the production host —
 * every other external link opens in the system browser (Capacitor default).
 * cleartext stays disabled: HTTPS exclusively.
 */
const config: CapacitorConfig = {
  appId: "com.juris.lawtutor",
  appName: "JURIS",
  webDir: "mobile/www",
  backgroundColor: "#07050c",
  server: {
    // Only the permanent production deployment may load inside the app.
    allowNavigation: ["juris-app-green.vercel.app"],
    cleartext: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: "#07050c",
      showSpinner: false,
      androidScaleType: "CENTER_CROP",
    },
  },
};

export default config;
