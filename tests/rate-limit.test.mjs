/**
 * Unit tests for the Gemini-quota rate limiter. Pure logic, no network,
 * no quota consumption.
 */

import test from "node:test";
import assert from "node:assert/strict";

const { checkRateLimit, clientIpFrom, resetRateLimits } = await import(
  "../src/lib/rate-limit.ts"
);

test.beforeEach(() => {
  resetRateLimits();
  delete process.env.AI_RATE_LIMIT_PER_MINUTE;
  delete process.env.AI_RATE_LIMIT_PER_DAY;
});

test.afterEach(() => {
  delete process.env.AI_RATE_LIMIT_PER_MINUTE;
  delete process.env.AI_RATE_LIMIT_PER_DAY;
});

test("allows requests up to the per-minute limit, then denies with a short retry", () => {
  const limit = { perMinute: 3, perDay: 100 };
  assert.equal(checkRateLimit("ip:1", limit).allowed, true);
  assert.equal(checkRateLimit("ip:1", limit).allowed, true);
  const third = checkRateLimit("ip:1", limit);
  assert.equal(third.allowed, true);
  assert.equal(third.remainingMinute, 0);

  const denied = checkRateLimit("ip:1", limit);
  assert.equal(denied.allowed, false);
  assert.ok(denied.retryAfterSec >= 1 && denied.retryAfterSec <= 60,
    "minute denials suggest a retry within the next minute");
});

test("per-day limit denies with a long retry window", () => {
  const limit = { perMinute: 1000, perDay: 2 };
  checkRateLimit("ip:2", limit);
  checkRateLimit("ip:2", limit);
  const denied = checkRateLimit("ip:2", limit);
  assert.equal(denied.allowed, false);
  assert.ok(denied.retryAfterSec > 60, "day denials suggest waiting longer than a minute");
});

test("counters are independent per key", () => {
  const limit = { perMinute: 1, perDay: 100 };
  assert.equal(checkRateLimit("ip:3", limit).allowed, true);
  assert.equal(checkRateLimit("ip:4", limit).allowed, true, "different key has its own bucket");
  assert.equal(checkRateLimit("ip:3", limit).allowed, false);
});

test("environment overrides are respected", () => {
  process.env.AI_RATE_LIMIT_PER_MINUTE = "2";
  assert.equal(checkRateLimit("ip:5", { perMinute: 999 }).allowed, true);
  assert.equal(checkRateLimit("ip:5", { perMinute: 999 }).allowed, true);
  assert.equal(checkRateLimit("ip:5", { perMinute: 999 }).allowed, false,
    "AI_RATE_LIMIT_PER_MINUTE caps regardless of call-site defaults");
});

test("clientIpFrom reads the first x-forwarded-for entry and falls back safely", () => {
  const req = new Request("https://juris.test/api/chat", {
    headers: { "x-forwarded-for": "203.0.113.9, 70.41.3.18" },
  });
  assert.equal(clientIpFrom(req), "203.0.113.9");

  const bare = new Request("https://juris.test/api/chat");
  assert.equal(clientIpFrom(bare), "unknown");
});
