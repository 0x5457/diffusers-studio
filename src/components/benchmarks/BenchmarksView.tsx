import { useMemo } from "react";
import { ArrowUpRight, Clock, Gauge, Sparkles } from "lucide-react";
import { MEASURED_RUNS, TEST_SETUP } from "../../data/benchmarks";
import { SHOWCASE_EXAMPLES } from "../../data/showcase";
import { findModel, TASKS } from "../../engine/catalog";
import type { TaskId } from "../../engine/types";
import { cn } from "../../lib/cn";
import { formatClock, formatElapsed } from "../../lib/format";
import { themeVars } from "../../lib/theme";
import { useGalleryStore } from "../../store/gallery";
import { useStudioStore } from "../../store/studio";
import { toast } from "../../store/toasts";
import { Button } from "../ui/button";
import { TASK_ICONS } from "../ui/icons";

interface LocalStat {
  key: string;
  task: TaskId;
  modelId: string;
  count: number;
  avgMs: number;
  bestMs: number;
  lastAt: number;
}

function useLocalStats(): { total: number; avgMs: number; bestMs: number; groups: LocalStat[] } {
  const items = useGalleryStore((s) => s.items);
  return useMemo(() => {
    const groups = new Map<string, LocalStat>();
    let sum = 0;
    let best = Number.POSITIVE_INFINITY;
    let lastAt = 0;
    for (const item of items) {
      if (!item.durationMs || item.durationMs <= 0) continue;
      sum += item.durationMs;
      best = Math.min(best, item.durationMs);
      lastAt = Math.max(lastAt, item.createdAt);
      const key = `${item.task}|${item.modelId}`;
      const entry = groups.get(key);
      if (entry) {
        entry.count += 1;
        entry.avgMs += item.durationMs;
        entry.bestMs = Math.min(entry.bestMs, item.durationMs);
        entry.lastAt = Math.max(entry.lastAt, item.createdAt);
      } else {
        groups.set(key, { key, task: item.task, modelId: item.modelId, count: 1, avgMs: item.durationMs, bestMs: item.durationMs, lastAt: item.createdAt });
      }
    }
    const list = Array.from(groups.values())
      .map((g) => ({ ...g, avgMs: g.avgMs / g.count }))
      .sort((a, b) => b.lastAt - a.lastAt);
    return { total: items.length, avgMs: items.length ? sum / items.length : 0, bestMs: Number.isFinite(best) ? best : 0, groups: list };
  }, [items]);
}

const TONE_DOT: Record<string, string> = {
  good: "bg-emerald-400",
  warn: "bg-amber-400",
  neutral: "bg-fg-4",
};

