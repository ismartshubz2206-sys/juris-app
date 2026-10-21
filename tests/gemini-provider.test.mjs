/**
 * Gemini provider unit tests — fully hermetic. The provider's client factory
 * seam is swapped for an in-memory fake, so no real API calls are made and no
 * quota is consumed.
 */

import test from "node:test";
import assert from "node:assert/strict";

const provider = await import("../src/lib/ai/provider.ts");
const {
  selectedProvider,
  generateCompletion,
  probeProvider,
  transientState,
  ProviderError,
  DEFAULT_MODEL,
  __internals,
} = provider;

/* ------------------------- hermetic fake client ------------------------- */

let genBehavior = async () => ({ text: "ok" });
const genCalls = [];

__internals.createClient = () => ({
  models: {
    generateContent: async (params) => {
      genCalls.push(structuredClone(params));
      return genBehavior();
    },
  },
});

function sdkError(status, message = "api error") {
  const e = new Error(message);
  e.status = status;
  return e;
}

/* ------------------------------ env helpers ----------------------------- */

const ENV_KEYS = ["GEMINI_API_KEY", "GEMINI_MODEL"];
let savedEnv;

test.beforeEach(() => {
  savedEnv = {};
  for (const k of ENV_KEYS) {
    savedEnv[k] = process.env[k];
    delete process.env[k];
  }
  genCalls.length = 0;
  genBehavior = async () => ({ text: "ok" });
});

test.afterEach(() => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
});

/* ------------------------------- the tests ------------------------------ */

test("without GEMINI_API_KEY the provider reports not-configured and refuses to fake", async () => {
  const info = selectedProvider();
  assert.equal(info.configured, false);
  assert.equal(info.provider, "none");
  assert.ok(info.hint.includes("GEMINI_API_KEY"), "hint names the missing env var");
  assert.equal(genCalls.length, 0, "no API call may be made while unconfigured");

  await assert.rejects(
    () => generateCompletion("SYS", [{ role: "user", content: "hi" }]),
    (err) => err instanceof ProviderError && err.code === "not-configured"
  );

  const probe = await probeProvider();
  assert.equal(probe.configured, false);
});

test("with a key set, configuration is detected and the model is configurable", async () => {
  process.env.GEMINI_API_KEY = "test-key";
  let info = selectedProvider();
  assert.equal(info.configured, true);
  assert.equal(info.provider, "gemini");
  assert.equal(info.model, DEFAULT_MODEL, "defaults to the built-in fast model");
  assert.equal(DEFAULT_MODEL, "gemini-3.5-flash-lite");

  process.env.GEMINI_MODEL = "gemini-3.8-flash";
  info = selectedProvider();
  assert.equal(info.model, "gemini-3.8-flash", "GEMINI_MODEL overrides the default");

  const probe = await probeProvider();
  assert.equal(probe.configured, true);
  assert.equal(probe.model, "gemini-3.8-flash");
  assert.equal(genCalls.length, 0, "status probing must not consume quota");
});

test("responses are mapped as expected: system prompt, history roles, trimmed text", async () => {
  process.env.GEMINI_API_KEY = "test-key";
  genBehavior = async () => ({ text: "  Consideration is the price of a promise.  \n" });

  const reply = await generateCompletion("SYSTEM INSTRUCTIONS", [
    { role: "user", content: "Q1" },
    { role: "assistant", content: "A1" },
    { role: "user", content: "Q2" },
  ]);

  assert.equal(reply, "Consideration is the price of a promise.");
  assert.equal(genCalls.length, 1);
  const call = genCalls[0];
  assert.equal(call.model, DEFAULT_MODEL);
  assert.equal(call.config.systemInstruction, "SYSTEM INSTRUCTIONS", "JURIS system prompt is sent");
  assert.equal(call.config.temperature, 0.6, "sensible default temperature");
  assert.deepEqual(
    call.contents.map((c) => c.role),
    ["user", "model", "user"],
    "assistant turns map to Gemini's 'model' role"
  );
  assert.deepEqual(
    call.contents.map((c) => c.parts[0].text),
    ["Q1", "A1", "Q2"]
  );
});

test("empty responses are detected, retried once, then reported honestly", async () => {
  process.env.GEMINI_API_KEY = "test-key";
  genBehavior = async () => ({ text: "" });
  await assert.rejects(
    () => generateCompletion("SYS", [{ role: "user", content: "hi" }]),
    (err) => err instanceof ProviderError && err.code === "empty"
  );
  assert.equal(genCalls.length, 3, "empty is retried up to three attempts");
});

test("authentication failures map to 'auth' and are never faked or retried", async () => {
  process.env.GEMINI_API_KEY = "bad-key";
  genBehavior = async () => {
    throw sdkError(401, "API key not valid");
  };
  await assert.rejects(
    () => generateCompletion("SYS", [{ role: "user", content: "hi" }]),
    (err) => err instanceof ProviderError && err.code === "auth"
  );
  assert.equal(genCalls.length, 1, "auth errors are not retried");
});

test("quota / rate-limit errors map to 'rate-limited' and surface a transient state", async () => {
  process.env.GEMINI_API_KEY = "test-key";
  genBehavior = async () => {
    throw sdkError(429, "RESOURCE_EXHAUSTED: quota exceeded");
  };
  await assert.rejects(
    () => generateCompletion("SYS", [{ role: "user", content: "hi" }]),
    (err) => err instanceof ProviderError && err.code === "rate-limited"
  );
  assert.equal(genCalls.length, 3, "rate limits get exponential-backoff retries");
  assert.equal(transientState(), "rate-limited", "status endpoint can report it");
});

test("model-not-found (404) maps to a clear server configuration error", async () => {
  process.env.GEMINI_API_KEY = "test-key";
  genBehavior = async () => {
    throw sdkError(404, "model not found");
  };
  await assert.rejects(
    () => generateCompletion("SYS", [{ role: "user", content: "hi" }]),
    (err) =>
      err instanceof ProviderError && err.code === "server" && /model/i.test(err.message)
  );
  assert.equal(genCalls.length, 1, "permanent model errors are not retried");
});

test("provider 5xx errors map to 'server' and get one retry; network failures to 'network'", async () => {
  process.env.GEMINI_API_KEY = "test-key";
  genBehavior = async () => {
    throw sdkError(503, "backend overloaded");
  };
  await assert.rejects(
    () => generateCompletion("SYS", [{ role: "user", content: "hi" }]),
    (err) => err instanceof ProviderError && err.code === "server"
  );
  assert.equal(genCalls.length, 3, "5xx provider errors are retried with backoff (Google recommends it for 503)");

  genCalls.length = 0;
  genBehavior = async () => {
    throw new TypeError("fetch failed");
  };
  await assert.rejects(
    () => generateCompletion("SYS", [{ role: "user", content: "hi" }]),
    (err) => err instanceof ProviderError && err.code === "network"
  );
  assert.equal(genCalls.length, 3, "network errors are retried with backoff");
});

test("no secret material is ever embedded in provider responses", async () => {
  process.env.GEMINI_API_KEY = "AQ.super-secret-value";
  genBehavior = async () => ({ text: "reply" });
  const reply = await generateCompletion("SYS", [{ role: "user", content: "hi" }]);
  assert.ok(!reply.includes("AQ.super-secret-value"));
  const probe = await probeProvider();
  assert.ok(!JSON.stringify(probe).includes("AQ.super-secret-value"));
});
