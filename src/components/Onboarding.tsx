import { ArrowRight, Boxes, Cpu, Globe, HardDrive, Layers, ShieldCheck, Sparkles, TriangleAlert, Zap } from "lucide-react";
import { gpuHeadline } from "../engine/gpu";
import { REPO_URL } from "../lib/theme";
import { useStudioStore } from "../store/studio";
import { Button, Spinner } from "./ui/button";
import { DialogDescription, DialogTitle, Modal } from "./ui/dialog";
import { GitHubIcon, LogoMark } from "./ui/icons";
import { IconButton } from "./ui/button";

const STEPS = [
  {
    icon: Layers,
    title: "Pick a canvas",
    body: "Text to image, reference-guided editing, 1×–4× super resolution, text to video and full songs with lyrics.",
  },
  {
    icon: HardDrive,
    title: "Load a checkpoint",
    body: "The first run streams 4–13 GB from huggingface.co and caches it in your browser, so later runs start in seconds.",
  },
  {
    icon: Sparkles,
    title: "Generate on your GPU",
    body: "Diffusers.js runs every denoising step locally on WebGPU. Prompts, pictures and results never leave this device.",
  },
];

export function Onboarding() {
  const open = useStudioStore((s) => s.onboardingOpen);
  const dismiss = useStudioStore((s) => s.dismissOnboarding);
  const gpu = useStudioStore((s) => s.gpu);
  const gpuChecked = useStudioStore((s) => s.gpuChecked);
  const ready = Boolean(gpu?.webgpu && gpu.adapterAvailable && !gpu.isFallback);

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) dismiss();
      }}
      className="max-w-[560px] p-0"
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        const target = (event.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>("[data-autofocus]");
        target?.focus();
      }}
    >
      <div className="relative">
        <div className="flex items-start gap-3.5 px-6 pb-5 pt-6">
          <LogoMark className="mt-0.5 size-8" />
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-fg-4">
              <ShieldCheck className="size-3.5 text-emerald-400" /> Local-first · no uploads
            </div>
            <DialogTitle className="mt-2.5 text-[22px] font-semibold leading-[1.15] tracking-[-0.03em] text-fg">
              Generative AI that stays on <span className="text-fg-3">your machine.</span>
            </DialogTitle>
            <DialogDescription className="mt-2.5 max-w-[440px] text-[13px] leading-relaxed text-fg-3">
              Diffusers Studio is a pure-browser workbench for images, video and music, powered by{" "}
              <a className="text-fg-2 underline decoration-white/20 underline-offset-2 transition-colors hover:text-fg" href="https://github.com/huggingface/diffusers.js" target="_blank" rel="noreferrer">
                Diffusers.js
              </a>{" "}
              on WebGPU. No servers, no account, no telemetry.
            </DialogDescription>
          </div>
          <IconButton label="Close" size="sm" onClick={dismiss} className="-mr-1.5 -mt-1">
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="m3.5 3.5 9 9m0-9-9 9" />
            </svg>
          </IconButton>
        </div>

        <div className="border-t border-line">
          {STEPS.map((step, index) => (
            <div key={step.title} className="flex gap-3.5 border-b border-line px-6 py-4 last:border-b-0">
              <span className="w-5 shrink-0 pt-0.5 font-mono text-[10.5px] text-fg-5">0{index + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[13px] font-medium text-fg">
                  <step.icon className="size-3.5 text-fg-3" /> {step.title}
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-fg-3">{step.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 py-4">
          <div className="rounded-lg border border-line bg-surface/60 p-3.5">
            <div className="overline flex items-center gap-2">
              <Cpu className="size-3.5" /> Device check
            </div>
            {!gpuChecked ? (
              <div className="mt-2.5 flex items-center gap-2 text-[12.5px] text-fg-3">
                <Spinner /> Probing for a WebGPU adapter…
              </div>
            ) : ready ? (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]">
                <span className="inline-flex items-center gap-2 font-medium text-emerald-300">
                  <Zap className="size-3.5" /> {gpuHeadline(gpu)}
                </span>
                <span className="text-fg-3">Hardware adapter detected{gpu?.shaderF16 ? " · shader-f16 available" : ""}.</span>
              </div>
            ) : (
              <div className="mt-2 space-y-1.5">
                <div className="flex items-start gap-2 text-[12.5px] font-medium text-amber-200/90">
                  <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                  <span>{gpu?.webgpu ? gpuHeadline(gpu) : "WebGPU is not available in this browser."}</span>
                </div>
                <p className="pl-[22px] text-[11.5px] leading-relaxed text-fg-4">
                  {gpu?.reason ?? "Open this page in desktop Chrome or Edge over HTTPS with hardware acceleration enabled. You can still browse the studio, gallery and model catalogue."}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-line px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[10px] text-fg-5">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="size-3" /> weights from huggingface.co
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Boxes className="size-3" /> check licences
            </span>
            <span className="inline-flex items-center gap-1.5">
              <HardDrive className="size-3" /> 8 GB+ VRAM recommended
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-lg px-2.5 text-[12.5px] font-medium text-fg-3 transition-colors hover:bg-white/[0.05] hover:text-fg"
            >
              <GitHubIcon className="size-4" />
            </a>
            <Button variant="primary" size="xl" icon={<ArrowRight className="size-4" />} onClick={dismiss} className="flex-row-reverse" data-autofocus>
              {ready ? "Enter the studio" : "Explore the studio"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
