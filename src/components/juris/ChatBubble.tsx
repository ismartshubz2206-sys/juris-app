"use client";

/**
 * A single chat message bubble.
 * Assistant messages render markdown; freshly-arrived ones are revealed
 * with a gentle typewriter effect (disabled under reduced motion).
 */

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Copy, BookmarkPlus, Check, FlaskConical } from "lucide-react";
import type { TutorMessage } from "@/store/tutor-store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

function MiniOrb({ className }: { className?: string }) {
  return (
    <span
      className={cn("block h-7 w-7 shrink-0 rounded-full", className)}
      style={{
        background:
          "radial-gradient(circle at 36% 30%, rgba(233,222,255,0.95) 0%, rgba(167,139,250,0.7) 42%, rgba(109,40,217,0.45) 75%, rgba(76,29,149,0.2) 100%)",
        boxShadow: "0 0 14px 2px rgba(139,92,246,0.35)",
      }}
      aria-hidden
    />
  );
}

export function ChatBubble({ message }: { message: TutorMessage }) {
  const { toast } = useToast();
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const [shown, setShown] = useState(
    message.animate && !reduced ? 0 : message.content.length
  );
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!message.animate || reduced) return;
    const total = message.content.length;
    const chunk = Math.max(3, Math.ceil(total / 140));
    timer.current = setInterval(() => {
      setShown((s) => {
        if (s >= total) {
          if (timer.current) clearInterval(timer.current);
          return total;
        }
        return Math.min(total, s + chunk);
      });
    }, 38);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [message.animate, message.content, reduced]);

  const visible = message.animate && !reduced
    ? message.content.slice(0, shown)
    : message.content;
  const revealing = message.animate && !reduced && shown < message.content.length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast({ title: "Couldn't copy — long-press to select the text instead." });
    }
  };

  const save = async () => {
    if (saved) return;
    const firstLine =
      message.content
        .replace(/[#*_>`~-]/g, "")
        .split("\n")
        .map((l) => l.trim())
        .find((l) => l.length > 0) ?? "Saved explanation";
    try {
      await api("/api/notes", {
        method: "POST",
        body: {
          title: firstLine.slice(0, 80),
          content: message.content,
          kind: "saved",
        },
      });
      setSaved(true);
      toast({ title: "Saved to your notes ♥", duration: 2200 });
    } catch {
      toast({ title: "Couldn't save the note. Please try again.", variant: "destructive" });
    }
  };

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div
          className={cn(
            "max-w-[86%] rounded-2xl rounded-br-md bg-gradient-to-br from-[#7c3aed] to-[#6d28d9] px-4 py-2.5 text-[14px] leading-relaxed text-white shadow-[0_4px_18px_-6px_rgba(124,58,237,0.5)]",
            message.failed && "opacity-60 ring-1 ring-rose-400/40"
          )}
        >
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5">
      <MiniOrb className="mt-1.5" />
      <div className="min-w-0 flex-1">
        {message.isDemo && (
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 px-2.5 py-1 text-[10.5px] font-medium uppercase tracking-wider text-amber-200/90">
            <FlaskConical className="h-3 w-3" aria-hidden />
            Demonstration — not live AI
          </div>
        )}
        <div className="glass rounded-2xl rounded-tl-md px-4 py-3">
          <div className="md">
            <ReactMarkdown>{visible}</ReactMarkdown>
          </div>
          {revealing && (
            <span className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 rounded-full bg-juris-lavender/80" />
          )}
        </div>
        {!revealing && (
          <div className="mt-1.5 flex items-center gap-1">
            <button
              onClick={copy}
              aria-label="Copy this reply"
              className="flex h-8 w-8 items-center justify-center rounded-full text-juris-mist transition-colors hover:bg-white/[0.05] hover:text-juris-lavender"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
            </button>
            <button
              onClick={save}
              aria-label="Save as a note"
              className="flex h-8 w-8 items-center justify-center rounded-full text-juris-mist transition-colors hover:bg-white/[0.05] hover:text-juris-lavender"
            >
              {saved ? <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden /> : <BookmarkPlus className="h-3.5 w-3.5" aria-hidden />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
