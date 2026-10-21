"use client";

/**
 * JURIS app store — view routing, onboarding, AI status, subject selection.
 * Single-page app shell: the only route is "/", all views are client state.
 */

import { create } from "zustand";
import { api } from "@/lib/api";
import { STORAGE_KEYS } from "@/lib/constants";

export type View =
  | "home"
  | "tutor"
  | "subjects"
  | "quiz"
  | "progress"
  | "notes"
  | "settings"
  | "welcome";

export interface AIStatus {
  configured: boolean;
  provider: string;
  model: string;
  hint?: string;
  /** Transient service state reported by the server (e.g. "rate-limited"). */
  state?: string | null;
}

interface AppState {
  hydrated: boolean;
  onboarded: boolean;
  /** "boot" (full, first launch or replay) | "splash" (quick) | "welcome" | "app" */
  gate: "boot" | "splash" | "welcome" | "app";
  /** After boot completes: where to go ("welcome" for first launch, "app" otherwise). */
  view: View;
  stack: View[];
  aiStatus: AIStatus | null;
  subjects: string[];
  replayRequested: boolean;
  /** Tutor entry preferences set by home shortcuts (mode/subject/marks). */
  tutorPreset: { mode?: string; subject?: string | null; marks?: number | null } | null;

  hydrate: () => Promise<void>;
  setGate: (gate: AppState["gate"]) => void;
  finishBoot: () => void;
  completeOnboarding: () => Promise<void>;
  requestReplay: () => void;
  clearReplay: () => void;
  navigate: (view: View, opts?: { tutorPreset?: AppState["tutorPreset"] }) => void;
  clearTutorPreset: () => void;
  back: () => void;
  canGoBack: () => boolean;
  refreshAiStatus: () => Promise<void>;
  refreshSubjects: (selected?: string[]) => Promise<void>;
  toggleSubject: (subject: string) => Promise<void>;
}

const HOME: View = "home";
const ROOT_VIEWS = new Set<View>(["home", "tutor", "quiz", "progress", "settings"]);

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  onboarded: false,
  gate: "boot",
  view: HOME,
  stack: [HOME],
  aiStatus: null,
  subjects: [],
  replayRequested: false,
  tutorPreset: null,

  hydrate: async () => {
    if (get().hydrated) return;

    let onboarded = false;
    try {
      onboarded = window.localStorage.getItem(STORAGE_KEYS.onboarded) === "1";
    } catch {
      /* storage unavailable */
    }

    // Server remembers onboarding too, so the note isn't re-shown after a
    // reinstall or device switch. The note text itself is a fixed constant.
    try {
      const data = await api<{ settings: { onboarded: string } }>("/api/settings");
      if (data.settings.onboarded === "1") onboarded = true;
    } catch {
      /* local flag still applies */
    }

    set({
      hydrated: true,
      onboarded,
      gate: onboarded ? "splash" : "boot",
    });

    void get().refreshAiStatus();
    void get().refreshSubjects();
  },

  finishBoot: () => {
    const { onboarded, replayRequested } = get();
    if (replayRequested) {
      set({ gate: "welcome", replayRequested: false });
      return;
    }
    set({ gate: onboarded ? "app" : "welcome" });
  },

  setGate: (gate) => set({ gate }),

  completeOnboarding: async () => {
    set({ onboarded: true, gate: "app", view: HOME, stack: [HOME] });
    try {
      window.localStorage.setItem(STORAGE_KEYS.onboarded, "1");
    } catch {
      /* ignore */
    }
    try {
      await api("/api/settings", { method: "PUT", body: { onboarded: "1" } });
    } catch {
      /* local flag still applies */
    }
  },

  requestReplay: () => set({ replayRequested: true, gate: "boot" }),

  clearReplay: () => set({ replayRequested: false }),

  navigate: (view, opts) => {
    const current = get().view;
    if (view === current && !opts?.tutorPreset) return;

    // Tab-level views reset the stack; sub-views stack on top.
    const stack = ROOT_VIEWS.has(view) ? [view] : [...get().stack, view];
    set({
      view,
      stack,
      tutorPreset: opts?.tutorPreset ?? (view === "tutor" ? null : get().tutorPreset),
    });

    // Mirror onto browser history so the Android back gesture works naturally.
    try {
      window.history.pushState({ juris: stack.length }, "");
    } catch {
      /* ignore */
    }
  },

  clearTutorPreset: () => set({ tutorPreset: null }),

  back: () => {
    const { stack } = get();
    if (stack.length <= 1) return;
    const next = stack.slice(0, -1);
    set({ view: next[next.length - 1], stack: next });
  },

  canGoBack: () => get().stack.length > 1,

  refreshAiStatus: async () => {
    try {
      const status = await api<AIStatus>("/api/ai-status");
      set({ aiStatus: status });
    } catch {
      set({
        aiStatus: { configured: false, provider: "none", model: "", hint: "Status unknown." },
      });
    }
  },

  refreshSubjects: async (selected) => {
    if (selected) {
      set({ subjects: selected });
      return;
    }
    try {
      const data = await api<{ selected: string[] }>("/api/subjects");
      set({ subjects: data.selected });
    } catch {
      /* keep current */
    }
  },

  toggleSubject: async (subject) => {
    try {
      const data = await api<{ selected: string[] }>("/api/subjects", {
        method: "POST",
        body: { subject },
      });
      set({ subjects: data.selected });
    } catch {
      throw new Error("Couldn't update subjects. Please try again.");
    }
  },
}));
