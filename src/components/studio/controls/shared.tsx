import { useId, useState, type ReactNode } from "react";
import { Collapsible as RadixCollapsible } from "radix-ui";
import { ChevronDown, Dices, Eye, EyeOff, Info, Lock, LockOpen, SlidersHorizontal, TriangleAlert } from "lucide-react";
import {
  effectiveGuidance,
  effectiveSteps,
  placementHint,
  placementLabel,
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
import { IconButton } from "../../ui/button";
import { SelectContent, SelectItem, SelectRoot, SelectTrigger, SelectValue } from "../../ui/select";
import { Slider } from "../../ui/slider";
import { Switch } from "../../ui/switch";
import { Segmented } from "../../ui/toggle-group";
import { Badge } from "../../ui/primitives";
import { Tip } from "../../ui/tooltip";

export function ControlSection({ title, aside, children, className }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-3.5", className)}>
      <div className="flex h-5 items-center justify-between gap-2">
        <h3 className="overline">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/* ── Labels & fields ─────────────────────────────────────────────────────── */

export function FieldRow({ label, aside, children }: { label: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex min-h-5 items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium text-fg-2">{label}</span>
        {aside}
      </div>
      {children}
    </div>
  );
}

export function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  disabled,
  format,
  ticks,
  hint,
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  format?: (value: number) => string;
  ticks?: { value: number; label: string }[];
  hint?: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex h-5 items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium text-fg-2">{label}</span>
        <span className="font-mono text-[12px] tabular-nums text-fg-2">{format ? format(value) : value}</span>
      </div>
      <Slider value={value} min={min} max={max} step={step} onChange={onChange} disabled={disabled} ariaLabel={typeof label === "string" ? label : undefined} />
      {ticks && (
        <div className="flex justify-between pt-0.5 font-mono text-[10.5px] text-fg-5">
          {ticks.map((tick) => (
            <span key={tick.value} className={cn("transition-colors", Math.abs(tick.value - value) < step / 1.5 && "text-fg-3")}>
              {tick.label}
            </span>
          ))}
        </div>
      )}
      {hint && <p className="text-[11.5px] leading-relaxed text-fg-4">{hint}</p>}
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  hint,
  aside,
}: {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  hint?: ReactNode;
  aside?: ReactNode;
}) {
  const current = options.find((o) => o.value === value);
  return (
    <FieldRow label={label} aside={aside}>
      <SelectRoot value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={typeof label === "string" ? label : undefined}>
          <SelectValue placeholder={current?.label ?? "Select…"}>{current?.label}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </SelectRoot>
      {hint && <p className="text-[11.5px] leading-relaxed text-fg-4">{hint}</p>}
    </FieldRow>
  );
}

/* ── Prompt ──────────────────────────────────────────────────────────────── */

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
    <div className="space-y-2">
      <div className="flex h-5 items-center justify-between gap-2">
        <label htmlFor={id} className="text-[12.5px] font-medium text-fg-2">
          {label}
        </label>
        <div className="flex items-center gap-0.5">
          {value && (
            <button type="button" onClick={() => onChange("")} className="h-6 rounded-md px-2 text-[11.5px] text-fg-4 transition-colors hover:bg-white/[0.05] hover:text-fg-2">
              Clear
            </button>
          )}
          {onDice && (
            <button
              type="button"
              onClick={onDice}
              disabled={disabled}
              title={diceTitle}
              className="inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-[11.5px] font-medium text-fg-3 transition-colors hover:bg-white/[0.05] hover:text-fg disabled:opacity-40"
            >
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
          className={cn("field resize-none leading-relaxed [field-sizing:content]", rows <= 2 ? "min-h-[60px]" : "min-h-[104px]", "max-h-[260px]")}
        />
        <span className="pointer-events-none absolute bottom-2 right-2.5 font-mono text-[10px] tabular-nums text-fg-5">{value.length}</span>
      </div>
      {hint && <p className="text-[11.5px] leading-relaxed text-fg-4">{hint}</p>}
      {children}
      {footer}
    </div>
  );
}

