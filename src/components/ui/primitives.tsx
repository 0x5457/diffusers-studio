import { useEffect, useId, useRef, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LoaderCircle, X } from "lucide-react";
import { cn } from "../../lib/cn";

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle className={cn("size-4 animate-spin", className)} aria-hidden="true" />;
}

type IconButtonVariant = "ghost" | "outline" | "solid" | "danger";

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  label: string;
  variant?: IconButtonVariant;
  size?: "sm" | "md" | "lg";
  active?: boolean;
}

export function IconButton({ label, variant = "ghost", size = "md", active, className, children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active === undefined ? undefined : active}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl transition-all duration-200 disabled:pointer-events-none disabled:opacity-40",
        size === "sm" && "size-8",
        size === "md" && "size-9",
        size === "lg" && "size-11",
        variant === "ghost" && "text-mist-300 hover:bg-white/[0.07] hover:text-white",
        variant === "outline" && "border border-white/10 bg-white/[0.03] text-mist-200 hover:border-white/20 hover:bg-white/[0.07] hover:text-white",
        variant === "solid" && "bg-white text-ink-950 hover:bg-mist-100",
        variant === "danger" && "text-rose-300 hover:bg-rose-500/15 hover:text-rose-200",
        active && "bg-white/[0.1] text-white ring-1 ring-white/15",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

type BadgeTone = "neutral" | "accent" | "good" | "warn" | "bad" | "info";

export function Badge({ tone = "neutral", className, children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-5 tracking-wide whitespace-nowrap",
        tone === "neutral" && "border-white/[0.08] bg-white/[0.04] text-mist-300",
        tone === "accent" && "border-[color-mix(in_srgb,var(--accent-from)_40%,transparent)] bg-[color-mix(in_srgb,var(--accent-from)_14%,transparent)] text-[color-mix(in_srgb,var(--accent-from)_60%,white)]",
        tone === "good" && "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
        tone === "warn" && "border-amber-400/25 bg-amber-400/10 text-amber-200",
        tone === "bad" && "border-rose-400/25 bg-rose-400/10 text-rose-200",
        tone === "info" && "border-sky-400/25 bg-sky-400/10 text-sky-200",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}

export function ProgressBar({
  value,
  className,
  indeterminate = false,
}: {
  /** 0..1, or null for an indeterminate bar. */
  value: number | null;
  className?: string;
  indeterminate?: boolean;
}) {
  const pct = value === null ? 0 : Math.max(0, Math.min(1, value)) * 100;
  const isIndeterminate = indeterminate || value === null;
  return (
    <div className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]", className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={isIndeterminate ? undefined : Math.round(pct)}>
      {isIndeterminate ? (
        <div className="absolute inset-y-0 w-1/3 rounded-full accent-bg" style={{ animation: "slide-indeterminate 1.5s ease-in-out infinite" }} />
      ) : (
        <div className="h-full rounded-full accent-bg transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
      )}
    </div>
  );
}

export interface SliderProps {
  label?: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  hint?: ReactNode;
  format?: (value: number) => string;
  ticks?: { value: number; label: string }[];
  className?: string;
  id?: string;
}

export function Slider({ label, value, min, max, step = 1, onChange, disabled, hint, format, ticks, className }: SliderProps) {
  const autoId = useId();
  const id = `slider-${autoId}`;
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const style = {
    "--pct": `${Math.max(0, Math.min(100, pct))}%`,
    "--range-from": "var(--accent-from, #8b5cf6)",
    "--range-to": "var(--accent-to, #ec4899)",
  } as CSSProperties;
  return (
    <div className={cn("space-y-2", className)}>
      {(label || format) && (
        <div className="flex items-baseline justify-between gap-3">
          {label && (
            <label htmlFor={id} className="text-[13px] font-medium text-mist-200">
              {label}
            </label>
          )}
          <span className="font-mono text-xs tabular-nums text-mist-300">{format ? format(value) : value}</span>
        </div>
      )}
      <input
        id={id}
        type="range"
        className="range"
        style={style}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {ticks && (
        <div className="flex justify-between px-0.5 text-[10.5px] text-mist-500">
          {ticks.map((t) => (
            <span key={t.value} className={cn("transition-colors", Math.abs(t.value - value) < (step || 1) / 1.5 && "text-mist-200")}>
              {t.label}
            </span>
          ))}
        </div>
      )}
      {hint && <p className="text-xs leading-relaxed text-mist-400">{hint}</p>}
    </div>
  );
}

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: ReactNode;
  title?: string;
  disabled?: boolean;
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  accent = false,
  size = "md",
  className,
  ariaLabel,
  fill = false,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accent?: boolean;
  size?: "sm" | "md";
  className?: string;
  ariaLabel?: string;
  fill?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn("inline-flex gap-1 rounded-xl border border-white/[0.07] bg-black/25 p-1", fill && "flex w-full", className)}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            title={option.title}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg font-medium transition-all duration-200 disabled:opacity-40",
              size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-[13px]",
              fill && "flex-1",
              selected
                ? accent
                  ? "accent-bg font-semibold shadow-[0_6px_18px_-8px_color-mix(in_srgb,var(--accent-from)_70%,transparent)]"
                  : "bg-white/[0.1] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-white/10"
                : "text-mist-400 hover:bg-white/[0.05] hover:text-mist-100",
            )}
            style={selected && accent ? { color: "var(--accent-fg, #fff)" } : undefined}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const control = (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={typeof label === "string" ? label : "Toggle"}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full border transition-all duration-200 disabled:opacity-40",
        checked ? "border-transparent accent-bg" : "border-white/10 bg-white/[0.07]",
      )}
    >
      <span
        className={cn(
          "inline-block size-4 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-transform duration-200",
          checked ? "translate-x-[19px]" : "translate-x-[3px]",
        )}
      />
    </button>
  );
  if (!label && !description) return control;
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0 space-y-0.5">
        {label && <div className="text-[13px] font-medium text-mist-100">{label}</div>}
        {description && <div className="text-xs leading-relaxed text-mist-400">{description}</div>}
      </div>
      {control}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  children,
  className,
  label,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => {
      const target = panelRef.current?.querySelector<HTMLElement>("[data-autofocus]") ?? panelRef.current;
      target?.focus({ preventScroll: true });
    }, 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      window.clearTimeout(timer);
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={label}>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md animate-fade" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn("relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/10 bg-ink-900/95 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)] outline-none animate-scale-in", className)}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function ModalClose({ onClose }: { onClose: () => void }) {
  return (
    <IconButton label="Close" variant="ghost" onClick={onClose} className="absolute right-4 top-4 z-10 bg-white/[0.04]">
      <X className="size-4.5" />
    </IconButton>
  );
}


export const inputClass =
  "w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-mist-100 placeholder:text-mist-500 outline-none transition-all duration-200 focus:border-white/25 focus:bg-black/40 focus:ring-2 focus:ring-white/10";

export const selectClass =
  "w-full appearance-none rounded-xl border border-white/10 bg-black/30 bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%239292b2%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat px-3.5 py-2.5 pr-9 text-sm text-mist-100 outline-none transition focus:border-white/25 focus:ring-2 focus:ring-white/10";
