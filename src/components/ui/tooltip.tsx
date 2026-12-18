import { Tooltip as RadixTooltip } from "radix-ui";
import type { ReactNode } from "react";

export const TooltipProvider = RadixTooltip.Provider;

export function Tip({
  label,
  children,
  side = "top",
  sideOffset = 6,
  disabled,
}: {
  label: ReactNode;
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  sideOffset?: number;
  disabled?: boolean;
}) {
  if (disabled || !label) return <>{children}</>;
  return (
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          sideOffset={sideOffset}
          collisionPadding={8}
          className="z-[300] max-w-[280px] rounded-md border border-line bg-surface-3 px-2.5 py-1.5 text-[11.5px] leading-snug text-fg shadow-[0_10px_30px_-6px_rgba(0,0,0,0.85)] animate-pop-in"
        >
          {label}
          <RadixTooltip.Arrow className="fill-[#1c1f24]" width={10} height={5} />
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
