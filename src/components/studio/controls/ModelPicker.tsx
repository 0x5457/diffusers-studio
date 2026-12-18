import { useState } from "react";
import { ArrowUpRight, Check, ChevronsUpDown, Lock } from "lucide-react";
import { commercialLabel, effectiveSteps, getModel, modelsForTask } from "../../../engine/catalog";
import type { TaskId } from "../../../engine/types";
import { cn } from "../../../lib/cn";
import { useStudioStore } from "../../../store/studio";
import { PopoverContent, PopoverRoot, PopoverTrigger } from "../../ui/popover";

function stepsLabel(task: TaskId, steps: { default: number; min: number; max: number }): string {
  if (task === "upscale") return "1 step / tile";
  return `${steps.default} ${steps.default === 1 ? "step" : "steps"}`;
}

const LICENSE_DOT: Record<string, string> = {
  good: "bg-emerald-400",
  warn: "bg-amber-400",
  bad: "bg-red-400",
};

export function ModelPicker({ task }: { task: TaskId }) {
  const modelId = useStudioStore((s) => s.modelByTask[task]);
  const setModel = useStudioStore((s) => s.setModel);
  const setView = useStudioStore((s) => s.setView);
  const loaded = useStudioStore((s) => s.pipeline.loaded);
  const [open, setOpen] = useState(false);
  const models = modelsForTask(task);
  const model = getModel(modelId);
  const license = commercialLabel(model);
  const single = models.length <= 1;
  const isLoaded = loaded?.modelId === model.id;
  const defaultSteps = effectiveSteps(model, model.lora ? model.lora.defaultOn : false).value;
  const initials = model.family
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 2)
    .toUpperCase();

  const body = (
    <>
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-white/[0.035] font-mono text-[10.5px] font-medium tracking-wide text-fg-2">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[13px] font-medium text-fg">{model.family}</span>
            {isLoaded && (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-emerald-300">
                <span className="size-1 rounded-full bg-emerald-400" /> on gpu
              </span>
            )}
          </div>
          <div className="truncate text-[11.5px] text-fg-3">{model.variant}</div>
        </div>
        {single ? (
          <span className="flex shrink-0 items-center gap-1 text-[11.5px] text-fg-4 transition-colors group-hover:text-fg-2">
            Details <ArrowUpRight className="size-3.5" />
          </span>
        ) : (
          <ChevronsUpDown className="size-3.5 shrink-0 text-fg-4 transition-colors group-hover:text-fg-2" />
        )}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 pl-[42px] font-mono text-[10.5px] text-fg-4">
        <span>{model.sizeLabel}</span>
        <span className="text-fg-5">·</span>
        <span>{stepsLabel(task, defaultSteps)}</span>
        <span className="text-fg-5">·</span>
        <span className="inline-flex items-center gap-1.5">
          <span className={cn("size-1.5 rounded-full", LICENSE_DOT[license.tone])} />
          {model.license}
        </span>
        {model.gated && (
          <>
            <span className="text-fg-5">·</span>
            <span className="inline-flex items-center gap-1 text-amber-200/80">
              <Lock className="size-2.5" /> gated
            </span>
          </>
        )}
      </div>
    </>
  );

  if (single) {
    return (
      <button
        type="button"
        onClick={() => setView("models")}
        title="Open model details in the vault"
        className="group w-full rounded-lg border border-line bg-surface p-2.5 text-left transition-colors hover:border-line-strong"
      >
        {body}
      </button>
    );
  }

  return (
    <PopoverRoot open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Choose a model for ${task}. Current: ${model.family}`}
          className={cn(
            "group w-full rounded-lg border bg-surface p-2.5 text-left transition-colors",
            open ? "border-line-strong" : "border-line hover:border-line-strong",
          )}
        >
          {body}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-1.5">
        <div role="listbox" aria-label="Models" className="max-h-[min(46dvh,420px)] space-y-0.5 overflow-y-auto">
          {models.map((option) => {
            const selected = option.id === model.id;
            const optionLicense = commercialLabel(option);
            const optionSteps = effectiveSteps(option, option.lora ? option.lora.defaultOn : false).value;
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
                  "block w-full rounded-lg p-2.5 text-left transition-colors duration-100",
                  selected ? "bg-white/[0.055]" : "hover:bg-white/[0.035]",
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[12.5px] font-medium text-fg">{option.family}</span>
                  <span className="truncate text-[11px] text-fg-4">{option.variant}</span>
                  {selected && <Check className="ml-auto size-3.5 shrink-0 text-[var(--accent)]" strokeWidth={2.4} />}
                </div>
                <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-fg-3">{option.blurb}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 font-mono text-[10.5px] text-fg-4">
                  <span>{option.sizeLabel}</span>
                  <span className="text-fg-5">·</span>
                  <span>{stepsLabel(task, optionSteps)}</span>
                  <span className="text-fg-5">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className={cn("size-1.5 rounded-full", LICENSE_DOT[optionLicense.tone])} />
                    {optionLicense.label}
                  </span>
                  {option.gated && (
                    <>
                      <span className="text-fg-5">·</span>
                      <span className="inline-flex items-center gap-1 text-amber-200/80">
                        <Lock className="size-2.5" /> token
                      </span>
                    </>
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
          className="mt-1 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border-t border-line text-[11.5px] font-medium text-fg-3 transition-colors hover:bg-white/[0.035] hover:text-fg"
        >
          Compare models, sizes &amp; licences <ArrowUpRight className="size-3" />
        </button>
      </PopoverContent>
    </PopoverRoot>
  );
}
