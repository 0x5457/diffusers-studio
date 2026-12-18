import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Copy, Cpu, Database, HardDrive, Power, RefreshCw, ShieldCheck, TriangleAlert, Zap } from "lucide-react";
import {
  commercialLabel,
  effectiveSteps,
  getModel,
  MODELS,
  modelsForTask,
  placementHint,
  placementLabel,
  TASK_ORDER,
  TASKS,
  type ModelSpec,
} from "../../engine/catalog";
import { gpuHeadline } from "../../engine/gpu";
import type { Placement, TaskId } from "../../engine/types";
import { cn } from "../../lib/cn";
import { copyText } from "../../lib/download";
import { formatBytes } from "../../lib/format";
import { readStorageReport, requestPersistentStorage, type StorageReport } from "../../lib/storage";
import { navigateTo, paths } from "../../lib/router";
import { themeVars } from "../../lib/theme";
import { useStudioStore } from "../../store/studio";
import { toast } from "../../store/toasts";
import { Button, IconButton, Spinner } from "../ui/button";
import { ProgressBar } from "../ui/primitives";

const PLACEMENTS: Placement[] = ["fast", "balanced", "low"];
const GRID = "xl:grid-cols-[minmax(0,1fr)_82px_86px_148px_164px_112px]";

function defaultOutputLabel(model: ModelSpec): string {
  if (model.task === "video") return `${model.video?.sizes[0]?.width}×${model.video?.sizes[0]?.height} · 16 fps`;
  if (model.task === "music") return "60 s · 48 kHz stereo";
  if (model.task === "upscale") return "1× · 2× · 4×";
  return `${model.dimensions.default} × ${model.dimensions.default}`;
}

function stepsLabel(model: ModelSpec): string {
  if (model.task === "upscale") return "1 / tile";
  const loraDefault = model.lora?.mode === "toggle" ? model.lora.defaultOn : model.lora?.mode === "always";
  const steps = effectiveSteps(model, Boolean(loraDefault)).value.default;
  return `${steps} ${steps === 1 ? "step" : "steps"}`;
}

function Cell({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="overline mb-1.5 text-fg-5 xl:hidden">{label}</div>
      {children}
    </div>
  );
}

