import type { ComponentProps, ReactNode } from "react";
import { Select as RadixSelect } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "../../lib/cn";

export const SelectRoot = RadixSelect.Root;
export const SelectValue = RadixSelect.Value;
export const SelectGroup = RadixSelect.Group;

export function SelectTrigger({ className, children, ...rest }: ComponentProps<typeof RadixSelect.Trigger>) {
  return (
    <RadixSelect.Trigger
      className={cn(
        "flex h-[34px] w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-2.5 text-[13px] text-fg outline-none transition-colors hover:border-line-strong focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--accent)_22%,transparent)] data-[placeholder]:text-fg-4 disabled:opacity-45 [&>span]:truncate",
        className,
      )}
      {...rest}
    >
      <span className="truncate text-left">{children}</span>
      <RadixSelect.Icon className="shrink-0 text-fg-3">
        <ChevronDown className="size-3.5" />
      </RadixSelect.Icon>
    </RadixSelect.Trigger>
  );
}

export function SelectContent({ className, children, ...rest }: ComponentProps<typeof RadixSelect.Content>) {
  return (
    <RadixSelect.Portal>
      <RadixSelect.Content
        position="popper"
        sideOffset={6}
        collisionPadding={8}
        className={cn(
          "radix-pop z-[160] max-h-[min(320px,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-line bg-surface-2 p-1 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.95)]",
          className,
        )}
        {...rest}
      >
        <RadixSelect.Viewport className="p-0">{children}</RadixSelect.Viewport>
      </RadixSelect.Content>
    </RadixSelect.Portal>
  );
}

export function SelectItem({ value, children, className, ...rest }: ComponentProps<typeof RadixSelect.Item> & { children: ReactNode }) {
  return (
    <RadixSelect.Item
      value={value}
      className={cn(
        "relative flex cursor-default select-none items-center rounded-md py-1.5 pl-2 pr-7 text-[12.5px] text-fg-2 outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[highlighted]:bg-white/[0.06] data-[highlighted]:text-fg data-[state=checked]:text-fg",
        className,
      )}
      {...rest}
    >
      <RadixSelect.ItemText>{children}</RadixSelect.ItemText>
      <RadixSelect.ItemIndicator className="absolute right-2 inline-flex items-center text-[var(--accent)]">
        <Check className="size-3.5" strokeWidth={2.4} />
      </RadixSelect.ItemIndicator>
    </RadixSelect.Item>
  );
}
