import type { ComponentProps, ReactNode } from "react";
import { Dialog as RadixDialog } from "radix-ui";
import { cn } from "../../lib/cn";

export const DialogRoot = RadixDialog.Root;
export const DialogPortal = RadixDialog.Portal;
export const DialogContentRaw = RadixDialog.Content;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;
export const DialogTitle = RadixDialog.Title;
export const DialogDescription = RadixDialog.Description;

export function DialogOverlay({ className, ...rest }: ComponentProps<typeof RadixDialog.Overlay>) {
  return <RadixDialog.Overlay className={cn("radix-overlay fixed inset-0 z-[100] bg-black/75 backdrop-blur-[2px]", className)} {...rest} />;
}

export function DialogContent({
  className,
  overlayClassName,
  children,
  ...rest
}: ComponentProps<typeof RadixDialog.Content> & { overlayClassName?: string }) {
  return (
    <RadixDialog.Portal>
      <DialogOverlay className={overlayClassName} />
      <RadixDialog.Content
        aria-describedby={undefined}
        className={cn(
          "radix-dialog fixed left-1/2 top-1/2 z-[110] max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-line bg-panel shadow-[0_36px_100px_-18px_rgba(0,0,0,0.95)] focus:outline-none",
          className,
        )}
        {...rest}
      >
        {children}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}

/** Standard centred modal dialog. Pass a visible DialogTitle inside, or `label`. */
export function Modal({
  open,
  onOpenChange,
  label,
  className,
  children,
  onOpenAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  label?: string;
  className?: string;
  children: ReactNode;
  onOpenAutoFocus?: ComponentProps<typeof RadixDialog.Content>["onOpenAutoFocus"];
}) {
  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogContent className={className} aria-label={label} onOpenAutoFocus={onOpenAutoFocus}>
        {children}
      </DialogContent>
    </DialogRoot>
  );
}
