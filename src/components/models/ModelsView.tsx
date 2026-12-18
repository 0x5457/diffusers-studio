import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Boxes,
  Check,
  CircleAlert,
  Copy,
  Cpu,
  Database,
  Gauge,
  HardDrive,
  Layers,
  Lock,
  Power,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  commercialLabel,
  effectiveSteps,
  getModel,
  MODELS,
  modelsForTask,
  placementHint,
  placementLabel,
  quantLabel,
  TASK_ORDER,
  TASKS,
  type ModelSpec,
} from "../../engine/catalog";
import { gpuHeadline } from "../../engine/gpu";
import type { Placement, TaskId } from "../../engine/types";
import { cn } from "../../lib/cn";
import { copyText } from "../../lib/download";
import { formatBytes } from "../../lib/format";
import { themeVars } from "../../lib/theme";
import { useStudioStore } from "../../store/studio";
import { toast } from "../../store/toasts";
import { Badge, Spinner } from "../ui/primitives";

const PLACEMENTS: Placement[] = ["fast", "balanced", "low"];

function defaultOutputLabel(model: ModelSpec): string {
  if (model.task === "video") return `${model.video?.sizes[0]?.width}×${model.video?.sizes[0]?.height} · 16 fps`;
  if (model.task === "music") return "60 s · 48 kHz stereo";
  if (model.task === "upscale") return "1× · 2× · 4×";
  return `${model.dimensions.default} × ${model.dimensions.default}`;
}

function defaultStepsLabel(model: ModelSpec): string {
  if (model.task === "upscale") return "1 step / tile";
  const loraDefault = model.lora?.mode === "toggle" ? model.lora.defaultOn : model.lora?.mode === "always";
  const steps = effectiveSteps(model, Boolean(loraDefault)).value.default;
  return `${steps} ${steps === 1 ? "step" : "steps"}`;
}

function SpecCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mist-500">{label}</div>
      <div className="mt-1 text-[12.5px] font-medium leading-snug text-mist-100" title={value}>
        {value}
      </div>
    </div>
  );
}

