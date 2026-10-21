/**
 * Migration & security invariants:
 *   - Gemini is the sole provider; no residual Z.ai / OpenAI-compatible
 *     integration anywhere in app code or the Android wrapper.
 *   - No API key is bundled into client assets or the Android APK.
 *   - The Android connector, app id and backend configuration remain intact.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => readFileSync(path.join(ROOT, ...p), "utf8");

function walk(dir, filter, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, filter, out);
    else if (!filter || filter.test(entry)) out.push(full);
  }
  return out;
}

const CODE_FILES = [
  ...walk(path.join(ROOT, "src"), /\.(ts|tsx|css)$/),
  ...walk(path.join(ROOT, "mobile"), /\.(ts|json|html|css)$/),
  path.join(ROOT, "capacitor.config.ts"),
  path.join(ROOT, "next.config.ts"),
];

const CLIENT_DIRS = [
  path.join(ROOT, "src", "components"),
  path.join(ROOT, "src", "store"),
  path.join(ROOT, "src", "hooks"),
  path.join(ROOT, "mobile", "www"),
];

test("no residual Z.ai / OpenAI-compatible integration in app code", () => {
  const banned = [
    /z-ai-web-dev-sdk/,
    /bigmodel/,
    /\bAI_PROVIDER\b/,
    /OPENAI_API_KEY/,
    /OPENAI_BASE_URL/,
    /GLM\b/,
    /demoResponse/,
    /DEMO_QUESTIONS/,
    /@google\/generative-ai/,
  ];
  const offenders = [];
  for (const file of CODE_FILES) {
    const src = readFileSync(file, "utf8");
    for (const re of banned) {
      if (re.test(src)) offenders.push(`${path.relative(ROOT, file)} ~ ${re}`);
    }
  }
  assert.deepEqual(offenders, [], "obsolete provider references must be gone");
});

test("Gemini is the sole AI provider dependency", () => {
  const pkg = JSON.parse(read("package.json"));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  assert.ok(deps["@google/genai"], "@google/genai must be installed");
  for (const name of Object.keys(deps)) {
    assert.ok(
      !/z-ai|generative-ai|openai/i.test(name),
      `no obsolete AI SDK dependency: ${name}`
    );
  }
});

test("demo generation is fully removed", () => {
  assert.ok(!existsSync(path.join(ROOT, "src/lib/ai/demo.ts")), "demo.ts must be deleted");
  const offenders = [];
  for (const file of CODE_FILES) {
    if (/\.tsx?$/.test(file)) {
      const src = readFileSync(file, "utf8");
      if (/from ["']@\/lib\/ai\/demo["']/.test(src)) offenders.push(file);
    }
  }
  assert.deepEqual(offenders, []);
});

test("no API key in client code or the Android wrapper", () => {
  // The key's literal prefix must not appear in any tracked project file.
  const tracked = [
    ...CODE_FILES,
    path.join(ROOT, ".env.example"),
    path.join(ROOT, "README.md"),
    ...walk(path.join(ROOT, "scripts"), /\.(mjs|cjs|cmd|ps1)$/),
  ];
  for (const file of tracked) {
    const src = readFileSync(file, "utf8");
    assert.ok(!src.includes("AQ."), `${path.relative(ROOT, file)} must not contain key material`);
  }

  // Client-facing code must not reference the server env names.
  const clientFiles = CLIENT_DIRS.flatMap((d) => walk(d, /\.(ts|tsx|html|json)$/));
  const offenders = [];
  for (const file of clientFiles) {
    const src = readFileSync(file, "utf8");
    if (/GEMINI_API_KEY|NEXT_PUBLIC_GEMINI/.test(src)) offenders.push(file);
  }
  assert.deepEqual(offenders, [], "GEMINI_API_KEY may only live in server code (.env + provider)");

  // The example file must carry an empty placeholder only.
  const example = read(".env.example");
  assert.match(example, /GEMINI_API_KEY=\s*\r?\n/, ".env.example keeps an empty placeholder");
  assert.ok(!example.includes("AQ."), ".env.example must not contain a real key");
});

test("Android wrapper is intact: app id, launcher, production backend", () => {
  const cap = read("capacitor.config.ts");
  assert.ok(cap.includes('"com.juris.lawtutor"'), "application id preserved");
  assert.ok(cap.includes("appName: \"JURIS\""), "app name preserved");
  assert.ok(cap.includes('"juris-app-green.vercel.app"'), "production host is the only allowed in-WebView host");
  assert.ok(!cap.includes("trycloudflare"), "temporary tunnel hosts are gone from the allowlist");
  assert.ok(cap.includes("cleartext: false"), "cleartext stays disabled — HTTPS only");
  assert.ok(cap.includes('webDir: "mobile/www"'), "launcher web dir preserved");

  const gradle = read("android/app/build.gradle");
  assert.ok(gradle.includes('applicationId "com.juris.lawtutor"'), "Android app id preserved");
});

test("launcher auto-connects to production with zero user configuration", () => {
  const connector = read("mobile/www/index.html");
  assert.ok(connector.includes("healthCheck"), "launcher still health-checks the backend");
  assert.ok(connector.includes("https:"), "launcher still enforces HTTPS");
  assert.ok(connector.includes("location.replace(seedUrl"), "launcher auto-redirects into the app");

  // No end-user configuration of any kind:
  assert.ok(!connector.includes("url-input"), "no URL input field");
  assert.ok(!connector.includes("gear"), "no settings gear");
  assert.ok(!connector.includes("Server settings"), "no settings screen");
  assert.ok(!connector.includes("Save & connect"), "no save/connect buttons");
  assert.ok(!/localStorage\.(get|set)Item/.test(connector), "no user-stored backend address");

  const backend = JSON.parse(read("mobile/www/backend.json"));
  assert.equal(backend.currentUrl, "https://juris-app-green.vercel.app",
    "the bundled address is exactly the verified production deployment");
});
