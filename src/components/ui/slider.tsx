import { Slider as RadixSlider } from "radix-ui";
import { clamp } from "../../lib/format";
import { cn } from "../../lib/cn";

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  disabled,
  ariaLabel,
  className,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <RadixSlider.Root
      className={cn("relative flex h-5 w-full touch-none select-none items-center data-[disabled]:opacity-45", className)}
      value={[clamp(value, min, max)]}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      aria-label={ariaLabel}
      onValueChange={(values) => {
        const next = values[0];
        if (typeof next === "number") onChange(next);
      }}
    >
      <RadixSlider.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-white/[0.09]">
        <RadixSlider.Range className="absolute h-full rounded-full bg-[var(--accent)]" />
      </RadixSlider.Track>
      <RadixSlider.Thumb className="block size-3.5 rounded-full border border-black/60 bg-fg shadow-[0_1px_6px_rgba(0,0,0,0.65)] transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-bg" />
    </RadixSlider.Root>
  );
}
