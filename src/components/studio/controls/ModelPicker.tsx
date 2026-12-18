import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, ChevronDown, HardDrive, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { commercialLabel, effectiveSteps, getModel, modelsForTask } from "../../../engine/catalog";
import type { TaskId } from "../../../engine/types";
import { cn } from "../../../lib/cn";
import { useClickOutside } from "../../../lib/hooks";
import { useStudioStore } from "../../../store/studio";
import { Badge } from "../../ui/primitives";

function stepsLabel(task: TaskId, steps: { default: number; min: number; max: number }): string {
  if (task === "upscale") return "1 step / tile";
  return `${steps.default} ${steps.default === 1 ? "step" : "steps"}`;
}

export function ModelPicker({ task }: { task: TaskId }) {
  const modelId = useStudioStore((s) => s.modelByTask[task]);
  const setModel = useStudioStore((s) => s.setModel);
  const setView = useStudioStore((s) => s.setView);
  const loaded = useStudioStore((s) => s.pipeline.loaded);
  const models = modelsForTask(task);
  const model = getModel(modelId);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useClickOutside(rootRef, () => setOpen(false), open);
  useEffect(() => {
    setOpen(false);
  }, [task]);

  const license = commercialLabel(model);
  const single = models.length <= 1;
  const isLoaded = loaded?.modelId === model.id;

  const meta = (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      <Badge tone="neutral">
        <HardDrive className="size-3" /> {model.sizeLabel}
      </Badge>
      <Badge tone="neutral">
        <Sparkles className="size-3" /> {stepsLabel(task, effectiveSteps(model, model.lora ? model.lora.defaultOn : false).value)}
      </Badge>
      <Badge tone={license.tone === "good" ? "good" : license.tone === "bad" ? "bad" : "warn"}>
        <ShieldCheck className="size-3" /> {license.label}
      </Badge>
      {model.gated && (
        <Badge tone="warn">
          <Lock className="size-3" /> Gated
        </Badge>
      )}
      {isLoaded && <Badge tone="good">On GPU</Badge>}
    </div>
  );

  const inner = (
    <>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl accent-bg text-[13px] font-bold tracking-tight shadow-[0_10px_24px_-10px_var(--accent-from)]" style={{ color: "var(--accent-fg, #fff)" }}>
          {model.family.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-display text-[16px] font-semibold leading-tight tracking-tight text-white">{model.family}</h2>
          </div>
          <div className="mt-0.5 truncate text-[12px] text-mist-400">{model.variant}</div>
        </div>
        {single ? (
          <span className="mt-1 flex items-center gap-0.5 text-[11px] font-medium text-mist-500 transition group-hover:text-mist-200">
            Details <ArrowUpRight className="size-3.5" />
          </span>
        ) : (
          <ChevronDown className={cn("mt-1.5 size-4 shrink-0 text-mist-400 transition-transform duration-200", open && "rotate-180 text-white")} />
        )}
      </div>
      {meta}
    </>
  );

  if (single) {
    return (
      <button
        type="button"
        onClick={() => setView("models")}
        className="group w-full rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.055] to-white/[0.015] p-3.5 text-left transition-all duration-200 hover:border-white/[0.16]"
        title="Open model details in the vault"
      >
        {inner}
      </button>
    );
  }

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={cn(
          "w-full rounded-2xl border bg-gradient-to-br from-white/[0.055] to-white/[0.015] p-3.5 text-left transition-all duration-200",
          open ? "border-[color-mix(in_srgb,var(--accent-from)_50%,transparent)] shadow-[0_16px_40px_-24px_var(--accent-from)]" : "border-white/[0.08] hover:border-white/[0.16]",
        )}
      >
        {inner}
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Choose a model"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-50 origin-top rounded-2xl border border-white/10 bg-ink-875/98 p-1.5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl animate-scale-in"
        >
          <div className="max-h-[46dvh] space-y-1 overflow-y-auto">
            {models.map((option) => {
              const selected = option.id === model.id;
              const optionLicense = commercialLabel(option);
              return (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setModel(task, option.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "w-full rounded-xl p-3 text-left transition-all duration-150",
                    selected ? "bg-white/[0.07] ring-1 ring-white/[0.1]" : "hover:bg-white/[0.045]",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold text-white">{option.family}</span>
                    <span className="truncate text-[11.5px] text-mist-500">{option.variant}</span>
                    {selected && <Check className="ml-auto size-4 shrink-0 text-[color-mix(in_srgb,var(--accent-from)_60%,white)]" />}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-mist-400">{option.blurb}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Badge tone="neutral">{option.sizeLabel}</Badge>
                    <Badge tone="neutral">{stepsLabel(task, effectiveSteps(option, option.lora?.mode === "toggle" ? option.lora.defaultOn : false).value)}</Badge>
                    <Badge tone={optionLicense.tone === "good" ? "good" : optionLicense.tone === "bad" ? "bad" : "warn"}>{optionLicense.label}</Badge>
                    {option.gated && (
                      <Badge tone="warn">
                        <Lock className="size-3" /> Token needed
                      </Badge>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setView("models");
            }}
            className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border-t border-white/[0.06] px-3 py-2.5 text-[12px] font-medium text-mist-400 transition hover:bg-white/[0.04] hover:text-white"
          >
            Compare models, sizes &amp; licences <ArrowUpRight className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
