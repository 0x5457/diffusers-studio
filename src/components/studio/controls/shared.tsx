import { useId, useState, type ReactNode } from "react";
import { ChevronDown, Dices, Eye, EyeOff, Info, Lock, LockOpen, Shuffle, TriangleAlert } from "lucide-react";
import {
  effectiveGuidance,
  effectiveSteps,
  placementHint,
  placementLabel,
  quantLabel,
  sessionKey,
  type ModelSpec,
  type QuantOption,
} from "../../../engine/catalog";
import { ASPECTS, type AspectPreset } from "../../../engine/dimensions";
import { descriptorForTask } from "../../../engine/forms";
import type { Placement, TaskId } from "../../../engine/types";
import { cn } from "../../../lib/cn";
import { randomSeed } from "../../../lib/format";
import { useStudioStore } from "../../../store/studio";
import { Badge, IconButton, Segmented, Slider, inputClass, selectClass } from "../../ui/primitives";

export function ControlSection({ title, aside, children, className }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-3.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist-500">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/* ── Prompt textarea ─────────────────────────────────────────────────────── */

export function PromptField({
  label = "Prompt",
  value,
  onChange,
  placeholder,
  rows = 4,
  onDice,
  diceTitle = "Surprise me",
  disabled,
  hint,
  footer,
  children,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  onDice?: () => void;
  diceTitle?: string;
  disabled?: boolean;
  hint?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-mist-200">
          {label}
        </label>
        <div className="flex items-center gap-1">
          {value && (
            <button type="button" onClick={() => onChange("")} className="rounded-lg px-2 py-1 text-[11.5px] text-mist-500 transition hover:bg-white/[0.06] hover:text-mist-200">
              Clear
            </button>
          )}
          {onDice && (
            <button type="button" onClick={onDice} disabled={disabled} title={diceTitle} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] font-medium text-mist-300 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-40">
              <Dices className="size-3.5" /> Surprise me
            </button>
          )}
        </div>
      </div>
      <div className="relative">
        <textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={rows}
          disabled={disabled}
          spellCheck={false}
          className={cn(
            inputClass,
            "resize-none leading-relaxed placeholder:text-mist-500/80 [field-sizing:content]",
            rows <= 2 ? "min-h-[64px]" : "min-h-[104px]",
            "max-h-[260px]",
          )}
        />
        <span className="pointer-events-none absolute bottom-2.5 right-3 font-mono text-[10px] tabular-nums text-mist-600">{value.length}</span>
      </div>
      {hint && <p className="text-xs leading-relaxed text-mist-400">{hint}</p>}
      {children}
      {footer}
    </div>
  );
}

export function PromptIdeas({ items, onPick, label = "Ideas" }: { items: { label: string; onClick: () => void }[]; onPick?: () => void; label?: string }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-0.5 text-[11px] font-medium text-mist-500">{label}</span>
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={item.onClick}
          className="max-w-full truncate rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11.5px] text-mist-300 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--accent-from)_45%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent-from)_12%,transparent)] hover:text-white"
        >
          {item.label}
        </button>
      ))}
      {onPick && (
        <button type="button" onClick={onPick} title="Shuffle ideas" className="flex size-6 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-mist-400 transition hover:text-white">
          <Shuffle className="size-3" />
        </button>
      )}
    </div>
  );
}

/* ── Aspect picker ───────────────────────────────────────────────────────── */

function RatioGlyph({ w, h, active }: { w: number; h: number; active: boolean }) {
  const max = 22;
  const scale = max / Math.max(w, h);
  const width = Math.max(8, Math.round(w * scale));
  const height = Math.max(8, Math.round(h * scale));
  return (
    <span className="flex h-11 w-full items-center justify-center">
      <span
        className={cn("block rounded-[5px] border-[1.5px] transition-all duration-200", active ? "accent-bg border-transparent shadow-[0_4px_12px_-4px_var(--accent-from)]" : "border-white/25 bg-white/[0.05] group-hover:border-white/45")}
        style={{ width, height }}
      />
    </span>
  );
}

