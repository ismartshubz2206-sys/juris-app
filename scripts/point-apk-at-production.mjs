/**
 * Points the Android app at the permanent production deployment.
 *
 *   node scripts/point-apk-at-production.mjs https://<project>.vercel.app
 *
 * Updates:
 *   - mobile/www/backend.json  (the URL the launcher connects to)
 *   - capacitor.config.ts      (adds the host to server.allowNavigation so the
 *                                WebView may open it in-app)
 * then rebuilds the debug APK via scripts/build-apk.cmd.
 *
 * Note: the in-app settings gear was removed in the final build — the launcher
 * connects automatically, so a URL change requires this script + rebuild.
 */
import fs from "node:fs";

const raw = process.argv[2];
const url = raw?.replace(/\/+$/, "");
if (!url || !/^https:\/\/[a-z0-9.-]+$/i.test(url)) {
  console.error("Usage: node scripts/point-apk-at-production.mjs https://<project>.vercel.app");
  process.exit(1);
}
const host = new URL(url).host;

// --- mobile/www/backend.json ------------------------------------------------
const bjPath = "mobile/www/backend.json";
const backendJson = JSON.parse(fs.readFileSync(bjPath, "utf8"));
backendJson.currentUrl = url;
fs.writeFileSync(bjPath, JSON.stringify(backendJson, null, 2) + "\n");
console.log(`backend.json  -> ${url}`);

// --- capacitor.config.ts (allowNavigation) ----------------------------------
const cfgPath = "capacitor.config.ts";
let cfg = fs.readFileSync(cfgPath, "utf8");
if (!cfg.includes(`"${host}"`)) {
  const updated = cfg.replace(
    /allowNavigation: \[([^\]]*)\]/,
    (_m, inner) =>
      `allowNavigation: [${inner.trim()}${inner.trim() ? ", " : ""}"${host}"]`
  );
  if (updated === cfg) {
    console.error("Could not update allowNavigation in capacitor.config.ts — edit it manually.");
    process.exit(1);
  }
  cfg = updated;
  fs.writeFileSync(cfgPath, cfg);
  console.log(`allowNavigation -> added "${host}"`);
} else {
  console.log(`allowNavigation -> "${host}" already present`);
}
console.log("Now rebuilding the APK…");
