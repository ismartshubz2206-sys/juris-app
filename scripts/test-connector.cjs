/**
 * Offline harness that executes the real connector script from
 * mobile/www/index.html against a minimal DOM shim, so we can verify the
 * launch logic without an emulator. Run ONE test per invocation for clean
 * global isolation:
 *
 *   node scripts/test-connector.cjs happy   -> live seed URL -> location.replace
 *   node scripts/test-connector.cjs error   -> unreachable URL -> error view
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

const storedUrl = mode === "error" ? "https://192.0.2.1" : null; // TEST-NET-1: guaranteed unroutable
const store = storedUrl ? { "juris.backendUrl": storedUrl } : {};

const shown = [];
const els = {};
for (const id of ["connecting", "error", "settings", "status", "url-input", "gear", "retry", "open-settings", "save", "reset", "tried-url"]) {
  els[id] = {
    id,
    textContent: "",
    value: "",
    style: {},
    classList: { toggle: (cls, hide) => { if (cls === "hidden" && !hide) shown.push(id); } },
    addEventListener() {},
    focus() {},
  };
}

global.document = { getElementById: (id) => els[id] };
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = v; },
  removeItem: (k) => { delete store[k]; },
};

let redirected = null;
global.window = {
  addEventListener() {},
  location: { replace: (u) => { redirected = u; } },
};

const realFetch = global.fetch;
global.fetch = (u, o) => {
  if (u === "backend.json") return Promise.resolve({ json: async () => seed });
  return realFetch(u, o);
};

const expect = mode === "happy" ? seed.currentUrl + "/" : null;

function verdict(reason) {
  const ok = expect ? redirected === expect : shown.includes("error") && redirected === null;
  console.log(`[${mode}-path] ${ok ? "PASS" : "FAIL"}`);
  console.log(`  reason: ${reason}; redirected: ${redirected ?? "none"}; views: ${[...new Set(shown)].join(", ") || "none"}`);
  process.exit(ok ? 0 : 1);
}

// Safety net: never hang forever.
setTimeout(() => verdict("timeout-25s"), 25_000).unref?.();
// Keep the process alive until the connector's async work settles.
setInterval(() => {
  if (expect ? redirected : shown.includes("error")) {
    verdict(expect ? "redirect" : "error-view-shown");
  }
}, 250).unref?.();
process.on("beforeExit", () => verdict("event-loop-drained"));

new Function(script).call(global.window);
