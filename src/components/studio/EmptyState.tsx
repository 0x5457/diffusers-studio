import { ArrowRight, Clapperboard, Expand, HardDrive, Image as ImageIcon, Music2, ShieldCheck, Sparkles, UploadCloud, WandSparkles } from "lucide-react";
import { effectiveSteps, getModel, TASKS } from "../../engine/catalog";
import type { TaskId } from "../../engine/types";
import { cn } from "../../lib/cn";
import { IMAGE_PROMPTS, EDIT_PROMPTS, SONG_PRESETS, VIDEO_PROMPTS } from "../../lib/prompts";
import { useStudioStore } from "../../store/studio";
import { useFormsState } from "../../store/selectors";
import { Dropzone } from "./ImageDropzone";

const TASK_ICONS: Record<TaskId, typeof ImageIcon> = {
  image: ImageIcon,
  edit: WandSparkles,
  upscale: Expand,
  video: Clapperboard,
  music: Music2,
};

function scrollToControls(): void {
  if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
    window.setTimeout(() => document.getElementById("controls-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
  }
}

function UpscaleEmptyState() {
  const setUpscalePicture = useStudioStore((s) => s.setUpscalePicture);
  const model = getModel(useStudioStore((s) => s.modelByTask.upscale));
  const forms = useFormsState();
  const pic = forms.upscaleImage;
  const { scale, creativity } = forms.upscale;
  const theme = TASKS.upscale.theme;

  if (pic) {
    const outW = Math.round(pic.width * scale);
    const outH = Math.round(pic.height * scale);
    return (
      <div className="relative flex min-h-[520px] flex-1 flex-col items-center justify-center overflow-hidden rounded-[28px] border border-white/[0.08] bg-ink-925/60 p-4 py-10 text-center animate-fade sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-25 [mask-image:radial-gradient(70%_65%_at_50%_40%,black,transparent)]" />
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(55% 50% at 50% 40%, rgba(${theme.rgb}, 0.16), transparent 70%)` }} />
        <div className="relative flex flex-col items-center gap-4">
          <div className="checkerboard relative inline-flex max-w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 p-1.5 shadow-[0_30px_80px_-24px_rgba(0,0,0,0.9)]">
            <img src={pic.previewUrl} alt={pic.name} className="max-h-[min(44dvh,420px)] max-w-full rounded-xl object-contain" />
            <span className="absolute left-4 top-4 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 font-mono text-[10.5px] text-white backdrop-blur-md">Input {pic.width} × {pic.height}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-full border border-white/10 bg-black/40 px-3.5 py-1.5 font-mono text-[11.5px] text-mist-300 backdrop-blur-md">{scale}× upscale</span>
            <ArrowRight className="size-4 text-mist-500" />
            <span className="rounded-full accent-bg px-3.5 py-1.5 font-mono text-[11.5px] font-semibold shadow-[0_10px_26px_-12px_var(--accent-from)]" style={{ color: theme.fg }}>
              Output {outW} × {outH}
            </span>
          </div>
          <h2 className="max-w-xl font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">{pic.name} is ready to enhance</h2>
          <p className="max-w-md text-sm leading-relaxed text-mist-400">
            Kandinsky ImageSR works one flow step per overlapping tile at creativity {creativity}/8. Press <strong className="font-semibold text-mist-100">Upscale image</strong>{" "}
            {window.matchMedia?.("(max-width: 1023px)").matches ? "below" : "on the right"} whenever you are ready.
          </p>
        </div>
      </div>
    );
  }

  return (
    <Dropzone
      onFiles={(files) => files[0] && void setUpscalePicture(files[0])}
      className={({ dragging }) =>
        cn(
          "relative flex min-h-[480px] flex-1 flex-col items-center justify-center overflow-hidden rounded-[28px] border border-dashed px-5 py-12 text-center transition-all duration-300 sm:px-10",
          dragging
            ? "border-[color-mix(in_srgb,var(--accent-from)_70%,transparent)] bg-[color-mix(in_srgb,var(--accent-from)_10%,transparent)]"
            : "border-white/[0.14] bg-ink-925/60 hover:border-white/[0.28] hover:bg-ink-925/80",
        )
      }
    >
      {({ dragging }) => (
        <div className="relative flex flex-col items-center">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[30rem] -translate-x-1/2 rounded-full opacity-20 blur-[90px] accent-bg" />
          <div className="relative flex size-24 items-center justify-center">
            <div className="absolute inset-0 rounded-[28px] accent-bg rotate-[-6deg] shadow-[0_24px_60px_-16px_var(--accent-from)] animate-float" />
            <UploadCloud className="relative size-10 text-[var(--accent-fg)]" strokeWidth={1.8} />
            <span className="absolute -right-3 -top-2 size-2.5 rounded-full bg-white/80 animate-float-slow" />
          </div>
          <h2 className="mt-8 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">{dragging ? "Drop it right here" : "Drop a picture to enhance"}</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-mist-300">
            Clean it up at <strong className="font-medium text-mist-100">1×</strong>, double it at <strong className="font-medium text-mist-100">2×</strong> or quadruple it at{" "}
            <strong className="font-medium text-mist-100">4×</strong>. Click to browse, drag a file in, or paste from the clipboard with ⌘V.
          </p>
          <span className="mt-6 inline-flex items-center gap-2 rounded-full accent-bg px-5 py-2.5 text-sm font-semibold shadow-[0_14px_36px_-12px_var(--accent-from)]" style={{ color: TASKS.upscale.theme.fg }}>
            <ImageIcon className="size-4" /> Choose a picture
          </span>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11.5px] text-mist-500">
            <span className="inline-flex items-center gap-1.5"><HardDrive className="size-3.5" /> {model.sizeLabel} first-run download</span>
            <span className="inline-flex items-center gap-1.5"><Sparkles className="size-3.5" /> One flow step per tile</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5" /> PNG · JPEG · WebP · up to 40 MB</span>
          </div>
        </div>
      )}
    </Dropzone>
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
  const addEditImages = useStudioStore((s) => s.addEditImages);

  if (activeTask === "upscale") return <UpscaleEmptyState />;

  const editPics = activeTask === "edit" ? forms.editImages : [];
  const lastEditPic = editPics.at(-1);
  const theme = meta.theme;
  const Icon = TASK_ICONS[activeTask];
  const headline = lastEditPic ? "Describe the change" : meta.headline;
  const sub = lastEditPic
    ? `Qwen-Image is ready to edit ${editPics.length === 1 ? "your picture (Picture 1)" : `${editPics.length} pictures — the last one is Picture ${editPics.length}`}. Say what to keep and what to change; the result lands here.`
    : meta.sub;

  let chips: { label: string; onClick: () => void }[] = [];
  if (activeTask === "image") {
    chips = IMAGE_PROMPTS.slice(0, 4).map((p) => ({ label: p.label, onClick: () => { patchImage({ prompt: p.text }); scrollToControls(); } }));
  } else if (activeTask === "edit") {
    const hasPics = forms.editImages.length > 0;
    chips = (hasPics ? EDIT_PROMPTS : IMAGE_PROMPTS).slice(0, 4).map((p) => ({ label: p.label, onClick: () => { patchEdit({ prompt: p.text }); scrollToControls(); } }));
  } else if (activeTask === "video") {
    chips = VIDEO_PROMPTS.slice(0, 4).map((p) => ({ label: p.label, onClick: () => { patchVideo({ prompt: p.text }); scrollToControls(); } }));
  } else {
    chips = SONG_PRESETS.slice(0, 4).map((preset) => ({
      label: preset.label,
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

  const facts: string[] = [];
  if (activeTask === "image") {
    const useLora = model.lora?.mode === "toggle" ? forms.image.useLora : false;
    facts.push(`${model.sizeLabel} first-run download`, `${effectiveSteps(model, useLora).value.default} steps`, model.license);
  } else if (activeTask === "edit") {
    facts.push(`${model.sizeLabel} first-run download`, "Text-to-image + instruction editing", "Up to 4 reference pictures");
  } else if (activeTask === "video") {
    facts.push(`${model.sizeLabel} first-run download`, "480p · 16 fps · H.264 MP4", "Real motion, one continuous shot");
  } else {
    facts.push(`${model.sizeLabel} first-run download`, "48 kHz stereo WAV", "Vocals + instruments from lyrics");
  }

  return (
    <div className="relative flex min-h-[540px] flex-1 flex-col items-center justify-center overflow-hidden rounded-[28px] border border-white/[0.08] bg-ink-925/60 px-5 py-12 text-center animate-fade sm:px-10 sm:py-16">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(65%_60%_at_50%_42%,black,transparent_85%)]" />
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(60% 50% at 50% 0%, rgba(${theme.rgb}, 0.15), transparent 70%)` }} />

      {lastEditPic ? (
        <div className="relative flex flex-col items-center gap-3">
          <div className="pointer-events-none absolute -inset-8 rounded-full opacity-25 blur-3xl accent-bg" />
          <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-black/50 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.95)] animate-float-slow">
            <img src={lastEditPic.previewUrl} alt={lastEditPic.name} className="block max-h-[min(30dvh,260px)] w-auto max-w-full object-contain" />
            <span className="absolute left-2.5 top-2.5 rounded-md bg-black/65 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-md">Picture {editPics.length}</span>
            <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/60 px-2 py-0.5 font-mono text-[10.5px] text-white/90 backdrop-blur-md">
              {lastEditPic.width}×{lastEditPic.height}
            </span>
          </div>
          {editPics.length > 1 && (
            <div className="flex items-center gap-1.5">
              {editPics.map((p, index) => (
                <img
                  key={p.id}
                  src={p.previewUrl}
                  alt={`Picture ${index + 1}`}
                  className={cn("size-9 rounded-lg border object-cover", index === editPics.length - 1 ? "border-[var(--accent-from)] opacity-100" : "border-white/15 opacity-70")}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="relative flex size-32 items-center justify-center sm:size-36">
          <div className="absolute inset-2 rounded-full accent-bg opacity-35 blur-2xl animate-pulse-soft" />
          <div className="absolute -inset-3 rounded-full border border-white/[0.06]" />
          <div className="absolute -inset-9 rounded-full border border-white/[0.035]" />
          <div className="relative flex size-20 rotate-[-7deg] items-center justify-center rounded-[26px] accent-bg shadow-[0_28px_60px_-16px_var(--accent-from)] animate-float sm:size-24">
            <Icon className="size-9 sm:size-10" style={{ color: theme.fg }} strokeWidth={1.8} />
          </div>
          <span className="absolute right-3 top-2 size-2.5 rounded-full accent-bg animate-float [animation-delay:-3s]" />
          <span className="absolute -left-1 bottom-5 size-2 rounded-full bg-white/70 animate-float-slow [animation-delay:-6s]" />
          <span className="absolute bottom-1 right-8 size-1.5 rounded-full bg-white/40 animate-float-slow [animation-delay:-2s]" />
        </div>
      )}

      <h2 className="relative mt-8 max-w-2xl font-display text-[32px] font-semibold leading-[1.08] tracking-tight text-white sm:text-[42px]">
        {headline}
      </h2>
      <p className="relative mt-3.5 max-w-xl text-[14px] leading-relaxed text-mist-300 sm:text-[15px]">{sub}</p>

      <div className="relative mt-7 flex flex-wrap items-center justify-center gap-2">
        {activeTask === "edit" && forms.editImages.length === 0 && (
          <Dropzone
            multiple
            onFiles={(files) => void addEditImages(files)}
            className={({ dragging }) =>
              cn(
                "inline-flex items-center gap-2 rounded-full border border-dashed px-4 py-2 text-[12.5px] font-medium transition-all",
                dragging ? "border-[var(--accent-from)] bg-[rgba(var(--accent-rgb),0.14)] text-white" : "border-white/15 bg-white/[0.03] text-mist-200 hover:border-white/30 hover:bg-white/[0.06]",
              )
            }
          >
            {() => (
              <>
                <UploadCloud className="size-4" /> Start from a picture instead
              </>
            )}
          </Dropzone>
        )}
        {chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={chip.onClick}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.035] px-3.5 py-2 text-[12.5px] text-mist-200 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--accent-from)_50%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent-from)_13%,transparent)] hover:text-white"
          >
            <Sparkles className="size-3.5 text-[color-mix(in_srgb,var(--accent-from)_60%,white)]" />
            {activeTask === "image" || activeTask === "edit" || activeTask === "video" ? `Try “${chip.label}”` : chip.label}
          </button>
        ))}
      </div>
      {activeTask !== "music" && (
        <p className="relative mt-3 text-[11.5px] text-mist-500">Pick an idea to fill the prompt, or write your own in the panel{window.matchMedia?.("(max-width: 1023px)").matches ? " below" : " on the right"}.</p>
      )}

      <div className="relative mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11.5px] text-mist-500">
        {facts.map((fact, index) => (
          <span key={fact} className="inline-flex items-center gap-1.5">
            {index === 0 ? <HardDrive className="size-3.5" /> : index === 1 ? <Sparkles className="size-3.5" /> : <ShieldCheck className="size-3.5" />}
            {fact}
          </span>
        ))}
      </div>
    </div>
  );
}
