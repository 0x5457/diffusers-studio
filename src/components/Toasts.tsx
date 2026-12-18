import { useEffect } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { useToastStore, type ToastItem, type ToastKind } from "../store/toasts";
import { cn } from "../lib/cn";

const ICONS: Record<ToastKind, typeof Info> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
};

const ACCENTS: Record<ToastKind, string> = {
  info: "bg-sky-400/15 text-sky-300 border-sky-400/25",
  success: "bg-emerald-400/15 text-emerald-300 border-emerald-400/25",
  warning: "bg-amber-400/15 text-amber-300 border-amber-400/25",
  error: "bg-rose-400/15 text-rose-300 border-rose-400/25",
};

function ToastCard({ toast }: { toast: ToastItem }) {
  const dismiss = useToastStore((s) => s.dismiss);
  const Icon = ICONS[toast.kind];
  useEffect(() => {
    const ttl = toast.kind === "error" || toast.kind === "warning" ? 9000 : 5200;
    const timer = window.setTimeout(() => dismiss(toast.id), ttl);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.kind, dismiss]);

  return (
    <div
      role={toast.kind === "error" ? "alert" : "status"}
      className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-white/10 bg-ink-875/95 p-3.5 pr-2.5 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.85)] backdrop-blur-xl animate-toast"
    >
      <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border", ACCENTS[toast.kind])}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="text-[13.5px] font-semibold leading-snug text-white">{toast.title}</div>
        {toast.message && <div className="mt-1 break-words text-xs leading-relaxed text-mist-300">{toast.message}</div>}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => dismiss(toast.id)}
        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-mist-500 transition hover:bg-white/[0.07] hover:text-white"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}

export function Toasts() {
  const toasts = useToastStore((s) => s.toasts);
  if (!toasts.length) return null;
  return (
    <div className="pointer-events-none fixed bottom-20 right-3 z-[100] flex w-[min(92vw,390px)] flex-col gap-2 sm:right-5 lg:bottom-6">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