function ModelCard({ model }: { model: ModelSpec }) {
  const availability = useStudioStore((s) => s.availability[model.id]);
  const checkModelAvailability = useStudioStore((s) => s.checkModelAvailability);
  const setModel = useStudioStore((s) => s.setModel);
  const openTask = useStudioStore((s) => s.openTask);
  const loaded = useStudioStore((s) => s.pipeline.loaded);
  const loading = useStudioStore((s) => s.pipeline.loading);
  const status = useStudioStore((s) => s.pipeline.status);
  const busy = status === "loading" || status === "generating";
  const task = TASKS[model.task];
  const license = commercialLabel(model);
  const isLoaded = loaded?.modelId === model.id;
  const isLoading = loading?.modelId === model.id;
  const [copied, setCopied] = useState(false);

  const copyRepo = async () => {
    const ok = await copyText(model.id);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  };

  const useInStudio = () => {
    setModel(model.task, model.id);
    openTask(model.task);
  };

  const eject = async () => {
    await useStudioStore.getState().disposeLoaded();
  };

  return (
    <article style={themeVars(task.theme)} className="relative flex flex-col overflow-hidden rounded-3xl border border-white/[0.08] bg-ink-900/60 p-5 transition-all duration-300 hover:border-white/[0.15] hover:shadow-[0_28px_70px_-40px_rgba(0,0,0,0.9)] sm:p-6">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-[0.12]" style={{ background: `radial-gradient(60% 100% at 20% 0%, ${task.theme.from}, transparent 70%)` }} />

      <div className="relative flex items-start gap-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl accent-bg text-[14px] font-bold shadow-[0_12px_28px_-12px_var(--accent-from)]" style={{ color: task.theme.fg }}>
          {model.family.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[19px] font-semibold leading-tight tracking-tight text-white">{model.family}</h3>
            {model.recommended && <Badge tone="accent">Default</Badge>}
            {isLoaded && (
              <Badge tone="good">
                <span className="size-1.5 rounded-full bg-emerald-400" /> On GPU
              </Badge>
            )}
            {isLoading && (
              <Badge tone="warn">
                <Spinner className="size-3" /> Loading
              </Badge>
            )}
          </div>
          <div className="mt-0.5 text-[12.5px] text-mist-400">{model.variant}</div>
        </div>
        <Badge tone="neutral" className="shrink-0">
          {task.label}
        </Badge>
      </div>

      <div className="relative mt-3.5 flex items-center gap-1.5">
        <code className="min-w-0 flex-1 truncate rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-1.5 font-mono text-[11px] text-mist-400" title={model.id}>
          {model.id}
        </code>
        <button type="button" onClick={() => void copyRepo()} aria-label="Copy repository id" title="Copy repository id" className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-mist-400 transition hover:bg-white/[0.08] hover:text-white">
          {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
        </button>
        <a href={`https://huggingface.co/${model.id}`} target="_blank" rel="noreferrer" aria-label="Open on Hugging Face" title="Open on Hugging Face" className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-mist-400 transition hover:bg-white/[0.08] hover:text-white">
          <ArrowUpRight className="size-4" />
        </a>
      </div>

      <p className="relative mt-3.5 text-[13px] leading-relaxed text-mist-300">{model.blurb}</p>
      {model.details && <p className="relative mt-2 text-[12px] leading-relaxed text-mist-500">{model.details}</p>}

      <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <SpecCell label="Download" value={`≈ ${model.sizeLabel}`} />
        <SpecCell label="Default steps" value={defaultStepsLabel(model)} />
        <SpecCell label="Default output" value={defaultOutputLabel(model)} />
        <SpecCell label="Licence" value={model.license} />
      </div>

      {model.licenseNote && (
        <div className={cn("relative mt-3 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[11.5px] leading-relaxed", model.commercial === "no" ? "border-rose-400/20 bg-rose-400/[0.06] text-rose-100/85" : "border-amber-400/20 bg-amber-400/[0.06] text-amber-100/85")}>
          {model.commercial === "no" ? <CircleAlert className="mt-0.5 size-3.5 shrink-0" /> : <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />}
          <span>{model.licenseNote}</span>
        </div>
      )}

      <div className="relative mt-3 flex flex-wrap items-center gap-1.5">
        <Badge tone={license.tone === "good" ? "good" : license.tone === "bad" ? "bad" : "warn"}>{license.label}</Badge>
        {model.gated && (
          <Badge tone="warn">
            <Lock className="size-3" /> Token needed
          </Badge>
        )}
        {model.gguf && <Badge tone="neutral">{model.gguf.length} GGUF quants</Badge>}
        {model.lora && (
          <Badge tone={model.lora.commercial === "no" ? "bad" : "neutral"}>
            {model.lora.mode === "always" ? "Built-in LoRA" : "Optional LoRA"}: {model.lora.name}
          </Badge>
        )}
        {model.supportsHalf && <Badge tone="neutral">FP16 / FP32</Badge>}
        {model.livePreview && <Badge tone="neutral">Live preview</Badge>}
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2.5 text-[12px]">
        {!availability || availability.status === "checking" ? (
          <span className="inline-flex items-center gap-2 text-mist-400">
            <Spinner className="size-3.5" /> {availability ? "Checking this device…" : "Not checked yet"}
          </span>
        ) : availability.status === "ok" ? (
          <span className="inline-flex items-center gap-2 font-medium text-emerald-200">
            <Check className="size-3.5" strokeWidth={2.6} /> Compatible with this device
          </span>
        ) : (
          <span className={cn("inline-flex items-start gap-2", availability.status === "unavailable" ? "text-amber-200" : "text-rose-200")}>
            <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
            <span className="leading-relaxed">{availability.reason ?? "Cannot run on this device."}</span>
          </span>
        )}
        <button
          type="button"
          onClick={() => void checkModelAvailability(model.id, true)}
          disabled={availability?.status === "checking"}
          className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] font-medium text-mist-400 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
        >
          <RefreshCw className={cn("size-3", availability?.status === "checking" && "animate-spin")} /> Re-check
        </button>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={useInStudio}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl accent-bg px-4 py-2.5 text-[13px] font-semibold shadow-[0_14px_32px_-16px_var(--accent-from)] transition hover:brightness-110 active:scale-[0.98]"
          style={{ color: task.theme.fg }}
        >
          <Sparkles className="size-4" /> {isLoaded ? "Open in studio" : `Use for ${task.label.toLowerCase()}`}
        </button>
        {isLoaded && (
          <button type="button" onClick={() => void eject()} disabled={busy} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-[13px] font-medium text-mist-200 transition hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-100 disabled:opacity-40" title="Release this model from GPU memory">
            <Power className="size-4" /> Eject
          </button>
        )}
      </div>
      <div className="relative mt-2.5 text-[11px] text-mist-600">Suggested memory strategy: {placementLabel(model.defaultPlacement)}</div>
    </article>
  );
}

function TaskSection({ task }: { task: TaskId }) {
  const meta = TASKS[task];
  const models = modelsForTask(task);
  return (
    <section className="space-y-4" style={themeVars(meta.theme)}>
      <div className="flex items-end justify-between gap-3 px-1">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full accent-bg" />
            <h2 className="font-display text-xl font-semibold tracking-tight text-white">{meta.title}</h2>
            <span className="rounded-full bg-white/[0.05] px-2 py-0.5 font-mono text-[10.5px] text-mist-400">{models.length}</span>
          </div>
          <p className="mt-1 text-[12.5px] text-mist-500">{meta.sub}</p>
        </div>
      </div>
      <div className={cn("grid gap-4", models.length > 1 && "xl:grid-cols-2")}>
        {models.map((model) => (
          <ModelCard key={model.id} model={model} />
        ))}
      </div>
    </section>
  );
}

function useStorageEstimate(refreshKey: number) {
  const [info, setInfo] = useState<{ usage: number | null; quota: number | null; persisted: boolean | null }>({ usage: null, quota: null, persisted: null });
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const estimate = (await navigator.storage?.estimate?.()) ?? {};
        let persisted: boolean | null = null;
        try {
          persisted = (await navigator.storage?.persisted?.()) ?? null;
        } catch {
          persisted = null;
        }
        if (!cancelled) setInfo({ usage: estimate.usage ?? null, quota: estimate.quota ?? null, persisted });
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);
  return info;
}

