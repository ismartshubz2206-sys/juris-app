/**
 * Focused tests for the personal welcome message and onboarding flows:
 *   1. The message is exactly the original text (guards accidental edits).
 *   2. It is not editable anywhere (Settings editor removed; API removed).
 *   3. It still appears on first launch, and on later launches the user goes
 *      straight to the app after the quick splash.
 *   4. The heart icon on Home still opens the same message.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => readFileSync(path.join(ROOT, ...p), "utf8");

const EXPECTED_NOTE = `Hey, my favourite person. ❤️

I made this little space just for you.

I know some subjects can feel difficult sometimes, and there might be days when everything seems confusing. But I want you to remember something: you don't have to understand everything at once, and you never have to be perfect to make progress.

This little companion is here to help you learn, one topic at a time, at your own pace.

Whenever something feels difficult, take a breath and try again. You're capable of learning so much more than you realise.

And whenever you feel like giving up, remember that someone out here believes in you, is proud of you, and wants to see you achieve everything you've ever dreamed of.

That someone is me the annoying Shubham always remember that whatever the situation this stupid annoying Shubz will always be with you forever❤️

Now, let's learn something new, one little step at a time.

You've got this Mesup, my favourite human. 🫶🏻`;

function extractNoteFromConstants() {
  const src = read("src/lib/constants.ts");
  const m = src.match(/DEFAULT_WELCOME_NOTE = `([\s\S]*?)`;/);
  assert.ok(m, "DEFAULT_WELCOME_NOTE must exist as a template literal in constants.ts");
  return m[1];
}

test("the personal message is exactly the original text", () => {
  assert.equal(extractNoteFromConstants(), EXPECTED_NOTE);
});

test("the message is not editable from Settings (editor fully removed)", () => {
  const sv = read("src/components/juris/SettingsView.tsx");
  assert.ok(!sv.includes("Textarea"), "Settings must not contain a note editor textarea");
  assert.ok(!sv.includes("noteDraft"), "Settings must not keep note-editor state");
  assert.ok(!sv.includes("saveNote"), "Settings must not keep a note-save handler");
  assert.ok(!sv.includes("Save note"), "Settings must not render a note save button");
  assert.ok(!sv.includes("A Little Note"), "Settings must not contain the note section");
  assert.ok(!sv.includes("DEFAULT_WELCOME_NOTE"), "Settings must not import the message");
});

test("the message-editing API is gone (onboarding flag only)", () => {
  const route = read("src/app/api/settings/route.ts");
  assert.ok(!route.includes("welcomeNote"), "settings API must not handle welcomeNote");
  assert.ok(!route.includes("DEFAULT_WELCOME_NOTE"), "settings API must not return the note");
  assert.ok(route.includes("onboarded"), "settings API still handles the onboarding flag");

  const store = read("src/store/app-store.ts");
  assert.ok(!store.includes("setWelcomeNote"), "store must not expose a note setter");
  assert.ok(!store.includes("welcomeNote"), "store must not hold note state");
});

test("first launch: full boot animation, then the welcome message", () => {
  const store = read("src/store/app-store.ts");
  assert.match(store, /gate:\s*onboarded\s*\?\s*"splash"\s*:\s*"boot"/,
    "new users must get the full boot animation");
  assert.match(store, /gate:\s*onboarded\s*\?\s*"app"\s*:\s*"welcome"/,
    "first boot must finish at the welcome gate");

  const shell = read("src/components/juris/JurisApp.tsx");
  assert.match(shell, /firstLaunch=\{!onboarded\}/,
    "the welcome gate must mark first launch by onboarding state");
  assert.ok(shell.includes('gate === "welcome"'), "welcome gate must render the note");
});

test("returning users skip the note and go straight to the app", () => {
  const store = read("src/store/app-store.ts");
  assert.match(store, /gate:\s*onboarded\s*\?\s*"splash"\s*:\s*"boot"/,
    "returning users must get the quick splash");
  assert.match(store, /gate:\s*onboarded\s*\?\s*"app"\s*:\s*"welcome"/,
    "returning users must land in the app after splash");
  assert.ok(store.includes('localStorage.setItem(STORAGE_KEYS.onboarded, "1")'),
    "completing onboarding persists the flag");
  assert.match(store, /data\.settings\.onboarded === "1"/,
    "the server-side onboarding flag is still honoured after reinstalls");
});

test("the heart icon on Home opens the same original message", () => {
  const home = read("src/components/juris/HomeView.tsx");
  assert.ok(home.includes('navigate("welcome")'), "home heart must navigate to the welcome view");
  assert.match(home, /aria-label="Read the personal note"/, "the heart button must be present");

  const note = read("src/components/juris/WelcomeNote.tsx");
  assert.ok(note.includes("DEFAULT_WELCOME_NOTE"), "the note component renders the fixed constant");
  assert.ok(note.includes("Let's Begin"), "the first-launch CTA is preserved");
  assert.ok(note.includes("completeOnboarding"), "finishing the note completes onboarding");
  assert.ok(note.includes('navigate("welcome")') === false, "the note itself doesn't need changing");
});

test("intro replay stays available without duplicating onboarding", () => {
  const store = read("src/store/app-store.ts");
  assert.ok(store.includes("requestReplay"), "replay action preserved");
  assert.ok(store.includes('set({ gate: "welcome", replayRequested: false })'),
    "replay routes to the note without re-running onboarding");
  const sv = read("src/components/juris/SettingsView.tsx");
  assert.ok(sv.includes("requestReplay"), "Settings still offers intro replay");
});
