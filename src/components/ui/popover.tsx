import type { ComponentProps } from "react";
import { Popover as RadixPopover } from "radix-ui";
import { cn } from "../../lib/cn";

export const PopoverRoot = RadixPopover.Root;
export const PopoverTrigger = RadixPopover.Trigger;
export const PopoverAnchor = RadixPopover.Anchor;
export const PopoverClose = RadixPopover.Close;

export function PopoverContent({
  className,
  align = "start",
  sideOffset = 6,
  children,
  ...rest
}: ComponentProps<typeof RadixPopover.Content>) {
  return (
    <RadixPopover.Portal>
      <RadixPopover.Content
        align={align}
        sideOffset={sideOffset}
        collisionPadding={8}
        className={cn(
          "radix-pop z-[130] rounded-xl border border-line bg-surface-2 p-1.5 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.95)] focus:outline-none",
          className,
        )}
        {...rest}
      >
        {children}
      </RadixPopover.Content>
    </RadixPopover.Portal>
  );
}
