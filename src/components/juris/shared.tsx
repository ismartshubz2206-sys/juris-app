"use client";

/**
 * Shared JURIS UI primitives — glass cards, headers, empty states.
 */

import { forwardRef, type ReactNode } from "react";
import { ChevronLeft, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const GlassCard = forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { deep?: boolean }
>(({ className, deep, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      deep ? "glass-deep" : "glass",
      "rounded-2xl",
      className
    )}
    {...props}
  />
));
GlassCard.displayName = "GlassCard";

export function SectionTitle({
  children,
  className,
  action,
}: {
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <div className={cn("flex items-center justify-between px-1 pb-3", className)}>
      <h2 className="text-[13px] font-medium uppercase tracking-[0.18em] text-juris-mist">
        {children}
      </h2>
      {action}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center",
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent">
        <Icon className="h-5 w-5 text-juris-lavender" aria-hidden />
      </div>
      <div className="space-y-1.5">
        <p className="font-medium text-foreground">{title}</p>
        <p className="mx-auto max-w-[280px] text-[13px] leading-relaxed text-juris-mist">{body}</p>
      </div>
      {action}
    </div>
  );
}

export function TypingDots({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-1.5 px-1 py-1", className)} role="status" aria-label="JURIS is typing">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="typing-dot h-1.5 w-1.5 rounded-full bg-juris-lavender"
          style={{ animationDelay: `${i * 0.18}s` }}
        />
      ))}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 -mx-4 mb-4 flex items-center gap-2 bg-background/80 px-4 pb-3 pt-safe backdrop-blur-xl">
      {onBack && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          aria-label="Go back"
          className="-ml-2 h-10 w-10 rounded-full text-juris-mist hover:text-foreground"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </Button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[17px] font-semibold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="truncate text-xs text-juris-mist">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function ModeBadge({ children, tone = "violet" }: { children: ReactNode; tone?: "violet" | "mist" | "rose" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
        tone === "violet" && "bg-accent text-juris-lavender",
        tone === "mist" && "bg-secondary text-juris-mist",
        tone === "rose" && "bg-rose-500/15 text-rose-300"
      )}
    >
      {children}
    </span>
  );
}

export function PageWrap({ children }: { children: ReactNode }) {
  return <div className="animate-fade-in-up flex min-h-full flex-col pb-28">{children}</div>;
}