export function PromptIdeas({ items, label = "Ideas" }: { items: { label: string; onClick: () => void }[]; label?: string }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-0.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-fg-5">{label}</span>
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={item.onClick}
          className="inline-flex h-[26px] max-w-full items-center truncate rounded-md border border-line bg-surface px-2 text-[11.5px] text-fg-2 transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-fg"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/* ── Aspect & size ───────────────────────────────────────────────────────── */

function RatioGlyph({ w, h, active }: { w: number; h: number; active: boolean }) {
  const max = 18;
  const scale = max / Math.max(w, h);
  const width = Math.max(7, Math.round(w * scale));
  const height = Math.max(7, Math.round(h * scale));
  return (
    <span className="flex h-5 w-full items-center justify-center">
      <span
        className={cn(
          "block rounded-[3px] border-[1.5px] transition-colors duration-150",
          active ? "border-transparent bg-[var(--accent)]" : "border-fg-4 group-hover:border-fg-2",
        )}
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
  const options: (AspectPreset & { match?: boolean })[] = allowMatch
    ? [{ id: "match", label: "Match", name: "Match picture", w: 0, h: 0, match: true }, ...ASPECTS]
    : ASPECTS;
  return (
    <div className={cn("grid gap-1.5", allowMatch ? "grid-cols-6" : "grid-cols-5")}>
      {options.map((aspect) => {
        const active = aspect.id === value;
        return (
          <button
            key={aspect.id}
            type="button"
            aria-pressed={active}
            title={aspect.match ? matchTitle ?? "Match the last picture's aspect ratio" : `${aspect.name} · ${aspect.label}`}
            onClick={() => onChange(aspect.id)}
            className={cn(
              "group flex h-[54px] flex-col items-center justify-center gap-1.5 rounded-lg border px-1 transition-colors duration-150",
              active
                ? "border-[color-mix(in_srgb,var(--accent)_45%,transparent)] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] text-fg"
                : "border-line bg-surface text-fg-3 hover:border-line-strong hover:bg-surface-2 hover:text-fg-2",
            )}
          >
            {aspect.match ? (
              <span className="flex h-5 w-full items-center justify-center">
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2.5" y="4" width="15" height="12" rx="2" />
                  <circle cx="7" cy="8.5" r="1.2" />
                  <path d="m3.5 14 4-4 3 3 2.5-2.5 3.5 3.5" />
                </svg>
              </span>
            ) : (
              <RatioGlyph w={aspect.w} h={aspect.h} active={active} />
            )}
            <span className="font-mono text-[10px] leading-none">{aspect.label}</span>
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
  if (options.length <= 1) return hint ? <p className="text-[11.5px] leading-relaxed text-fg-4">{hint}</p> : null;
  return (
    <FieldRow label={label} aside={<span className="font-mono text-[10.5px] text-fg-5">square side</span>}>
      <Segmented
        fill
        size="sm"
        ariaLabel={label}
        value={value}
        onChange={onChange}
        options={options.map((size) => ({
          value: size,
          label: (
            <span className="font-mono tabular-nums">
              {size}
              <span className="ml-0.5 opacity-50">px</span>
            </span>
          ),
        }))}
      />
      {hint && <p className="text-[11.5px] leading-relaxed text-fg-4">{hint}</p>}
    </FieldRow>
  );
}

/* ── Sampling controls ───────────────────────────────────────────────────── */

export function StepsControl({ model, useLora, value, onChange }: { model: ModelSpec; useLora: boolean; value: number; onChange: (value: number) => void }) {
  const spec = effectiveSteps(model, useLora);
  const range = spec.value;
  return (
    <SliderField
      label="Inference steps"
      min={range.min}
      max={range.max}
      step={1}
      value={Math.max(range.min, Math.min(range.max, value))}
      onChange={onChange}
      format={(v) => `${v} ${v === 1 ? "step" : "steps"}`}
      ticks={
        range.max - range.min <= 30
          ? [
              { value: range.min, label: String(range.min) },
              { value: range.default, label: `default ${range.default}` },
              { value: range.max, label: String(range.max) },
            ]
          : undefined
      }
      hint={spec.hint}
    />
  );
}

export function GuidanceControl({ model, useLora, value, onChange }: { model: ModelSpec; useLora: boolean; value: number; onChange: (value: number) => void }) {
  const spec = effectiveGuidance(model, useLora);
  if (!spec) return null;
  const current = spec.disabled ? (spec.fixed ?? spec.value.default) : Math.max(spec.value.min, Math.min(spec.value.max, value));
  const hint = !spec.disabled && spec.value.label === "True CFG" && current <= 1 ? "Guidance is off at 1 — the fastest path. Raise it to enable the negative prompt." : spec.note ?? spec.value.hint;
  return (
    <SliderField
      label={spec.value.label}
      min={spec.value.min}
      max={spec.value.max}
      step={spec.value.step}
      value={current}
      disabled={spec.disabled}
      onChange={onChange}
      format={(v) => (v <= 1 ? `${v.toFixed(1)} · off` : v.toFixed(1))}
      hint={hint}
    />
  );
}

export function SeedControl({ task }: { task: TaskId }) {
  const form = useStudioStore((s) => (task === "image" ? s.image : task === "edit" ? s.edit : task === "video" ? s.video : s.music));
  const setSeed = useStudioStore((s) => s.setSeed);
  const setLock = useStudioStore((s) => s.patchForTaskSeedLock);
  const id = useId();
  return (
    <div className="space-y-2">
      <div className="flex h-5 items-center justify-between gap-2">
        <label htmlFor={id} className="text-[12.5px] font-medium text-fg-2">
          Seed
        </label>
        <button
          type="button"
          onClick={() => setLock(task, !form.seedLocked)}
          title={form.seedLocked ? "Seed is fixed — click to randomise each run" : "Seed is randomised on every run — click to lock"}
          className={cn(
            "inline-flex h-6 items-center gap-1.5 rounded-md px-1.5 text-[11.5px] font-medium transition-colors",
            form.seedLocked ? "text-amber-200/90 hover:bg-amber-400/10" : "text-fg-4 hover:bg-white/[0.05] hover:text-fg-2",
          )}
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
          className="field h-[34px] font-mono text-[12.5px] tabular-nums"
        />
        <IconButton label="New random seed" variant="secondary" size="md" onClick={() => setSeed(task, randomSeed())}>
          <Dices className="size-3.5" />
        </IconButton>
      </div>
      <p className="text-[11.5px] leading-relaxed text-fg-4">
        {form.seedLocked ? "Fixed seed: the same prompt and settings reproduce this exact noise." : "A fresh seed is drawn for every run and stored with the result."}
      </p>
    </div>
  );
}

/* ── Advanced / model options ────────────────────────────────────────────── */

export function AdvancedSection({
  children,
  title = "Model options",
  description,
  defaultOpen = false,
}: {
  children: ReactNode;
  title?: string;
  description?: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <RadixCollapsible.Root open={open} onOpenChange={setOpen} className="overflow-hidden rounded-lg border border-line bg-surface/50">
      <RadixCollapsible.Trigger className="group flex h-10 w-full items-center gap-2.5 px-3 text-left transition-colors hover:bg-white/[0.025]">
        <SlidersHorizontal className="size-3.5 shrink-0 text-fg-4" />
        <span className="shrink-0 text-[12.5px] font-medium text-fg-2">{title}</span>
        {description && <span className="min-w-0 flex-1 truncate text-right font-mono text-[10.5px] text-fg-5">{description}</span>}
        <ChevronDown className={cn("size-3.5 shrink-0 text-fg-4 transition-transform duration-200", open && "rotate-180", !description && "ml-auto")} />
      </RadixCollapsible.Trigger>
      <RadixCollapsible.Content className="border-t border-line px-3 py-3.5 data-[state=open]:animate-rise">
        <div className="space-y-4">{children}</div>
      </RadixCollapsible.Content>
    </RadixCollapsible.Root>
  );
}

export function SwitchRow({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-3", disabled && "opacity-60")}>
      <div className="min-w-0 space-y-0.5">
        <div className="text-[12.5px] font-medium text-fg-2">{label}</div>
        {description && <div className="text-[11.5px] leading-relaxed text-fg-4">{description}</div>}
      </div>
      <Switch checked={checked} onChange={onChange} disabled={disabled} ariaLabel={typeof label === "string" ? label : "Toggle"} className="mt-0.5" />
    </div>
  );
}

export function PlacementControl({ value, onChange }: { value: Placement; onChange: (value: Placement) => void }) {
  return (
    <div className="space-y-2">
      <div className="text-[12.5px] font-medium text-fg-2">GPU memory strategy</div>
      <Segmented
        fill
        size="sm"
        ariaLabel="GPU memory strategy"
        value={value}
        onChange={onChange}
        options={[
          { value: "fast", label: "Fast", title: placementLabel("fast") },
          { value: "balanced", label: "Balanced", title: placementLabel("balanced") },
          { value: "low", label: "Low VRAM", title: placementLabel("low") },
        ]}
      />
      <p className="text-[11.5px] leading-relaxed text-fg-4">{placementHint(value)}</p>
    </div>
  );
}

export function QuantControl({ model, value, onChange, label = "Denoiser quantisation" }: { model: ModelSpec; value?: string; onChange: (file: string) => void; label?: string }) {
  if (!model.gguf?.length) return null;
  const selected = model.gguf.find((q) => q.file === value) ?? model.gguf[0]!;
  return (
    <div className="space-y-2">
      <div className="flex h-5 items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium text-fg-2">{label}</span>
        <span className="font-mono text-[11px] text-fg-4">≈ {selected.sizeGb.toFixed(1)} GB total</span>
      </div>
      <SelectRoot value={selected.file} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue>
            <span className="font-mono">{selected.label}</span>
            <span className="ml-1.5 text-fg-4">· ≈ {selected.sizeGb.toFixed(1)} GB</span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {model.gguf.map((q: QuantOption) => (
            <SelectItem key={q.file} value={q.file}>
              <span className="font-mono">{q.label}</span>
              <span className="ml-2 text-fg-4">≈ {q.sizeGb.toFixed(1)} GB</span>
              {q.note && <span className="ml-2 text-fg-4">· {q.note}</span>}
            </SelectItem>
          ))}
        </SelectContent>
      </SelectRoot>
      <p className="text-[11.5px] leading-relaxed text-fg-4">
        {selected.note ? `${selected.note}. ` : ""}Sizes include shared components. Larger quants preserve fine detail; smaller ones fit tighter VRAM.
      </p>
    </div>
  );
}

export function TokenField({ model, value, onChange }: { model: ModelSpec; value: string; onChange: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  return (
    <div className="space-y-2">
      <div className="flex h-5 items-center justify-between gap-2">
        <label htmlFor={id} className="text-[12.5px] font-medium text-fg-2">
          Hugging Face read token
        </label>
        <Badge tone="warn">Gated · required</Badge>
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
          className="field h-[34px] pr-9 font-mono text-[12px]"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide token" : "Show token"}
          className="absolute right-1 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-fg-4 transition-colors hover:bg-white/[0.06] hover:text-fg"
        >
          {visible ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        </button>
      </div>
      <p className="text-[11.5px] leading-relaxed text-fg-4">
        Accept the model licence on{" "}
        <a href={`https://huggingface.co/${model.id}`} target="_blank" rel="noreferrer" className="text-fg-2 underline decoration-white/20 underline-offset-2 transition-colors hover:text-fg hover:decoration-white/60">
          huggingface.co/{model.id.split("/")[0]}
        </a>{" "}
        first. The token stays in memory for this tab only.
      </p>
    </div>
  );
}

export function Callout({ tone = "info", children, icon }: { tone?: "info" | "warn"; children: ReactNode; icon?: ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-[11.5px] leading-relaxed",
        tone === "info" ? "border-line bg-surface/60 text-fg-3" : "border-amber-400/15 bg-amber-400/[0.045] text-amber-100/80",
      )}
    >
      <span className="mt-[1px] shrink-0 opacity-80">{icon ?? (tone === "warn" ? <TriangleAlert className="size-3.5" /> : <Info className="size-3.5" />)}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function ModelSwapHint({ task }: { task: TaskId }) {
  const loaded = useStudioStore((s) => s.pipeline.loaded);
  const key = useStudioStore((s) => sessionKey(descriptorForTask(s, task)));
  if (!loaded || loaded.sessionKey === key) return null;
  return (
    <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-amber-200/80">
      <Info className="mt-[3px] size-3.5 shrink-0" />
      These options differ from the loaded session — the current model will be swapped on the next run.
    </p>
  );
}

export { Tip };
