import type { ButtonHTMLAttributes, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "../../lib/cn";
import { Tip } from "./tooltip";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "outline" | "danger" | "accent";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

const BASE =
  "inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-[background-color,border-color,color,box-shadow,filter,transform] duration-150 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-40";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-fg text-[#0a0b0d] font-[560] shadow-[0_1px_0_rgba(255,255,255,0.35)_inset,0_1px_2px_rgba(0,0,0,0.45)] hover:bg-[#e6e7e9]",
  secondary: "border border-line bg-surface text-fg hover:border-line-strong hover:bg-surface-2",
  ghost: "text-fg-2 hover:bg-white/[0.055] hover:text-fg",
  outline: "border border-line bg-transparent text-fg-2 hover:border-line-strong hover:bg-white/[0.035] hover:text-fg",
  danger: "border border-red-500/25 bg-red-500/10 text-red-300 hover:bg-red-500/15 hover:text-red-200",
  accent: "bg-[var(--accent)] font-semibold text-[#0a0b0d] hover:brightness-110",
};

const SIZES: Record<ButtonSize, string> = {
  xs: "h-[26px] gap-1 rounded-md px-2 text-[11.5px]",
  sm: "h-[30px] px-2.5 text-[12.5px]",
  md: "h-[34px] px-3 text-[13px]",
  lg: "h-[38px] px-3.5 text-[13px]",
  xl: "h-10 px-4 text-[13.5px] rounded-[10px]",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className?: string): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({ variant = "secondary", size = "md", loading, icon, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} disabled={disabled || loading} {...rest}>
      {loading ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}

const ICON_SIZES = {
  xs: "size-6 rounded-md",
  sm: "size-7 rounded-[7px]",
  md: "size-8 rounded-lg",
  lg: "size-9 rounded-lg",
} as const;

const ICON_VARIANTS: Record<ButtonVariant, string> = {
  primary: VARIANTS.primary,
  secondary: VARIANTS.secondary,
  ghost: "text-fg-3 hover:bg-white/[0.06] hover:text-fg",
  outline: "border border-line bg-transparent text-fg-3 hover:border-line-strong hover:bg-white/[0.04] hover:text-fg",
  danger: "text-red-300/80 hover:bg-red-500/10 hover:text-red-200",
  accent: VARIANTS.accent,
};

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  label: string;
  variant?: ButtonVariant;
  size?: keyof typeof ICON_SIZES;
  active?: boolean;
  /** Hide the tooltip when a visible label already explains the action. */
  tooltip?: boolean;
  side?: "top" | "right" | "bottom" | "left";
}

export function IconButton({ label, variant = "ghost", size = "md", active, tooltip = true, side = "top", className, children, ...rest }: IconButtonProps) {
  return (
    <Tip label={label} side={side} disabled={!tooltip}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active === undefined ? undefined : active}
        className={cn(
          "inline-flex shrink-0 items-center justify-center transition-[background-color,border-color,color,transform] duration-150 active:scale-95 disabled:pointer-events-none disabled:opacity-40",
          ICON_SIZES[size],
          ICON_VARIANTS[variant],
          active && "bg-white/[0.08] text-fg ring-1 ring-white/10",
          className,
        )}
        {...rest}
      >
        {children}
      </button>
    </Tip>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle className={cn("size-3.5 animate-spin", className)} aria-hidden="true" />;
}
