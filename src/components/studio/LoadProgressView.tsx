import { Check, X } from "lucide-react";
import type { ModelSpec } from "../../engine/catalog";
import type { LoadSnapshot } from "../../engine/progress";
import { cn } from "../../lib/cn";
import { formatBytes, formatEta } from "../../lib/format";
import { Button, Spinner } from "../ui/button";
import { ProgressBar } from "../ui/primitives";

export function LoadProgressView({
  snapshot,
  model,
  onCancel,
  className,
}: {
  snapshot: LoadSnapshot | null;
  model?: ModelSpec;
  onCancel?: () => void;
  className?: string;
}) {
  const fraction = snapshot?.fraction ?? null;
  const pct = fraction !== null ? Math.round(fraction * 100) : null;
  const parts = snapshot?.parts ?? [];
  const eta = formatEta(snapshot?.etaSeconds);
  const hasGpuCounters = snapshot?.gpuLiveBytes != null || snapshot?.gpuPeakBytes != null;

  return (
    <div className={cn("w-full max-w-[560px] rounded-xl border border-line bg-panel/95 p-5 sm:p-6", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-fg-4">
            <span className="size-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
            Loading weights
          </div>
          <h3 className="mt-2 truncate text-[18px] font-semibold tracking-[-0.025em] text-fg">{model?.name ?? "Preparing weights"}</h3>
          <p className="mt-1 text-[12.5px] text-fg-3">
            {snapshot?.message ?? "Preparing checkpoint…"}
            {snapshot?.detail ? <span className="text-fg-4"> · {snapshot.detail}</span> : null}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="font-mono text-[28px] font-medium leading-none tracking-[-0.03em] tabular-nums text-fg">{pct !== null ? `${pct}%` : "—"}</div>
          <div className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-fg-4">{snapshot?.rate ? `${formatBytes(snapshot.rate)}/s` : "waiting"}</div>
        </div>
      </div>

      <ProgressBar value={fraction} className="mt-4 h-1" />

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10.5px] text-fg-4">
        {snapshot && snapshot.loadedBytes > 0 && (
          <span className="tabular-nums text-fg-2">
            {formatBytes(snapshot.loadedBytes)}
            {snapshot.totalBytes ? ` / ${formatBytes(snapshot.totalBytes)}` : ""}
          </span>
        )}
        {snapshot && snapshot.rate > 0 && eta && (
          <>
            <span className="text-fg-5">·</span>
            <span>{eta}</span>
          </>
        )}
        {hasGpuCounters && (
          <>
            <span className="text-fg-5">·</span>
            <span>
              GPU {snapshot?.gpuLiveBytes != null ? formatBytes(snapshot.gpuLiveBytes) : "—"}
              {snapshot?.gpuPeakBytes != null ? ` · peak ${formatBytes(snapshot.gpuPeakBytes)}` : ""}
            </span>
          </>
        )}
      </div>

      {parts.length > 0 && (
        <div className="mt-5 divide-y divide-line border-y border-line">
          {parts.map((part) => {
            const partFraction = part.total ? Math.min(1, part.loaded / Math.max(1, part.total)) : part.done ? 1 : null;
            const active = snapshot?.activeComponent === part.key && !part.done;
            return (
              <div key={part.key} className="py-2.5">
                <div className="flex items-center gap-2.5 text-[12.5px]">
                  {part.done ? (
                    <Check className="size-3.5 shrink-0 text-emerald-400" strokeWidth={2.4} />
                  ) : active ? (
                    <Spinner className="size-3.5 shrink-0 text-[var(--accent)]" />
                  ) : (
                    <span className="mx-[5px] size-1 shrink-0 rounded-full bg-fg-5" />
                  )}
                  <span className={cn("min-w-0 flex-1 truncate", part.done ? "text-fg-2" : "font-medium text-fg")}>{part.label}</span>
                  {part.fromCache && part.loaded > 0 && <span className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-fg-4">cache</span>}
                  <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-fg-4">
                    {part.done
                      ? part.total
                        ? formatBytes(part.total)
                        : "ready"
                      : part.total
                        ? `${formatBytes(part.loaded)} / ${formatBytes(part.total)}`
                        : typeof part.processed === "number"
                          ? `${part.processed.toLocaleString("en-US")} tensors`
                          : "…"}
                  </span>
                </div>
                {!part.done && partFraction !== null && <ProgressBar value={partFraction} className="ml-[24px] mt-2 h-[3px] w-[calc(100%-24px)]" />}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11.5px] leading-relaxed text-fg-4">
          {model ? `${model.sizeLabel} first run — cached by the browser for next time. ` : ""}
          Keep this tab open while weights stream from huggingface.co.
        </p>
        {onCancel && (
          <Button variant="secondary" size="sm" icon={<X className="size-3.5" />} onClick={onCancel} className="shrink-0 self-start sm:self-auto">
            Cancel loading
          </Button>
        )}
      </div>
    </div>
  );
}
