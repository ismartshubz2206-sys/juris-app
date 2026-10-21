/**
 * Focused tests for the personalised home-screen greeting:
 *   - time bands + warm, emoji'd variants for every period
 *   - nickname ("Mesup") inclusion in the primary greeting
 *   - deterministic, daily-stable selection (never new randomness per render)
 *   - occasional (~10–15%) affectionate surprise line
 *   - hydration-safe rendering architecture
 *   - preservation of the existing home screen & navigation
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => readFileSync(path.join(ROOT, ...p), "utf8");

const { bandForHour, dailyGreeting, GREETINGS, SUBTITLES, RARE_SUBTITLES, NICKNAME } =
  await import("../src/lib/greetings.ts");

const at = (y, m, d, h) => new Date(y, m - 1, d, h, 30);

test("time bands match the required local-hour periods", () => {
  assert.equal(bandForHour(0), "night");
  assert.equal(bandForHour(4), "night");
  assert.equal(bandForHour(5), "morning");
  assert.equal(bandForHour(11), "morning");
  assert.equal(bandForHour(12), "afternoon");
  assert.equal(bandForHour(16), "afternoon");
  assert.equal(bandForHour(17), "evening");
  assert.equal(bandForHour(20), "evening");
  assert.equal(bandForHour(21), "night");
  assert.equal(bandForHour(23), "night");
});

test("every band has a Mesup primary greeting and warm, emoji'd variants", () => {
  const emoji = /\p{Extended_Pictographic}/u;
  for (const band of Object.keys(GREETINGS)) {
    const pool = GREETINGS[band];
    assert.ok(pool.length >= 4, `${band}: a small selection of variants`);
    assert.ok(pool[0].includes(NICKNAME), `${band}: primary greeting includes ${NICKNAME}`);
    for (const g of pool) {
      assert.ok(emoji.test(g), `${band}: every greeting carries an emoji`);
    }
  }
});

test("the daily greeting always comes from the current band's pool", () => {
  for (const [y, m, d] of [[2026, 10, 21], [2026, 1, 1], [2027, 3, 15]]) {
    for (const h of [0, 6, 13, 18, 22]) {
      const { band, greeting } = dailyGreeting(at(y, m, d, h));
      assert.ok(GREETINGS[band].includes(greeting), `${band} pool contains its own greeting`);
    }
  }
});

test("selection is deterministic — the same moment always yields the same result", () => {
  const first = dailyGreeting(at(2026, 10, 21, 9));
  for (let i = 0; i < 25; i++) {
    assert.deepEqual(dailyGreeting(at(2026, 10, 21, 9)), first);
  }
});

test("the subtitle is stable for the whole local day (no per-render randomness)", () => {
  const subtitle = dailyGreeting(at(2026, 10, 21, 12)).subtitle;
  for (const h of [0, 3, 5, 9, 12, 15, 17, 19, 21, 23]) {
    assert.equal(dailyGreeting(at(2026, 10, 21, h)).subtitle, subtitle);
  }
});

test("the rare 'I miss u' line appears only occasionally (~10–15% of days)", () => {
  let rare = 0;
  const total = 1200;
  for (let i = 0; i < total; i++) {
    const g = dailyGreeting(new Date(2020, 0, 1 + i, 12, 0));
    if (g.isRare) {
      rare++;
      assert.ok(RARE_SUBTITLES.includes(g.subtitle), "rare days draw from the rare pool");
    } else {
      assert.ok(SUBTITLES.includes(g.subtitle), "normal days draw from the everyday pool");
    }
  }
  const pct = (rare / total) * 100;
  assert.ok(pct >= 9 && pct <= 17, `rare-line frequency ≈10–15% (measured ${pct.toFixed(1)}%)`);
  assert.ok(RARE_SUBTITLES.some((s) => s.includes("I miss u a little extra today")),
    "the exact affectionate line exists in the rare pool");
});

test("the greetings module is pure — no Math.random, no Date.now, no storage", () => {
  const src = read("src/lib/greetings.ts");
  assert.ok(!src.includes("Math.random"), "no render-time randomness");
  assert.ok(!src.includes("Date.now"), "no hidden clock reads inside the module");
  assert.ok(!src.includes("localStorage"), "no storage dependency");
});

test("HomeView renders the greeting safely (client-only mount, low-frequency refresh)", () => {
  const home = read("src/components/juris/HomeView.tsx");
  assert.ok(home.includes("dailyGreeting"), "uses the pure greetings module");
  assert.ok(home.includes("setInterval(tick, 60_000)"), "refreshes at most once a minute");
  assert.ok(!home.includes("Math.random"), "no per-render randomness in the view");
  // The store's hydrate gate keeps HomeView client-only → no SSR/hydration mismatch.
  const shell = read("src/components/juris/JurisApp.tsx");
  assert.ok(shell.includes("if (!hydrated)"), "home renders only after client hydration");
});

test("existing home screen and navigation are preserved", () => {
  const home = read("src/components/juris/HomeView.tsx");
  assert.ok(home.includes("{dateLabel}"), "date/day display kept");
  assert.match(home, /aria-label="Read the personal note"/, "heart icon kept");
  assert.ok(home.includes('navigate("welcome")'), "heart opens the personal note");
  assert.ok(home.includes('navigate("settings")'), "settings button kept");
  assert.ok(home.includes("personal.subtitle"), "affectionate subtitle beneath the greeting");
  const note = read("src/components/juris/WelcomeNote.tsx");
  assert.ok(note.includes("DEFAULT_WELCOME_NOTE"), "welcome message unchanged");
});