export function ModelsView() {
  const gpu = useStudioStore((s) => s.gpu);
  const gpuChecked = useStudioStore((s) => s.gpuChecked);
  const pipeline = useStudioStore((s) => s.pipeline);
  const availability = useStudioStore((s) => s.availability);
  const checkAvailableModels = useStudioStore((s) => s.checkAvailableModels);
  const disposeLoaded = useStudioStore((s) => s.disposeLoaded);
  const openTask = useStudioStore((s) => s.openTask);
  const [storageRefresh, setStorageRefresh] = useState(0);
  const storage = useStorageEstimate(storageRefresh);
  const loadedModel = pipeline.loaded ? getModel(pipeline.loaded.modelId) : undefined;
  const gpuOk = Boolean(gpu?.webgpu && gpu.adapterAvailable && !gpu.isFallback);
  const checkingCount = Object.values(availability).filter((a) => a.status === "checking").length;
  const okCount = Object.values(availability).filter((a) => a.status === "ok").length;

  useEffect(() => {
    void checkAvailableModels();
  }, [checkAvailableModels]);

  const requestPersistence = async () => {
    try {
      const granted = await navigator.storage?.persist?.();
      setStorageRefresh((n) => n + 1);
      if (granted) toast.success("Storage persisted", "The browser will keep the gallery and model cache between visits.");
      else toast.info("Not persisted yet", "Browsers often grant persistent storage after repeated visits.");
    } catch {
      toast.error("Could not request persistent storage");
    }
  };

  const loadedDetails = pipeline.loaded
    ? [
        placementLabel(pipeline.loaded.descriptor.placement).split(" · ")[0],
        pipeline.loaded.descriptor.ggufFile ? quantLabel(pipeline.loaded.descriptor.ggufFile) : null,
        pipeline.loaded.descriptor.useLora ? "LoRA on" : pipeline.loaded.descriptor.useLora === false ? "LoRA off" : null,
        pipeline.loaded.descriptor.halfPrecision ? "FP16" : null,
      ].filter(Boolean)
    : [];

  return (
    <div className="h-full overflow-y-auto" style={themeVars(TASKS.upscale.theme)}>
      <div className="mx-auto w-full max-w-[1400px] space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist-500">
              <Boxes className="size-3.5" /> Model vault
            </div>
            <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">Models &amp; vault</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist-400">
              Every checkpoint the studio can run, what it costs in disk and VRAM, and whether this device can handle it. One pipeline lives on the GPU at a time — switching frees the previous one first.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-[12px] text-mist-300">
            {checkingCount > 0 ? (
              <>
                <Spinner className="size-3.5 text-mist-400" /> Checking compatibility — {okCount} of {MODELS.length} compatible so far
              </>
            ) : (
              <>
                <ShieldCheck className="size-4 text-emerald-300" /> Compatibility checked · {okCount} of {MODELS.length} models ready
              </>
            )}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="surface p-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-mist-500">
                <Cpu className="size-3.5" /> Graphics device
              </span>
              {gpuChecked && <Badge tone={gpuOk ? "good" : "bad"}>{gpuOk ? "WebGPU ready" : gpu?.webgpu ? "No usable adapter" : "WebGPU missing"}</Badge>}
            </div>
            {!gpuChecked ? (
              <div className="mt-4 flex items-center gap-2 text-sm text-mist-300">
                <Spinner /> Probing for a WebGPU adapter…
              </div>
            ) : (
              <>
                <div className="mt-3 font-display text-xl font-semibold tracking-tight text-white">{gpuHeadline(gpu)}</div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-mist-400">
                  {gpuOk ? "Inference runs entirely on this adapter through WebGPU compute shaders and kernels loaded from the Hugging Face Hub." : gpu?.reason ?? "WebGPU is required to run models."}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 text-[11.5px]">
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                    <div className="text-[10px] uppercase tracking-[0.12em] text-mist-500">shader-f16</div>
                    <div className={cn("mt-0.5 font-medium", gpu?.shaderF16 ? "text-emerald-200" : "text-mist-400")}>{gpu?.shaderF16 ? "Available" : "Not exposed"}</div>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                    <div className="text-[10px] uppercase tracking-[0.12em] text-mist-500">Max buffer</div>
                    <div className="mt-0.5 font-mono text-[11.5px] text-mist-200">{gpu?.maxBufferSize ? formatBytes(gpu.maxBufferSize, 0) : "—"}</div>
                  </div>
                  <div className="col-span-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                    <div className="text-[10px] uppercase tracking-[0.12em] text-mist-500">Max storage binding</div>
                    <div className="mt-0.5 font-mono text-[11.5px] text-mist-200">{gpu?.maxStorageBufferBindingSize ? formatBytes(gpu.maxStorageBufferBindingSize, 0) : "—"}</div>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="surface p-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-mist-500">
                <Database className="size-3.5" /> Browser storage
              </span>
              {storage.persisted === true && <Badge tone="good">Persisted</Badge>}
            </div>
            <div className="mt-3 font-display text-xl font-semibold tracking-tight text-white">{storage.usage !== null ? `${formatBytes(storage.usage)} used` : "Usage unavailable"}</div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-mist-400">
              {storage.quota !== null ? `Of roughly ${formatBytes(storage.quota)} this origin may use. ` : ""}
              Generated results live in IndexedDB; Diffusers.js stores verified weight ranges in its own browser cache so reloads are fast.
            </p>
            {storage.usage !== null && storage.quota ? (
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                <div className="h-full rounded-full accent-bg" style={{ width: `${Math.max(1, Math.min(100, (storage.usage / storage.quota) * 100))}%` }} />
              </div>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {storage.persisted === true ? (
                <span className="inline-flex items-center gap-1.5 text-[12px] text-emerald-200">
                  <Check className="size-3.5" /> The browser will not evict your gallery or cached weights.
                </span>
              ) : (
                <button type="button" onClick={() => void requestPersistence()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-[12.5px] font-medium text-mist-200 transition hover:bg-white/[0.08] hover:text-white">
                  <HardDrive className="size-3.5" /> Ask the browser to persist storage
                </button>
              )}
              <button type="button" onClick={() => setStorageRefresh((n) => n + 1)} className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[12px] text-mist-400 transition hover:bg-white/[0.05] hover:text-white">
                <RefreshCw className="size-3.5" /> Refresh
              </button>
            </div>
          </div>

          <div className="surface p-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-mist-500">
                <Zap className="size-3.5" /> Session on GPU
              </span>
              {pipeline.status === "generating" ? <Badge tone="warn">Generating</Badge> : pipeline.status === "loading" ? <Badge tone="warn">Loading</Badge> : loadedModel ? <Badge tone="good">Resident</Badge> : <Badge tone="neutral">Idle</Badge>}
            </div>
            {loadedModel ? (
              <>
                <div className="mt-3 font-display text-xl font-semibold tracking-tight text-white">{loadedModel.name}</div>
                <div className="mt-1 text-[12.5px] text-mist-400">{loadedModel.variant} · {TASKS[loadedModel.task].label}</div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {loadedDetails.map((detail) => (
                    <Badge key={String(detail)} tone="neutral">
                      {detail}
                    </Badge>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => openTask(loadedModel.task)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2 text-[12.5px] font-medium text-mist-100 transition hover:bg-white/[0.09] hover:text-white">
                    <Sparkles className="size-3.5" /> Open in studio
                  </button>
                  <button
                    type="button"
                    onClick={() => void disposeLoaded()}
                    disabled={pipeline.status === "generating" || pipeline.status === "loading"}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-transparent px-3.5 py-2 text-[12.5px] font-medium text-mist-300 transition hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-100 disabled:opacity-40"
                  >
                    <Power className="size-3.5" /> Eject &amp; free VRAM
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="mt-3 font-display text-xl font-semibold tracking-tight text-mist-200">Nothing loaded</div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-mist-400">
                  Pick a model below or hit <span className="font-medium text-mist-200">Generate</span> in the studio. The first run streams weights from huggingface.co; later runs reuse the browser cache.
                </p>
                <div className="mt-4 flex flex-wrap gap-3 text-[12px] text-mist-400">
                  <span className="inline-flex items-center gap-1.5"><Gauge className="size-3.5" /> {MODELS.length} checkpoints</span>
                  <span className="inline-flex items-center gap-1.5"><Layers className="size-3.5" /> 5 creative tasks</span>
                </div>
              </>
            )}
          </div>
        </div>

        {TASK_ORDER.map((task) => (
          <TaskSection key={task} task={task} />
        ))}

        <section className="surface p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-mist-500">
            <Layers className="size-3.5" /> Choosing a GPU memory strategy
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {PLACEMENTS.map((placement) => (
              <div key={placement} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                <div className="text-[13px] font-semibold text-white">{placementLabel(placement).split(" · ")[0]}</div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-mist-400">{placementHint(placement)}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[12px] leading-relaxed text-mist-500">
            Memory strategy, GGUF quantisation, LoRA toggles and precision can be changed per model under <span className="font-medium text-mist-300">Model options</span> in the studio. Changing them swaps the loaded session on the next run. Model licences are set by their authors — review each one on Hugging Face before publishing or commercial use.
          </p>
        </section>
      </div>
    </div>
  );
}
