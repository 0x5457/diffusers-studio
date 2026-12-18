import type { ReactNode } from "react";
import { ToggleGroup as RadixToggleGroup } from "radix-ui";
import { cn } from "../../lib/cn";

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
  size = "md",
  fill = false,
  className,
  ariaLabel,
  disabled = false,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "md";
  fill?: boolean;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  return (
    <RadixToggleGroup.Root
      type="single"
      value={String(value)}
      disabled={disabled}
      aria-label={ariaLabel}
      onValueChange={(next) => {
        if (!next) return;
        const match = options.find((option) => String(option.value) === next);
        if (match) onChange(match.value);
      }}
      className={cn("inline-flex items-center gap-0.5 rounded-lg border border-line bg-surface p-0.5", fill && "flex w-full", disabled && "opacity-45", className)}
    >
      {options.map((option) => (
        <RadixToggleGroup.Item
          key={String(option.value)}
          value={String(option.value)}
          disabled={option.disabled}
          title={option.title}
          className={cn(
            "inline-flex min-w-0 items-center justify-center gap-1.5 rounded-[6px] font-medium text-fg-3 outline-none transition-colors duration-150 hover:text-fg focus-visible:ring-1 focus-visible:ring-white/30 disabled:pointer-events-none disabled:opacity-40 data-[state=on]:bg-surface-3 data-[state=on]:text-fg data-[state=on]:shadow-[0_1px_2px_rgba(0,0,0,0.45)]",
            size === "sm" ? "h-[26px] px-2 text-[11.5px]" : "h-[28px] px-2.5 text-[12.5px]",
            fill && "flex-1",
          )}
        >
          {option.label}
        </RadixToggleGroup.Item>
      ))}
    </RadixToggleGroup.Root>
  );
}