function ModelRow({ model }: { model: ModelSpec }) {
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

  return (
    <article style={themeVars(task.theme)} className={cn("px-4 py-4 transition-colors duration-150 hover:bg-white/[0.018] xl:grid xl:items-start xl:gap-4", GRID)}>
      <div className="min-w-0">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-white/[0.035] font-mono text-[10.5px] font-medium text-fg-2">
            {model.family.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-[13.5px] font-medium text-fg">{model.family}</h3>
              <span className="text-[11.5px] text-fg-4">{model.variant}</span>
              {model.recommended && (
                <span className="rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-fg-3">default</span>
              )}
              {isLoaded && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-emerald-300">
                  <span className="size-1.5 rounded-full bg-emerald-400" /> on gpu
                </span>
              )}
              {isLoading && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-amber-200/90">
                  <Spinner className="size-2.5" /> loading
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <code className="min-w-0 truncate font-mono text-[10.5px] text-fg-5" title={model.id}>
                {model.id}
              </code>
              <button type="button" onClick={() => void copyRepo()} aria-label="Copy repository id" title="Copy repository id" className="flex size-5 shrink-0 items-center justify-center rounded text-fg-5 transition-colors hover:bg-white/[0.06] hover:text-fg-2">
                {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
              </button>
              <a href={`https://huggingface.co/${model.id}`} target="_blank" rel="noreferrer" aria-label="Open on Hugging Face" title="Open on Hugging Face" className="flex size-5 shrink-0 items-center justify-center rounded text-fg-5 transition-colors hover:bg-white/[0.06] hover:text-fg-2">
                <ArrowUpRight className="size-3" />
              </a>
            </div>
          </div>
        </div>
        <p className="mt-2.5 max-w-[620px] text-[12px] leading-relaxed text-fg-3">{model.blurb}</p>
        {model.details && <p className="mt-1.5 max-w-[620px] text-[11.5px] leading-relaxed text-fg-4">{model.details}</p>}

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {model.gguf && <span className="rounded border border-line bg-white/[0.025] px-1.5 py-0.5 font-mono text-[10px] text-fg-4">{model.gguf.length} quants</span>}
          {model.lora && (
            <span className="rounded border border-line bg-white/[0.025] px-1.5 py-0.5 font-mono text-[10px] text-fg-4">
              {model.lora.mode === "always" ? "built-in LoRA" : "optional LoRA"} · {model.lora.name}
            </span>
          )}
          {model.gated && (
            <span className="rounded border border-amber-400/20 bg-amber-400/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-amber-200/90">gated · token needed</span>
          )}
          {model.licenseNote && (
            <span className={cn("inline-flex items-center gap-1.5 text-[11px] leading-relaxed", model.commercial === "no" ? "text-red-300/85" : "text-amber-200/80")}>
              <TriangleAlert className="size-3 shrink-0" /> {model.licenseNote}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3.5 sm:grid-cols-4 xl:contents xl:mt-0">
        <Cell label="Download">
          <div className="font-mono text-[12px] tabular-nums text-fg-2">≈ {model.sizeLabel}</div>
          <div className="mt-0.5 truncate text-[10.5px] text-fg-5" title={defaultOutputLabel(model)}>
            {defaultOutputLabel(model)}
          </div>
        </Cell>

        <Cell label="Steps">
          <div className="font-mono text-[12px] tabular-nums text-fg-2">{stepsLabel(model)}</div>
          <div className="mt-0.5 font-mono text-[10.5px] text-fg-5">{placementLabel(model.defaultPlacement).split(" · ")[0]}</div>
        </Cell>

        <Cell label="Licence">
          <div className="flex items-center gap-1.5 text-[12px] text-fg-2">
            <span className={cn("size-1.5 shrink-0 rounded-full", license.tone === "good" ? "bg-emerald-400" : license.tone === "bad" ? "bg-red-400" : "bg-amber-400")} />
            <span className="truncate" title={model.license}>
              {model.license}
            </span>
          </div>
          <div className="mt-0.5 text-[10.5px] text-fg-5">{license.label}</div>
        </Cell>

        <Cell label="Compatibility">
          {!availability || availability.status === "checking" ? (
            <span className="inline-flex items-center gap-1.5 text-[11.5px] text-fg-4">
              <Spinner className="size-3" /> {availability ? "Checking…" : "Not checked"}
            </span>
          ) : availability.status === "ok" ? (
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-300">
              <Check className="size-3.5" strokeWidth={2.4} /> Compatible
              <button type="button" onClick={() => void checkModelAvailability(model.id, true)} aria-label="Re-check compatibility" title="Re-check compatibility" className="ml-0.5 flex size-5 items-center justify-center rounded text-fg-5 transition-colors hover:bg-white/[0.06] hover:text-fg-2">
                <RefreshCw className="size-2.5" />
              </button>
            </span>
          ) : (
            <span className="flex items-start gap-1.5 text-[11.5px] leading-snug text-amber-200/85" title={availability.reason}>
              <TriangleAlert className="mt-0.5 size-3 shrink-0" />
              <span className="line-clamp-2">{availability.reason ?? "Not available on this device"}</span>
            </span>
          )}
          {availability && availability.status !== "checking" && availability.status !== "ok" && (
            <button type="button" onClick={() => void checkModelAvailability(model.id, true)} className="mt-1 inline-flex text-[10.5px] text-fg-4 underline decoration-white/15 underline-offset-2 hover:text-fg-2">
              Retry check
            </button>
          )}
        </Cell>

        <Cell label="Action" className="col-span-2 flex items-center gap-1.5 sm:col-span-4 xl:col-span-1 xl:justify-end">
          {isLoaded ? (
            <>
              <Button variant="secondary" size="xs" onClick={useInStudio}>
                Open
              </Button>
              <IconButton label="Eject model and free GPU memory" variant="ghost" size="xs" disabled={busy} onClick={() => void useStudioStore.getState().disposeLoaded()}>
                <Power className="size-3.5" />
              </IconButton>
            </>
          ) : (
            <Button variant="secondary" size="xs" onClick={useInStudio} className="hover:border-fg/30 hover:bg-fg hover:text-[#0a0b0d]">
              Use for {task.label.toLowerCase()}
            </Button>
          )}
        </Cell>
      </div>
    </article>
  );
}

function TaskSection({ task }: { task: TaskId }) {
  const meta = TASKS[task];
  const models = modelsForTask(task);
  return (
    <section style={themeVars(meta.theme)}>
      <div className="flex items-end justify-between gap-3 px-0.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-1.5 rounded-full" style={{ background: `rgb(${meta.theme.rgb})` }} />
            <h2 className="text-[14px] font-medium text-fg">{meta.title}</h2>
            <span className="font-mono text-[11px] text-fg-4">{models.length}</span>
          </div>
          <p className="mt-1 text-[12px] text-fg-4">{meta.sub}</p>
        </div>
      </div>
      <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface/40">
        <div className={cn("hidden h-9 items-center gap-4 border-b border-line bg-panel/50 px-4 xl:grid", GRID)}>
          <span className="overline">Model</span>
          <span className="overline">Download</span>
          <span className="overline">Steps</span>
          <span className="overline">Licence</span>
          <span className="overline">Compatibility</span>
          <span className="overline text-right">Action</span>
        </div>
        <div className="divide-y divide-line">
          {models.map((model) => (
            <ModelRow key={model.id} model={model} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function ModelsView() {
  const gpu = useStudioStore((s) => s.gpu);
  const gpuChecked = useStudioStore((s) => s.gpuChecked);
  const pipeline = useStudioStore((s) => s.pipeline);
  const availability = useStudioStore((s) => s.availability);
  const checkAvailableModels = useStudioStore((s) => s.checkAvailableModels);
  const disposeLoaded = useStudioStore((s) => s.disposeLoaded);
  const openTask = useStudioStore((s) => s.openTask);
  const [report, setReport] = useState<StorageReport | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const loadedModel = pipeline.loaded ? getModel(pipeline.loaded.modelId) : undefined;
  const gpuOk = Boolean(gpu?.webgpu && gpu.adapterAvailable && !gpu.isFallback);
  const checkingCount = Object.values(availability).filter((a) => a.status === "checking").length;
  const okCount = Object.values(availability).filter((a) => a.status === "ok").length;

  const refreshStorage = async () => {
    setRefreshing(true);
    const next = await readStorageReport();
    setReport(next);
    setRefreshing(false);
  };

  useEffect(() => {
    void checkAvailableModels();
    void refreshStorage();
  }, [checkAvailableModels]);

  const persist = async () => {
    const granted = await requestPersistentStorage();
    if (granted) toast.success("Storage persisted", "The browser will keep the gallery and model cache between visits.");
    else toast.info("Not persisted yet", "Browsers often grant persistent storage after repeated visits.");
    void refreshStorage();
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1400px] space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-fg">Models &amp; vault</h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-fg-3">
              Every checkpoint the studio can run, what it costs in disk and VRAM, its licence, and whether this device can handle it. One pipeline lives on the GPU at a time — switching releases the previous one first.
            </p>
          </div>
          <div className="inline-flex h-[30px] shrink-0 items-center gap-2 self-start rounded-lg border border-line bg-surface px-2.5 font-mono text-[11px] text-fg-3">
            {checkingCount > 0 ? (
              <>
                <Spinner className="size-3 text-fg-4" /> Checking compatibility · {okCount}/{MODELS.length} ready
              </>
            ) : (
              <>
                <ShieldCheck className="size-3.5 text-emerald-400" /> Compatibility checked · {okCount}/{MODELS.length} ready
              </>
            )}
          </div>
        </div>

        <div className="grid overflow-hidden rounded-xl border border-line bg-surface/40 md:grid-cols-3 md:divide-x md:divide-line max-md:divide-y max-md:divide-line">
          <div className="p-4">
            <div className="overline flex items-center gap-2">
              <Cpu className="size-3.5" /> Graphics device
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <span className={cn("size-1.5 shrink-0 rounded-full", gpuChecked ? (gpuOk ? "bg-emerald-400" : "bg-red-400") : "bg-fg-5")} />
              <span className="truncate text-[14px] font-medium text-fg">{gpuChecked ? gpuHeadline(gpu) : "Probing adapter…"}</span>
            </div>
            <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-fg-3">
              {!gpuChecked
                ? "Looking for a WebGPU adapter…"
                : gpuOk
                  ? "Inference runs entirely on this adapter through WebGPU compute shaders and kernels loaded from the Hugging Face Hub."
                  : gpu?.reason ?? "WebGPU is required to run models."}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10.5px] text-fg-4">
              <span className={gpu?.shaderF16 ? "text-emerald-300/90" : ""}>shader-f16 {gpu?.shaderF16 ? "available" : "—"}</span>
              <span className="text-fg-5">·</span>
              <span>max buffer {gpu?.maxBufferSize ? formatBytes(gpu.maxBufferSize, 0) : "—"}</span>
              <span className="text-fg-5">·</span>
              <span>binding {gpu?.maxStorageBufferBindingSize ? formatBytes(gpu.maxStorageBufferBindingSize, 0) : "—"}</span>
            </div>
          </div>

          <div className="p-4">
            <div className="overline flex items-center gap-2">
              <Database className="size-3.5" /> Browser storage
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-[14px] font-medium text-fg">{report?.usage != null ? `${formatBytes(report.usage)} used` : "Measuring…"}</span>
              {report?.quota != null && <span className="font-mono text-[10.5px] text-fg-4">of ~{formatBytes(report.quota)} available</span>}
            </div>
            <ProgressBar value={report?.usage != null && report.quota ? report.usage / report.quota : null} className="mt-2.5 h-1" tone="fg" />
            <p className="mt-2 text-[11.5px] leading-relaxed text-fg-4">
              {report && report.indexedDBBytes != null ? `${formatBytes(report.indexedDBBytes)} IndexedDB` : "IndexedDB"} · {report && report.cacheStorageBytes != null ? `${formatBytes(report.cacheStorageBytes)} Cache Storage` : "Cache Storage"}
              {report?.persisted ? " · persisted" : ""}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <Button variant="secondary" size="xs" icon={<HardDrive className="size-3" />} onClick={() => void persist()}>
                {report?.persisted ? "Persisted" : "Persist storage"}
              </Button>
              <Button variant="ghost" size="xs" icon={<RefreshCw className={cn("size-3", refreshing && "animate-spin")} />} onClick={() => void refreshStorage()}>
                Refresh
              </Button>
              <Button variant="ghost" size="xs" onClick={() => navigateTo(paths.storage)}>
                Manage cache →
              </Button>
            </div>
          </div>

          <div className="p-4">
            <div className="overline flex items-center gap-2">
              <Zap className="size-3.5" /> Session on GPU
            </div>
            {loadedModel ? (
              <>
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="size-1.5 shrink-0 rounded-full" style={{ background: `rgb(${TASKS[loadedModel.task].theme.rgb})` }} />
                  <span className="truncate text-[14px] font-medium text-fg">{loadedModel.name}</span>
                  <span className="ml-auto shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-emerald-300">{pipeline.status === "generating" ? "generating" : pipeline.status === "loading" ? "loading" : "resident"}</span>
                </div>
                <p className="mt-1.5 text-[12px] text-fg-3">
                  {loadedModel.variant} · {TASKS[loadedModel.task].label} · {placementLabel(pipeline.loaded?.descriptor.placement ?? loadedModel.defaultPlacement).split(" · ")[0]}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Button variant="secondary" size="xs" onClick={() => openTask(loadedModel.task)}>
                    Open in studio
                  </Button>
                  <Button variant="ghost" size="xs" icon={<Power className="size-3" />} disabled={pipeline.status === "generating" || pipeline.status === "loading"} onClick={() => void disposeLoaded()}>
                    Eject &amp; free VRAM
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="mt-2.5 text-[14px] font-medium text-fg">Nothing loaded</div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-fg-3">
                  Pick a model below or press <span className="text-fg-2">Generate</span> in the studio. The first run streams weights from huggingface.co; later runs reuse the browser cache.
                </p>
                <div className="mt-3 font-mono text-[10.5px] text-fg-4">{MODELS.length} checkpoints · 5 creative tasks</div>
              </>
            )}
          </div>
        </div>

        {TASK_ORDER.map((task) => (
          <TaskSection key={task} task={task} />
        ))}

        <section>
          <div className="overline flex items-center gap-2 px-0.5">
            <span>GPU memory strategy</span>
          </div>
          <div className="mt-3 grid overflow-hidden rounded-xl border border-line bg-surface/40 md:grid-cols-3 md:divide-x md:divide-line max-md:divide-y max-md:divide-line">
            {PLACEMENTS.map((placement, index) => (
              <div key={placement} className="p-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10.5px] text-fg-5">0{index + 1}</span>
                  <span className="text-[13px] font-medium text-fg">{placementLabel(placement).split(" · ")[0]}</span>
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-fg-3">{placementHint(placement)}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 px-0.5 text-[11.5px] leading-relaxed text-fg-4">
            Memory strategy, GGUF quantisation, LoRA toggles and precision can be changed per model under <span className="text-fg-2">Model options</span> in the studio. Changing them swaps the loaded session on the next run. Model licences are set by their authors — review each one on Hugging Face before publishing or commercial use.
          </p>
        </section>
      </div>
    </div>
  );
}
