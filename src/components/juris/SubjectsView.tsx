"use client";

/**
 * Subject selection — searchable catalog of study categories.
 * Selections are personal: nothing here assumes a particular syllabus.
 */

import { useMemo, useState } from "react";
import { Search, Check, GraduationCap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader, PageWrap } from "./shared";
import { subjectIcon } from "./subject-icons";
import { useAppStore } from "@/store/app-store";
import { SUBJECTS } from "@/lib/subjects";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function SubjectsView() {
  const back = useAppStore((s) => s.back);
  const subjects = useAppStore((s) => s.subjects);
  const toggleSubject = useAppStore((s) => s.toggleSubject);
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SUBJECTS;
    return SUBJECTS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.short.toLowerCase().includes(q) ||
        s.blurb.toLowerCase().includes(q)
    );
  }, [query]);

  const toggle = async (id: string) => {
    if (busy) return;
    setBusy(id);
    try {
      await toggleSubject(id);
    } catch {
      toast({ title: "Couldn't update subjects. Please try again.", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <PageWrap>
      <PageHeader
        title="My Subjects"
        subtitle={`${subjects.length} selected`}
        onBack={back}
      />

      <div className="relative mb-4">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-juris-mist"
          aria-hidden
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search subjects…"
          aria-label="Search subjects"
          className="h-11 rounded-2xl border-white/10 bg-white/[0.04] pl-10 text-[14px] text-foreground placeholder:text-juris-mist/60"
        />
      </div>

      <p className="mb-4 px-1 text-[12px] leading-relaxed text-juris-mist">
        These are study categories, not an assumed syllabus — choose whatever matches what
        you're actually studying.
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center">
          <GraduationCap className="mx-auto h-6 w-6 text-juris-mist" aria-hidden />
          <p className="mt-2 text-[13px] text-juris-mist">
            No subject matches “{query}”. Try a different word.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((s) => {
            const Icon = subjectIcon(s.id);
            const selected = subjects.includes(s.id);
            return (
              <button
                key={s.id}
                onClick={() => void toggle(s.id)}
                aria-pressed={selected}
                className={cn(
                  "glass relative flex flex-col gap-2.5 rounded-2xl p-4 text-left transition-all active:scale-[0.97]",
                  selected &&
                    "border-juris-lavender/40 bg-[rgba(139,92,246,0.10)] glow-soft",
                  busy === s.id && "opacity-60"
                )}
              >
                {selected && (
                  <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#7c3aed] to-[#8b5cf6]">
                    <Check className="h-3 w-3 text-white" aria-hidden />
                  </span>
                )}
                <span
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-xl",
                    selected ? "bg-[rgba(139,92,246,0.2)]" : "bg-white/[0.05]"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-[18px] w-[18px]",
                      selected ? "text-juris-lavender" : "text-juris-mist"
                    )}
                    aria-hidden
                  />
                </span>
                <span>
                  <span className="block text-[13px] font-medium leading-tight text-foreground">
                    {s.name}
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-juris-mist">
                    {s.blurb}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {subjects.length === 0 && (
        <Button
          onClick={() => void toggle("general")}
          variant="outline"
          className="mt-4 w-full rounded-full border-dashed"
        >
          Prefer to keep it open? Select “General / Other” to ask about anything.
        </Button>
      )}
    </PageWrap>
  );
}
