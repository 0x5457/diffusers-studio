import { Switch as RadixSwitch } from "radix-ui";
import { cn } from "../../lib/cn";

export function Switch({
  checked,
  onChange,
  disabled,
  ariaLabel,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <RadixSwitch.Root
      checked={checked}
      onCheckedChange={onChange}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "relative inline-flex h-[18px] w-8 shrink-0 items-center rounded-full border border-transparent bg-white/[0.13] outline-none transition-colors duration-150 hover:bg-white/[0.18] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:opacity-40 data-[state=checked]:bg-[var(--accent)] data-[state=checked]:hover:brightness-110",
        className,
      )}
    >
      <RadixSwitch.Thumb className="block size-3.5 translate-x-[2px] rounded-full bg-fg shadow-[0_1px_2px_rgba(0,0,0,0.5)] transition-transform duration-150 will-change-transform data-[state=checked]:translate-x-[16px] data-[state=checked]:bg-[#0a0b0d]" />
    </RadixSwitch.Root>
  );
}
