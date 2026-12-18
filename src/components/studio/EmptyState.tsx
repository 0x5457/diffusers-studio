import { ArrowRight, UploadCloud } from "lucide-react";
import { showcaseForTask, type ShowcaseExample } from "../../data/showcase";
import { effectiveSteps, getModel, TASKS } from "../../engine/catalog";
import { cn } from "../../lib/cn";
import { EDIT_PROMPTS, IMAGE_PROMPTS, SONG_PRESETS, VIDEO_PROMPTS } from "../../lib/prompts";
import { useStudioStore } from "../../store/studio";
import { useFormsState } from "../../store/selectors";
import { Button } from "../ui/button";
import { Dropzone } from "./ImageDropzone";

function scrollToControls(): void {
  if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
    window.setTimeout(() => document.getElementById("controls-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
  }
}

function UpscaleEmptyState() {
  const setUpscalePicture = useStudioStore((s) => s.setUpscalePicture);
  const forms = useFormsState();
  const pic = forms.upscaleImage;
  const { scale, creativity } = forms.upscale;
  const outW = pic ? Math.round(pic.width * scale) : 0;
  const outH = pic ? Math.round(pic.height * scale) : 0;
  const mp = pic ? (outW * outH) / 1_000_000 : 0;

  if (pic) {
    return (
      <div className="relative flex min-h-[540px] flex-1 flex-col overflow-hidden rounded-xl border border-line bg-surface/30 animate-fade-in">
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-3.5">
          <span className="overline">Source picture</span>
          <span className="font-mono text-[11px] tabular-nums text-fg-3">
            {pic.width} × {pic.height}
          </span>
        </div>
        <div className="dot-grid relative flex flex-1 items-center justify-center p-5 sm:p-8">
          <div className="checkerboard relative inline-flex max-w-full items-center justify-center overflow-hidden rounded-lg border border-line p-1.5 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.9)]">
            <img src={pic.previewUrl} alt={pic.name} className="max-h-[min(42dvh,400px)] max-w-full rounded-md object-contain" />
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-line bg-panel/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11.5px] text-fg-3">
            <span>
              {pic.width} × {pic.height}
            </span>
            <ArrowRight className="size-3.5 text-fg-5" />
            <span className="font-medium text-fg">
              {outW} × {outH}
            </span>
            <span className="text-fg-5">·</span>
            <span className="text-fg-4">
              {scale}× · {mp >= 10 ? mp.toFixed(0) : mp.toFixed(1)} MP · creativity {creativity}/8
            </span>
          </div>
          <span className="text-[11.5px] text-fg-4">Press “Upscale image” to start</span>
        </div>
      </div>
    );
  }

  return (
    <Dropzone
      onFiles={(files) => files[0] && void setUpscalePicture(files[0])}
      className={({ dragging }) =>
        cn(
          "dot-grid relative flex min-h-[540px] flex-1 flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed px-5 py-14 text-center transition-colors duration-200 sm:px-10",
          dragging ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_6%,transparent)]" : "border-white/[0.13] bg-surface/30 hover:border-white/[0.24] hover:bg-surface/50",
        )
      }
    >
      {({ dragging }) => (
        <div className="relative flex flex-col items-center">
          <div className="flex size-12 items-center justify-center rounded-xl border border-line bg-panel">
            <UploadCloud className="size-5 text-[var(--accent)]" strokeWidth={1.9} />
          </div>
          <h2 className="mt-5 text-[26px] font-semibold tracking-[-0.03em] text-fg sm:text-[30px]">{dragging ? "Drop it right here" : "Drop an image to upscale"}</h2>
          <p className="mt-2.5 max-w-md text-[13.5px] leading-relaxed text-fg-3">
            Clean it up at <span className="text-fg-2">1×</span>, double it at <span className="text-fg-2">2×</span> or quadruple it at <span className="text-fg-2">4×</span>. Click to browse, drag a file in, or paste from the clipboard with ⌘V.
          </p>
          <span className="mt-6 inline-flex h-9 items-center gap-2 rounded-lg bg-fg px-3.5 text-[13px] font-[560] text-[#0a0b0d] shadow-[0_1px_0_rgba(255,255,255,0.35)_inset]">
            <UploadCloud className="size-4" /> Choose a picture
          </span>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 font-mono text-[10.5px] text-fg-5">
            <span>4.4 GB first-run download</span>
            <span className="text-fg-5">·</span>
            <span>one flow step per tile</span>
            <span className="text-fg-5">·</span>
            <span>PNG · JPEG · WebP · 40 MB max</span>
          </div>
        </div>
      )}
    </Dropzone>
  );
}