export function AspectPicker({
  value,
  onChange,
  allowMatch = false,
  matchTitle,
}: {
  value: string;
  onChange: (value: string) => void;
  allowMatch?: boolean;
  matchTitle?: string;
}) {
  const options: AspectPreset[] = allowMatch ? [{ id: "match", label: "Match", name: "Match picture", w: 0, h: 0 }, ...ASPECTS] : ASPECTS;
  return (
    <div className={cn("grid gap-1.5", allowMatch ? "grid-cols-6" : "grid-cols-5")}>
      {options.map((aspect) => {
        const active = aspect.id === value;
        return (
          <button
            key={aspect.id}
            type="button"
            title={aspect.id === "match" ? matchTitle ?? "Match the last picture's aspect ratio" : `${aspect.name} · ${aspect.label}`}
            aria-pressed={active}
            onClick={() => onChange(aspect.id)}
            className={cn(
              "group flex flex-col items-center gap-1 rounded-xl border px-1 pb-2 pt-1.5 transition-all duration-200",
              active
                ? "border-[color-mix(in_srgb,var(--accent-from)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent-from)_12%,transparent)] text-white shadow-[0_8px_24px_-16px_var(--accent-from)]"
                : "border-white/[0.07] bg-white/[0.02] text-mist-400 hover:border-white/[0.16] hover:bg-white/[0.04] hover:text-mist-100",
            )}
          >
            {aspect.id === "match" ? (
              <span className="flex h-11 w-full items-center justify-center">
                <span className={cn("flex size-7 items-center justify-center rounded-lg border", active ? "accent-bg border-transparent text-[var(--accent-fg)]" : "border-white/25 text-mist-400 group-hover:border-white/45")}>
                  <svg viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2.5" y="4" width="15" height="12" rx="2" />
                    <circle cx="7" cy="8.5" r="1.2" />
                    <path d="m3.5 14 4-4 3 3 2.5-2.5 3.5 3.5" />
                  </svg>
                </span>
              </span>
            ) : (
              <RatioGlyph w={aspect.w} h={aspect.h} active={active} />
            )}
            <span className="text-[10.5px] font-medium leading-none">{aspect.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function SizeControl({
  options,
  value,
  onChange,
  label = "Resolution",
  hint,
}: {
  options: number[];
  value: number;
  onChange: (value: number) => void;
  label?: string;
  hint?: ReactNode;
}) {
  if (options.length <= 1) return hint ? <p className="text-xs leading-relaxed text-mist-400">{hint}</p> : null;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] font-medium text-mist-200">{label}</span>
        <span className="text-[11px] text-mist-500">target square side</span>
      </div>
      <Segmented
        fill
        size="sm"
        ariaLabel={label}
        value={value}
        onChange={onChange}
        options={options.map((size) => ({
          value: size,
          label: (
            <span className="font-mono">
              {size}
              <span className="ml-0.5 font-sans text-[10px] font-normal opacity-60">px</span>
            </span>
          ),
        }))}
      />
      {hint && <p className="text-xs leading-relaxed text-mist-400">{hint}</p>}
    </div>
  );
}

/* ── Sampling: steps, guidance, seed ─────────────────────────────────────── */

export function StepsControl({ model, useLora, value, onChange }: { model: ModelSpec; useLora: boolean; value: number; onChange: (value: number) => void }) {
  const spec = effectiveSteps(model, useLora);
  const range = spec.value;
  return (
    <Slider
      label="Inference steps"
      min={range.min}
      max={range.max}
      step={1}
      value={Math.max(range.min, Math.min(range.max, value))}
      onChange={onChange}
      format={(v) => `${v} ${v === 1 ? "step" : "steps"}`}
      ticks={range.max - range.min <= 24 ? [{ value: range.min, label: String(range.min) }, { value: range.default, label: `default ${range.default}` }, { value: range.max, label: String(range.max) }] : undefined}
      hint={spec.hint}
    />
  );
}

export function GuidanceControl({ model, useLora, value, onChange }: { model: ModelSpec; useLora: boolean; value: number; onChange: (value: number) => void }) {
  const spec = effectiveGuidance(model, useLora);
  if (!spec) return null;
  const current = spec.disabled ? (spec.fixed ?? spec.value.default) : Math.max(spec.value.min, Math.min(spec.value.max, value));
  const dynamicHint = !spec.disabled && spec.value.label === "True CFG" && current <= 1 ? "Guidance is off at 1 — the fastest path. Raise it to enable the negative prompt." : spec.note ?? spec.value.hint;
  return (
    <div className="space-y-1">
      <Slider
        label={spec.value.label}
        min={spec.value.min}
        max={spec.value.max}
        step={spec.value.step}
        value={current}
        disabled={spec.disabled}
        onChange={onChange}
        format={(v) => (v <= 1 ? `${v.toFixed(1)} · off` : v.toFixed(1))}
        hint={dynamicHint}
      />
    </div>
  );
}

export function SeedControl({ task }: { task: TaskId }) {
  const form = useStudioStore((s) => (task === "image" ? s.image : task === "edit" ? s.edit : task === "video" ? s.video : s.music));
  const setSeed = useStudioStore((s) => s.setSeed);
  const id = useId();
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[13px] font-medium text-mist-200">
          Seed
        </label>
        <button
          type="button"
          onClick={() => useStudioStore.getState().patchForTaskSeedLock(task, !form.seedLocked)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
            form.seedLocked ? "border-amber-400/30 bg-amber-400/10 text-amber-200" : "border-white/[0.08] bg-white/[0.03] text-mist-400 hover:text-mist-200",
          )}
          title={form.seedLocked ? "Seed is fixed — click to randomise each run" : "Seed is randomised on every run — click to lock"}
        >
          {form.seedLocked ? <Lock className="size-3" /> : <LockOpen className="size-3" />}
          {form.seedLocked ? "Locked" : "Random each run"}
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        <input
          id={id}
          type="number"
          min={0}
          step={1}
          value={form.seed}
          onChange={(event) => {
            const parsed = Number.parseInt(event.target.value, 10);
            if (Number.isFinite(parsed)) setSeed(task, Math.max(0, parsed));
          }}
          className={cn(inputClass, "font-mono text-[13px] tabular-nums")}
        />
        <IconButton label="New random seed" variant="outline" onClick={() => setSeed(task, randomSeed())}>
          <Dices className="size-4" />
        </IconButton>
      </div>
      <p className="text-xs leading-relaxed text-mist-400">
        {form.seedLocked ? "Fixed seed: the same prompt and settings reproduce this exact noise." : "A fresh seed is drawn for every run and stored with the result."}
      </p>
    </div>
  );
}

/* ── Advanced / model options ────────────────────────────────────────────── */

export function AdvancedSection({ children, title = "Model options", description, defaultOpen = false }: { children: ReactNode; title?: string; description?: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02]">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-white/[0.025]">
        <span className="flex size-7 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-mist-300">
          <svg viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d="M4 6h8M16 6h0M4 14h0M16 14h-8" />
            <circle cx="14" cy="6" r="1.8" />
            <circle cx="6" cy="14" r="1.8" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-medium text-mist-100">{title}</span>
          {description && <span className="mt-0.5 block truncate text-[11.5px] text-mist-500">{description}</span>}
        </span>
        <ChevronDown className={cn("size-4 text-mist-400 transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && <div className="space-y-4 border-t border-white/[0.06] px-3.5 pb-4 pt-4 animate-fade">{children}</div>}
    </div>
  );
}

export function PlacementControl({ value, onChange, disabled }: { value: Placement; onChange: (value: Placement) => void; disabled?: boolean }) {
  return (
    <div className="space-y-2">
      <div className="text-[13px] font-medium text-mist-200">GPU memory strategy</div>
      <Segmented
        fill
        size="sm"
        ariaLabel="GPU memory strategy"
        value={value}
        onChange={(v) => !disabled && onChange(v)}
        options={[
          { value: "fast", label: "Fast", title: placementLabel("fast") },
          { value: "balanced", label: "Balanced", title: placementLabel("balanced") },
          { value: "low", label: "Low VRAM", title: placementLabel("low") },
        ]}
      />
      <p className="text-xs leading-relaxed text-mist-400">{placementHint(value)}</p>
    </div>
  );
}

export function QuantControl({ model, value, onChange, label = "Denoiser quantisation" }: { model: ModelSpec; value?: string; onChange: (file: string) => void; label?: string }) {
  if (!model.gguf?.length) return null;
  const selected = model.gguf.find((q) => q.file === value) ?? model.gguf[0]!;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] font-medium text-mist-200">{label}</span>
        <span className="font-mono text-[11px] text-mist-400">≈ {selected.sizeGb.toFixed(1)} GB total</span>
      </div>
      <select className={selectClass} value={selected.file} onChange={(event) => onChange(event.target.value)} aria-label={label}>
        {model.gguf.map((q: QuantOption) => (
          <option key={q.file} value={q.file} className="bg-ink-900">
            {q.label} · ≈ {q.sizeGb.toFixed(1)} GB{q.note ? ` — ${q.note}` : ""}
          </option>
        ))}
      </select>
      <p className="text-xs leading-relaxed text-mist-400">
        {selected.note ? `${selected.note}. ` : ""}Sizes include the shared text encoder and VAE. Larger quants preserve finer detail; smaller ones load faster and fit tighter VRAM.
      </p>
    </div>
  );
}

export function TokenField({ model, value, onChange }: { model: ModelSpec; value: string; onChange: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-mist-200">
          Hugging Face read token
        </label>
        <Badge tone="warn">Required · gated</Badge>
      </div>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="hf_…"
          autoComplete="off"
          spellCheck={false}
          className={cn(inputClass, "pr-11 font-mono text-[12.5px]")}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide token" : "Show token"}
          className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-mist-400 transition hover:bg-white/[0.06] hover:text-white"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      <p className="text-xs leading-relaxed text-mist-400">
        Accept the model licence on{" "}
        <a href={`https://huggingface.co/${model.id}`} target="_blank" rel="noreferrer" className="text-mist-200 underline decoration-white/25 underline-offset-2 hover:decoration-white">
          huggingface.co/{model.id.split("/")[0]}/{model.id.split("/")[1]?.slice(0, 12)}…
        </a>{" "}
        first. The token is kept in memory for this tab only — never stored, logged or bundled.
      </p>
    </div>
  );
}

export function Callout({ tone = "info", children, icon }: { tone?: "info" | "warn" | "accent"; children: ReactNode; icon?: ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs leading-relaxed",
        tone === "info" && "border-white/[0.07] bg-white/[0.025] text-mist-300",
        tone === "warn" && "border-amber-400/25 bg-amber-400/[0.07] text-amber-100/90",
        tone === "accent" && "border-[color-mix(in_srgb,var(--accent-from)_30%,transparent)] bg-[color-mix(in_srgb,var(--accent-from)_9%,transparent)] text-mist-200",
      )}
    >
      <span className="mt-0.5 shrink-0 text-current opacity-80">{icon ?? (tone === "warn" ? <TriangleAlert className="size-3.5" /> : <Info className="size-3.5" />)}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Warns when the current form targets a different session than the model loaded on the GPU. */
export function ModelSwapHint({ task }: { task: TaskId }) {
  const loaded = useStudioStore((s) => s.pipeline.loaded);
  const key = useStudioStore((s) => sessionKey(descriptorForTask(s, task)));
  if (!loaded || loaded.sessionKey === key) return null;
  return (
    <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-amber-200/85">
      <Info className="mt-0.5 size-3.5 shrink-0" />
      These options differ from the loaded session — the current model will be swapped on the next run.
    </p>
  );
}


export { quantLabel };