export function BenchmarksView() {
  const local = useLocalStats();
  const openTask = useStudioStore((s) => s.openTask);
  const patchImage = useStudioStore((s) => s.patchImage);

  const useExample = (id: string) => {
    const example = SHOWCASE_EXAMPLES.find((e) => e.id === id);
    if (!example) return;
    patchImage({
      prompt: example.prompt,
      aspect: example.settings.aspect,
      base: example.settings.base,
      steps: example.settings.steps,
    });
    openTask("image");
    toast.success("Prompt loaded into the studio", `“${example.title}” · seed ${example.seed || "random"} was used for the showcased run.`);
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1400px] space-y-9 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-fg">Benchmarks &amp; examples</h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-fg-3">
              What we actually measured while testing the production build, how long things take, and the pictures that came out of it. Numbers come from one machine and one checkpoint — your GPU, browser and network will differ.
            </p>
          </div>
          <div className="inline-flex h-[30px] shrink-0 items-center gap-2 self-start rounded-lg border border-line bg-surface px-2.5 font-mono text-[11px] text-fg-3">
            <Gauge className="size-3.5 text-fg-4" /> 4 measured runs · 1 checkpoint
          </div>
        </div>

        <section>
          <div className="overline px-0.5">Test setup</div>
          <div className="mt-3 grid overflow-hidden rounded-xl border border-line bg-surface/40 sm:grid-cols-2 lg:grid-cols-3">
            {TEST_SETUP.map((row) => (
              <div key={row.label} className="border-b border-line px-4 py-3 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0 lg:border-b-0 lg:border-r lg:last:border-r-0 lg:[&:nth-child(3n)]:border-r-0 lg:[&:nth-child(n+4)]:border-t">
                <div className="overline text-fg-5">{row.label}</div>
                <div className="mt-1.5 text-[12.5px] leading-snug text-fg-2">{row.value}</div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-end justify-between px-0.5">
            <div>
              <div className="overline">Measured runs</div>
              <p className="mt-1 text-[12.5px] text-fg-4">Bonsai Image 4B · 4 inference steps · 1024 × 1024 PNG</p>
            </div>
            <span className="hidden font-mono text-[10.5px] text-fg-5 sm:inline">Chrome 159 · RTX 4060 Ti 8 GB · production bundle</span>
          </div>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {MEASURED_RUNS.map((run) => (
              <article key={run.id} className="flex flex-col rounded-xl border border-line bg-surface/40 p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <span className={cn("size-1.5 rounded-full", TONE_DOT[run.tone])} />
                  <span className="overline text-fg-3">{run.tag}</span>
                </div>
                <h3 className="mt-2 text-[15px] font-medium tracking-[-0.01em] text-fg">{run.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-fg-3">{run.summary}</p>
                <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
                  {run.metrics.map((metric) => (
                    <div key={metric.label} className="bg-panel px-3 py-2.5">
                      <div className="truncate font-mono text-[9.5px] uppercase tracking-[0.08em] text-fg-5" title={metric.label}>
                        {metric.label}
                      </div>
                      <div className="mt-1.5 font-mono text-[12px] font-medium tabular-nums leading-tight text-fg">{metric.value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3.5 flex items-start gap-2 border-t border-line pt-3 text-[11.5px] leading-relaxed text-fg-4">
                  <span className={cn("mt-[6px] size-1.5 shrink-0 rounded-full", TONE_DOT[run.tone])} />
                  {run.outcome}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section>
          <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
            <div>
              <div className="overline">Generated in this studio</div>
              <p className="mt-1 text-[12.5px] text-fg-4">Every picture below came out of the real model on the 8 GB card — no stock images or mock-ups.</p>
            </div>
            <span className="font-mono text-[10.5px] text-fg-5">{SHOWCASE_EXAMPLES.length} real runs · Bonsai Image 4B</span>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {SHOWCASE_EXAMPLES.map((example) => (
              <article key={example.id} style={themeVars(TASKS.image.theme)} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface/40">
                <a href={example.image} target="_blank" rel="noreferrer" className="group relative block overflow-hidden border-b border-line bg-panel" title="Open full size in a new tab">
                  <img src={example.image} alt={example.alt} loading="lazy" decoding="async" className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
                  <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md border border-white/10 bg-black/65 px-2 py-1 font-mono text-[10px] text-white/90 backdrop-blur-md">
                    {example.generationSeconds.toFixed(example.generationSeconds % 1 === 0 ? 0 : 1)} s <ArrowUpRight className="size-3" />
                  </span>
                </a>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-[14px] font-medium text-fg">{example.title}</h3>
                    <span className="shrink-0 font-mono text-[10.5px] text-fg-4">{example.modelName}</span>
                  </div>
                  <p className="mt-2 line-clamp-4 text-[12px] leading-relaxed text-fg-3">{example.prompt}</p>
                  <p className="mt-2.5 text-[11.5px] leading-relaxed text-fg-4">{example.blurb}</p>
                  <div className="mt-3.5 border-t border-line pt-3 font-mono text-[10.5px] leading-relaxed text-fg-4">
                    seed <span className="text-fg-3">{example.seed}</span> · {example.settings.steps} steps · {example.settings.base}×{example.settings.base} · {example.settings.aspect}
                    {example.firstRunSeconds ? ` · first run ${formatClock(example.firstRunSeconds)} incl. download` : ""}
                  </div>
                  <div className="mt-3.5 flex items-center gap-1.5">
                    <Button variant="primary" size="sm" icon={<Sparkles className="size-3.5" />} onClick={() => useExample(example.id)}>
                      Use this prompt
                    </Button>
                    <a
                      href={example.image}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-[30px] items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-fg-3 transition-colors hover:bg-white/[0.05] hover:text-fg"
                    >
                      Full size <ArrowUpRight className="size-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section>
          <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
            <div>
              <div className="overline">Your runs on this device</div>
              <p className="mt-1 text-[12.5px] text-fg-4">Computed locally from your gallery — generation time only, excluding the first weight download.</p>
            </div>
            {local.total > 0 && (
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-fg-4">
                <Clock className="size-3" /> {local.total} {local.total === 1 ? "result" : "results"} · avg {formatElapsed(local.avgMs / 1000)} · best {formatElapsed(local.bestMs / 1000)}
              </span>
            )}
          </div>
          <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface/40">
            {local.groups.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
                <p className="text-[13px] text-fg-3">No local runs yet. Generate something in the studio and your own timings will show up here.</p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={() => openTask("image")}>
                  Open the studio
                </Button>
              </div>
            ) : (
              <>
                <div className="hidden h-9 items-center gap-4 border-b border-line bg-panel/50 px-4 font-mono text-[10.5px] uppercase tracking-[0.1em] text-fg-4 sm:grid sm:grid-cols-[minmax(0,1fr)_72px_110px_110px]">
                  <span>Model &amp; task</span>
                  <span className="text-right">Runs</span>
                  <span className="text-right">Average</span>
                  <span className="text-right">Fastest</span>
                </div>
                <div className="divide-y divide-line">
                  {local.groups.map((group) => {
                    const meta = TASKS[group.task];
                    const Icon = TASK_ICONS[group.task];
                    const model = findModel(group.modelId);
                    return (
                      <div key={group.key} style={themeVars(meta.theme)} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid sm:grid-cols-[minmax(0,1fr)_72px_110px_110px]">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <Icon className="size-4 shrink-0" style={{ color: `rgb(${meta.theme.rgb})` }} strokeWidth={1.9} />
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-medium text-fg">{model?.name ?? group.modelId}</div>
                            <div className="mt-0.5 font-mono text-[10.5px] text-fg-4">
                              {meta.label} · {meta.title}
                            </div>
                          </div>
                        </div>
                        <div className="text-right font-mono text-[12px] tabular-nums text-fg-2 sm:text-right">{group.count}</div>
                        <div className="text-right font-mono text-[12px] tabular-nums text-fg sm:text-right">{formatElapsed(group.avgMs / 1000)}</div>
                        <div className="text-right font-mono text-[12px] tabular-nums text-fg-3 sm:text-right">{formatElapsed(group.bestMs / 1000)}</div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface/40 p-4 sm:p-5">
          <div className="overline">How to read these numbers</div>
          <div className="mt-3 grid gap-4 text-[12.5px] leading-relaxed text-fg-3 md:grid-cols-3">
            <div>
              <div className="font-medium text-fg-2">First run vs. later runs</div>
              <p className="mt-1">The first generation pays for the download and upload of weights (3.9 GB for Bonsai). Later runs restore cached weights in seconds and only pay for sampling.</p>
            </div>
            <div>
              <div className="font-medium text-fg-2">What changes sampling time</div>
              <p className="mt-1">Steps scale roughly linearly; pixels, frames and audio seconds grow memory and time. On 8 GB cards, Low VRAM offloads weights between stages and keeps repeat runs reliable.</p>
            </div>
            <div>
              <div className="font-medium text-fg-2">What we could not time here</div>
              <p className="mt-1">Qwen-Image 2.1, Kandinsky ImageSR, Wan 2.1 and ACE-Step passed compatibility checks on this GPU but were not downloaded during this test session. Treat their first-run time as “download + sampling”.</p>
            </div>
          </div>
        </section>

        <p className="pb-2 text-center font-mono text-[10.5px] text-fg-5">
          measured on {TEST_SETUP[0]!.value} · {TEST_SETUP[4]!.value} · December 2026
        </p>
      </div>
    </div>
  );
}
