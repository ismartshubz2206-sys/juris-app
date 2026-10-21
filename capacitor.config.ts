import type { CapacitorConfig } from "@capacitor/cli";

/**
 * JURIS — Android packaging (Capacitor).
 *
 * Architecture: the Next.js app runs as a hosted backend (server-side AI +
 * Prisma/SQLite cannot live inside an APK). The APK bundles a small branded
 * connector page (mobile/www) that verifies the backend is reachable over
 * HTTPS and then loads the real application inside the WebView.
 *
 * allowNavigation permits in-WebView navigation only to the backend hosts —
 * every other external link still opens in the system browser (Capacitor
 * default). Wildcards are supported by Capacitor's HostMask matcher.
 */
const config: CapacitorConfig = {
  appId: "com.juris.lawtutor",
  appName: "JURIS",
  webDir: "mobile/www",
  backgroundColor: "#07050c",
  server: {
    // Quick tunnels are used for the hosted backend; any *.trycloudflare.com
    // URL is permitted so a restarted tunnel works without an APK rebuild.
    // For a permanent domain (e.g. juris.example.com) add it here, or ask the
    // app's user to change the address from the connector's settings screen.
    allowNavigation: ["*.trycloudflare.com"],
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
