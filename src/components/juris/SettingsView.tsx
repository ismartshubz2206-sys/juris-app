"use client";

/**
 * Settings — AI status, experience, data, about.
 *
 * The personal note is a fixed constant and has no editor here; the AI status
 * is informational only — end users are never asked for an API key (the key
 * lives in the server's environment, configured by the app owner).
 */

import { useState } from "react";
import {
  Cpu,
  Play,
  Volume2,
  VolumeX,
  Trash2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PageHeader, PageWrap, GlassCard, SectionTitle } from "./shared";
import { useAppStore } from "@/store/app-store";
import { useTutorStore } from "@/store/tutor-store";
import { ambient } from "@/lib/ambient";
import { api } from "@/lib/api";
import { APP_VERSION, APP_TAGLINE } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function SettingsView() {
  const back = useAppStore((s) => s.back);
  const aiStatus = useAppStore((s) => s.aiStatus);
  const refreshAiStatus = useAppStore((s) => s.refreshAiStatus);
  const requestReplay = useAppStore((s) => s.requestReplay);
  const { toast } = useToast();

  const [soundOn, setSoundOn] = useState(() => ambient.isPlaying());
  const [checking, setChecking] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const toggleSound = async () => {
    if (ambient.isPlaying()) {
      ambient.stop();
      ambient.setPreference(false);
      setSoundOn(false);
    } else {
      const ok = await ambient.start();
      if (ok) {
        ambient.setPreference(true);
        setSoundOn(true);
      }
    }
  };

  const recheck = async () => {
    setChecking(true);
    await refreshAiStatus();
    setChecking(false);
  };

  const clearConversations = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    try {
      await api("/api/conversations?all=1", { method: "DELETE" });
      useTutorStore.getState().startNew();
      toast({ title: "All conversations cleared." });
    } catch {
      toast({ title: "Couldn't clear conversations.", variant: "destructive" });
    }
  };

  return (
    <PageWrap>
      <PageHeader title="Settings" subtitle="Make JURIS yours" onBack={back} />

      {/* ------------------------------ AI connection ------------------------------ */}
      <SectionTitle>AI Connection</SectionTitle>
      <GlassCard className="p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent">
            <Cpu className="h-5 w-5 text-juris-lavender" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="text-[14px] font-medium text-foreground">
                {aiStatus?.configured ? "Gemini connected" : "Gemini unavailable"}
              </p>
              {aiStatus?.configured ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden />
              ) : (
                <XCircle className="h-4 w-4 text-rose-300" aria-hidden />
              )}
            </div>
            <p className="mt-0.5 truncate text-[11.5px] text-juris-mist">
              {aiStatus ? `Google Gemini · ${aiStatus.model}` : "Checking…"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void recheck()}
            aria-label="Re-check AI status"
            className="h-9 w-9 rounded-full text-juris-mist hover:text-juris-lavender"
          >
            <RefreshCw className={cn("h-4 w-4", checking && "animate-spin")} aria-hidden />
          </Button>
        </div>

        {aiStatus?.state === "rate-limited" && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-400/[0.07] px-3 py-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-200/90" aria-hidden />
            <p className="text-[11.5px] leading-relaxed text-amber-200/90">
              The AI service was temporarily rate-limited. It usually recovers on its own within a
              moment — there is nothing you need to do.
            </p>
          </div>
        )}

        {aiStatus && !aiStatus.configured && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-400/[0.07] px-3 py-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-200/90" aria-hidden />
            <p className="text-[11.5px] leading-relaxed text-amber-200/90">
              {aiStatus.hint ??
                "The AI service isn't connected on the server right now. Nothing is needed from you — the app's owner just needs to finish the server setup."}
            </p>
          </div>
        )}
      </GlassCard>

      {/* ------------------------------ Experience ------------------------------ */}
      <div className="mt-7">
        <SectionTitle>Experience</SectionTitle>
        <GlassCard className="divide-y divide-white/[0.06] p-0">
          <div className="flex items-center gap-3 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent">
              <Play className="h-4 w-4 text-juris-lavender" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-medium text-foreground">Replay intro animation</p>
              <p className="mt-0.5 text-[11.5px] text-juris-mist">
                The full boot sequence and the personal note
              </p>
            </div>
            <Button
              onClick={requestReplay}
              size="sm"
              variant="outline"
              className="rounded-full border-white/15 bg-transparent text-[12px] text-[#d9d3ec]"
            >
              Replay
            </Button>
          </div>
          <div className="flex items-center gap-3 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent">
              {soundOn ? (
                <Volume2 className="h-4 w-4 text-juris-lavender" aria-hidden />
              ) : (
                <VolumeX className="h-4 w-4 text-juris-lavender" aria-hidden />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-medium text-foreground">Ambient sound</p>
              <p className="mt-0.5 text-[11.5px] text-juris-mist">
                A soft, quiet hum — off by default
              </p>
            </div>
            <Switch
              checked={soundOn}
              onCheckedChange={() => void toggleSound()}
              aria-label="Toggle ambient sound"
            />
          </div>
        </GlassCard>
      </div>

      {/* ------------------------------ Data ------------------------------ */}
      <div className="mt-7">
        <SectionTitle>Data</SectionTitle>
        <GlassCard className="flex items-center gap-3 p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-500/10">
            <Trash2 className="h-4 w-4 text-rose-300" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-medium text-foreground">Clear all conversations</p>
            <p className="mt-0.5 text-[11.5px] text-juris-mist">
              Notes, topics and quiz results are kept
            </p>
          </div>
          <Button
            onClick={() => void clearConversations()}
            size="sm"
            variant="outline"
            className={cn(
              "rounded-full border text-[12px]",
              confirmClear
                ? "border-rose-300/40 bg-rose-500/10 text-rose-200"
                : "border-white/15 bg-transparent text-[#d9d3ec]"
            )}
          >
            {confirmClear ? "Tap to confirm" : "Clear"}
          </Button>
        </GlassCard>
      </div>

      {/* ------------------------------ About ------------------------------ */}
      <div className="mt-7">
        <SectionTitle>About</SectionTitle>
        <GlassCard className="p-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-juris-lavender" aria-hidden />
            <p className="text-[15px] font-semibold tracking-[0.28em] text-foreground">JURIS</p>
          </div>
          <p className="mt-1.5 font-serif text-[12.5px] italic text-juris-mist">{APP_TAGLINE}</p>
          <div className="mt-4 space-y-2 text-[11.5px] leading-relaxed text-juris-mist">
            <p>
              <span className="font-medium text-[#d9d3ec]">Version {APP_VERSION} · </span>
              A personal study companion for one very special law student.
            </p>
            <p>
              <span className="font-medium text-[#d9d3ec]">Honest status: </span>
              Tutoring, study modes, quizzes, notes and progress are working. PDF study material
              and syllabus-aware retrieval are planned for a future version — the app will never
              pretend to have read a document it hasn't.
            </p>
            <p>
              JURIS is an educational assistant, not a substitute for a qualified lawyer advising
              on an actual legal dispute.
            </p>
          </div>
        </GlassCard>
      </div>

    </PageWrap>
  );
}
