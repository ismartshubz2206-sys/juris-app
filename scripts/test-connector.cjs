/**
 * Offline harness that executes the real launcher script from
 * mobile/www/index.html against a minimal DOM shim, so we can verify the
 * automatic launch logic without an emulator. Run ONE test per invocation
 * for clean global isolation:
 *
 *   node scripts/test-connector.cjs happy   -> seeded production URL reachable  -> location.replace
 *   node scripts/test-connector.cjs error   -> seeded URL unroutable (TEST-NET) -> error view
 */
const fs = require("node:fs");
const path = require("node:path");

const mode = process.argv[2];
if (mode !== "happy" && mode !== "error") {
  console.error("usage: node scripts/test-connector.cjs happy|error");
  process.exit(2);
}

const ROOT = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "mobile", "www", "index.html"), "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const seed = JSON.parse(fs.readFileSync(path.join(ROOT, "mobile", "www", "backend.json"), "utf8"));

// In error mode the harness overrides the seed with an unroutable TEST-NET
// address (https://192.0.2.1) — the launcher must show its retry view and
// never redirect. No user-facing configuration exists anymore.
const seedOverride = mode === "error" ? "https://192.0.2.1" : null;

const shown = [];
const els = {};
for (const id of ["connecting", "error", "status", "retry"]) {
  els[id] = {
    id,
    textContent: "",
    classList: { toggle: (cls, hide) => { if (cls === "hidden" && !hide) shown.push(id); } },
    addEventListener() {},
    focus() {},
  };
}

global.document = { getElementById: (id) => els[id] };
global.localStorage = {
  _s: { "juris.backendUrl": "https://stale-legacy-address.example" },
  getItem(k) { return this._s[k] ?? null; },
  setItem(k, v) { this._s[k] = v; },
  removeItem(k) { delete this._s[k]; },
};

let redirected = null;
global.window = {
  addEventListener() {},
  location: { replace: (u) => { redirected = u; } },
};

const realFetch = global.fetch;
global.fetch = (u, o) => {
  if (u === "backend.json") {
    return Promise.resolve({
      json: async () => ({ currentUrl: seedOverride ?? seed.currentUrl }),
    });
  }
  return realFetch(u, o);
};

function verdict(reason) {
  const ok = mode === "happy"
    ? redirected === seed.currentUrl + "/"
    : shown.includes("error") && redirected === null;
  console.log(`[${mode}-path] ${ok ? "PASS" : "FAIL"}`);
  console.log(`  reason: ${reason}; redirected: ${redirected ?? "none"}; views: ${[...new Set(shown)].join(", ") || "none"}`);
  process.exit(ok ? 0 : 1);
}

setTimeout(() => verdict("timeout-25s"), 25_000).unref?.();
setInterval(() => {
  if (mode === "happy" ? redirected : shown.includes("error")) {
    verdict(mode === "happy" ? "redirect" : "error-view-shown");
  }
}, 250).unref?.();
process.on("beforeExit", () => verdict("event-loop-drained"));

new Function(script).call(global.window);

