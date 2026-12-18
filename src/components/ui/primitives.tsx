import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return <kbd className={cn("kbd", className)}>{children}</kbd>;
}

export type BadgeTone = "neutral" | "accent" | "good" | "warn" | "bad" | "info";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "border-line bg-white/[0.03] text-fg-2",
  accent: "border-[color-mix(in_srgb,var(--accent)_28%,transparent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[color-mix(in_srgb,var(--accent)_72%,white)]",
  good: "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300",
  warn: "border-amber-400/20 bg-amber-400/[0.08] text-amber-200/90",
  bad: "border-red-400/20 bg-red-400/[0.08] text-red-300",
  info: "border-sky-400/20 bg-sky-400/[0.08] text-sky-300",
};

export function Badge({ tone = "neutral", className, children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-md border px-1.5 text-[11px] font-medium leading-none", BADGE_TONES[tone], className)}>
      {children}
    </span>
  );
}

export function Dot({ className, pulse = false, color }: { className?: string; pulse?: boolean; color?: string }) {
  return (
    <span className={cn("relative inline-flex size-1.5 shrink-0", className)}>
      {pulse && <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60" style={{ background: color ?? "var(--accent, #a78bfa)" }} />}
      <span className="relative inline-flex size-1.5 rounded-full" style={{ background: color ?? "var(--accent, #a78bfa)" }} />
    </span>
  );
}

export function ProgressBar({
  value,
  className,
  indeterminate = false,
  tone = "accent",
}: {
  /** 0..1, or null for an indeterminate bar. */
  value: number | null;
  className?: string;
  indeterminate?: boolean;
  tone?: "accent" | "fg";
}) {
  const pct = value === null ? 0 : Math.max(0, Math.min(1, value)) * 100;
  const isIndeterminate = indeterminate || value === null;
  return (
    <div
      className={cn("relative h-1 w-full overflow-hidden rounded-full bg-white/[0.08]", className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={isIndeterminate ? undefined : Math.round(pct)}
    >
      {isIndeterminate ? (
        <div
          className={cn("absolute inset-y-0 w-1/3 rounded-full", tone === "accent" ? "bg-[var(--accent)]" : "bg-fg")}
          style={{ animation: "slide-indeterminate 1.4s ease-in-out infinite" }}
        />
      ) : (
        <div
          className={cn("h-full rounded-full transition-[width] duration-300 ease-out", tone === "accent" ? "bg-[var(--accent)]" : "bg-fg")}
          style={{ width: `${pct}%` }}
        />
      )}
    </div>
  );
}

export function Overline({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("overline", className)}>{children}</div>;
}