function ShowcaseStrip({ examples, onPick }: { examples: ShowcaseExample[]; onPick: (example: ShowcaseExample) => void }) {
  if (!examples.length) return null;
  return (
    <div className="mt-6 w-full max-w-[540px]">
      <div className="flex items-center justify-between px-0.5">
        <span className="overline">Made in this studio</span>
        <span className="font-mono text-[10px] text-fg-5">real runs · Bonsai Image 4B</span>
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        {examples.map((example) => (
          <button
            key={example.id}
            type="button"
            title={`Use this prompt — seed ${example.seed || "shown on the Benchmarks page"}, ${example.generationSeconds.toFixed(0)} s`}
            onClick={() => onPick(example)}
            className="group relative overflow-hidden rounded-lg border border-line bg-surface text-left transition-colors hover:border-line-strong"
          >
            <img src={example.image} alt={example.alt} loading="lazy" decoding="async" className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-2 pt-7">
              <div className="truncate text-[11px] font-medium text-white sm:text-[11.5px]">{example.title}</div>
              <div className="whitespace-nowrap font-mono text-[9.5px] text-white/60 sm:text-[10px]">
                {example.generationSeconds.toFixed(example.generationSeconds % 1 === 0 ? 0 : 1)} s · {example.settings.steps} steps
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function EmptyState() {
  const activeTask = useStudioStore((s) => s.activeTask);
  const forms = useFormsState();
  const meta = TASKS[activeTask];
  const model = getModel(forms.modelByTask[activeTask]);
  const patchImage = useStudioStore((s) => s.patchImage);
  const patchEdit = useStudioStore((s) => s.patchEdit);
  const patchVideo = useStudioStore((s) => s.patchVideo);
  const patchMusic = useStudioStore((s) => s.patchMusic);

  if (activeTask === "upscale") return <UpscaleEmptyState />;

  const editPics = activeTask === "edit" ? forms.editImages : [];
  const lastEditPic = editPics.at(-1);

  interface Row {
    label: string;
    snippet: string;
    onClick: () => void;
  }
  let rows: Row[] = [];
  let listTitle = "Start with an example";
  if (activeTask === "image") {
    rows = IMAGE_PROMPTS.slice(0, 4).map((p) => ({ label: p.label, snippet: p.text, onClick: () => { patchImage({ prompt: p.text }); scrollToControls(); } }));
  } else if (activeTask === "edit") {
    const source = editPics.length ? EDIT_PROMPTS : IMAGE_PROMPTS;
    listTitle = editPics.length ? "Edit ideas" : "Start with an example";
    rows = source.slice(0, 4).map((p) => ({ label: p.label, snippet: p.text, onClick: () => { patchEdit({ prompt: p.text }); scrollToControls(); } }));
  } else if (activeTask === "video") {
    rows = VIDEO_PROMPTS.slice(0, 4).map((p) => ({ label: p.label, snippet: p.text, onClick: () => { patchVideo({ prompt: p.text }); scrollToControls(); } }));
  } else {
    rows = SONG_PRESETS.slice(0, 4).map((preset) => ({
      label: preset.label,
      snippet: preset.style,
      onClick: () => {
        patchMusic({
          prompt: preset.style,
          lyrics: preset.lyrics,
          duration: preset.duration,
          autoBpm: false,
          bpm: preset.bpm,
          keyscale: preset.keyscale,
          timesignature: preset.timesignature,
          language: "en",
        });
        scrollToControls();
      },
    }));
  }

  const headline = lastEditPic ? "Describe the change" : meta.headline;
  const sub = lastEditPic
    ? `Qwen-Image is ready to edit ${editPics.length === 1 ? "your picture (Picture 1)" : `${editPics.length} pictures — the last one is Picture ${editPics.length}`}. Say what to keep and what to change.`
    : meta.sub;

  const useLora = activeTask === "image" ? (model.lora?.mode === "toggle" ? forms.image.useLora : false) : false;
  const pillMeta =
    activeTask === "image"
      ? `${model.name} · ${effectiveSteps(model, useLora).value.default} steps · ${model.sizeLabel}`
      : activeTask === "video"
        ? `${model.name} · ${model.video?.fps} fps · ${model.sizeLabel}`
        : activeTask === "music"
          ? `${model.name} · 48 kHz stereo · ${model.sizeLabel}`
          : `${model.name} · ${model.sizeLabel}`;

  const showcase = activeTask === "image" ? showcaseForTask("image") : [];
  const applyShowcase = (example: ShowcaseExample) => {
    patchImage({ prompt: example.prompt, aspect: example.settings.aspect, base: example.settings.base, steps: example.settings.steps });
    scrollToControls();
  };

  const facts: string[] = [];
  if (activeTask === "image") facts.push(`${model.sizeLabel} first-run download`, `${effectiveSteps(model, useLora).value.default} steps`, model.license);
  else if (activeTask === "edit") facts.push(`${model.sizeLabel} first-run download`, "text-to-image + instruction editing", "up to 4 reference pictures");
  else if (activeTask === "video") facts.push(`${model.sizeLabel} first-run download`, "480p · 16 fps · H.264 MP4", "one continuous shot");
  else facts.push(`${model.sizeLabel} first-run download`, "48 kHz stereo WAV", "vocals + instruments from lyrics");

  return (
    <div className="relative flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border border-line bg-surface/30 animate-fade-in">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(72%_60%_at_50%_18%,black,transparent)]" />
      <div className="relative mx-auto flex w-full max-w-[720px] flex-1 flex-col items-center justify-center px-5 py-10 text-center sm:px-8 sm:py-12">
        <div className="inline-flex h-7 items-center gap-2 rounded-full border border-line bg-panel px-3 font-mono text-[10.5px] text-fg-3">
          <span className="size-1.5 rounded-full" style={{ background: `rgb(${meta.theme.rgb})` }} />
          {pillMeta}
        </div>

        <h1 className="mt-5 text-balance text-[32px] font-semibold leading-[1.06] tracking-[-0.035em] text-fg sm:text-[38px]">{headline}</h1>
        <p className="mt-3 max-w-lg text-[13.5px] leading-relaxed text-fg-3">{sub}</p>

        {lastEditPic && (
          <div className="mt-6 flex w-full max-w-[540px] items-center gap-3 rounded-xl border border-line bg-panel/80 p-2.5 pr-3.5 text-left">
            <img src={lastEditPic.previewUrl} alt={lastEditPic.name} className="size-11 shrink-0 rounded-md border border-line object-cover" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12.5px] font-medium text-fg">{editPics.length === 1 ? "Picture 1 attached" : `${editPics.length} pictures attached`}</div>
              <div className="mt-0.5 truncate font-mono text-[10.5px] text-fg-4">{editPics.map((p) => `${p.width}×${p.height}`).join(" · ")}</div>
            </div>
            <div className="hidden shrink-0 -space-x-2 sm:flex">
              {editPics.slice(0, 3).map((p, index) => (
                <img key={p.id} src={p.previewUrl} alt={`Picture ${index + 1}`} className="size-7 rounded border border-line object-cover" />
              ))}
            </div>
          </div>
        )}

        <div className={cn("w-full max-w-[540px] overflow-hidden rounded-xl border border-line bg-panel/80 text-left", lastEditPic ? "mt-3" : "mt-7")}>
          <div className="flex h-9 items-center justify-between border-b border-line px-3.5">
            <span className="overline">{listTitle}</span>
            <span className="font-mono text-[10px] text-fg-5">click to use</span>
          </div>
          <div className="divide-y divide-line">
            {rows.map((row, index) => (
              <button key={row.label} type="button" onClick={row.onClick} className="group flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.03]">
                <span className="w-4 shrink-0 font-mono text-[10px] text-fg-5">{String(index + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium text-fg-2 transition-colors group-hover:text-fg">{row.label}</span>
                  <span className="mt-0.5 block truncate text-[11.5px] text-fg-4">{row.snippet}</span>
                </span>
                <ArrowRight className="size-3.5 shrink-0 -translate-x-0.5 text-fg-5 opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100" />
              </button>
            ))}
          </div>
        </div>

        <ShowcaseStrip examples={showcase} onPick={applyShowcase} />

        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 font-mono text-[10.5px] text-fg-5">
          {facts.map((fact, index) => (
            <span key={fact} className="inline-flex items-center gap-4">
              {index > 0 && <span className="h-3 w-px bg-line" aria-hidden="true" />}
              {fact}
            </span>
          ))}
        </div>
        <Button variant="ghost" size="xs" className="mt-3 text-fg-4" onClick={() => useStudioStore.getState().setView("benchmarks")}>
          See measured timings &amp; real examples →
        </Button>
      </div>
    </div>
  );
}
