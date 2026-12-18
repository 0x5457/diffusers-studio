import { ArrowRight, Boxes, Cpu, Globe, HardDrive, Layers, ShieldCheck, Sparkles, TriangleAlert, Zap } from "lucide-react";
import { gpuHeadline } from "../engine/gpu";
import { themeVars } from "../lib/theme";
import { useStudioStore } from "../store/studio";
import { GitHubIcon, LogoMark } from "./ui/icons";
import { Modal, ModalClose, Spinner } from "./ui/primitives";

const STEPS = [
  {
    icon: Layers,
    title: "Pick a canvas",
    body: "Text to image, reference-guided editing, 1×–4× super resolution, text to video and full songs with lyrics.",
    color: "from-violet-500/25 to-fuchsia-500/15 text-violet-200 border-violet-400/25",
  },
  {
    icon: HardDrive,
    title: "Load a checkpoint",
    body: "The first run downloads 4–13 GB straight from huggingface.co into your browser. Weights are verified and cached in IndexedDB where supported.",
    color: "from-sky-500/25 to-indigo-500/15 text-sky-200 border-sky-400/25",
  },
  {
    icon: Sparkles,
    title: "Generate on your GPU",
    body: "Diffusers.js runs every denoising step locally on WebGPU. Prompts, pictures and results never leave this device.",
    color: "from-amber-500/25 to-orange-500/15 text-amber-200 border-amber-400/25",
  },
];

export function Onboarding() {
  const open = useStudioStore((s) => s.onboardingOpen);
  const dismiss = useStudioStore((s) => s.dismissOnboarding);
  const gpu = useStudioStore((s) => s.gpu);
  const gpuChecked = useStudioStore((s) => s.gpuChecked);
  const ready = Boolean(gpu?.webgpu && gpu.adapterAvailable && !gpu.isFallback);

  return (
    <Modal open={open} onClose={dismiss} className="max-w-2xl" label="Welcome to Diffusers Studio">
      <div className="relative overflow-hidden" style={themeVars({ from: "#a78bfa", to: "#fb923c", rgb: "167, 139, 250", fg: "#ffffff" })}>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(70%_100%_at_20%_0%,rgba(139,92,246,0.35),transparent_60%),radial-gradient(60%_90%_at_85%_5%,rgba(251,146,60,0.22),transparent_65%)]" />
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-25 [mask-image:linear-gradient(to_bottom,black,transparent_55%)]" />
        <ModalClose onClose={dismiss} />
        <div className="relative px-6 pb-6 pt-7 sm:px-8">
          <LogoMark className="size-12" idSuffix="onboard" />
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-mist-300">
            <ShieldCheck className="size-3.5 text-emerald-300" /> Local-first · No uploads
          </div>
          <h2 className="mt-3 max-w-lg font-display text-3xl font-semibold leading-[1.1] tracking-tight text-white sm:text-[34px]">
            Generative AI that stays on <span className="accent-text">your machine</span>.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-mist-300">
            Diffusers Studio is a pure-browser workbench for images, video and music, powered by{" "}
            <a className="font-medium text-mist-100 underline decoration-white/25 underline-offset-2 hover:decoration-white" href="https://github.com/huggingface/diffusers.js" target="_blank" rel="noreferrer">
              Diffusers.js
            </a>{" "}
            on WebGPU. No servers, no sign-up, no telemetry.
          </p>
        </div>
      </div>

      <div className="space-y-5 px-6 pb-7 sm:px-8">
        <div className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <div key={step.title} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
              <div className="flex items-center justify-between">
                <span className={`flex size-9 items-center justify-center rounded-xl border bg-gradient-to-br ${step.color}`}>
                  <step.icon className="size-4.5" />
                </span>
                <span className="font-mono text-[11px] text-mist-600">0{index + 1}</span>
              </div>
              <div className="mt-3 text-[13.5px] font-semibold text-white">{step.title}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-mist-400">{step.body}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-500">
            <Cpu className="size-3.5" /> Device check
          </div>
          {!gpuChecked ? (
            <div className="mt-3 flex items-center gap-2 text-sm text-mist-300">
              <Spinner className="text-mist-400" /> Probing for a WebGPU adapter…
            </div>
          ) : ready ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
              <span className="flex items-center gap-2 font-medium text-emerald-200">
                <Zap className="size-4" /> {gpuHeadline(gpu)}
              </span>
              <span className="text-mist-400">Hardware WebGPU adapter detected{gpu?.shaderF16 ? " · shader-f16 available" : ""}.</span>
            </div>
          ) : (
            <div className="mt-2.5 space-y-1.5 text-[13px]">
              <div className="flex items-start gap-2 font-medium text-amber-200">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <span>{gpu?.webgpu ? gpuHeadline(gpu) : "WebGPU is not available in this browser."}</span>
              </div>
              <p className="pl-6 text-xs leading-relaxed text-mist-400">
                {gpu?.reason ?? "Open this page in a recent desktop Chrome or Edge over HTTPS (or localhost) with hardware acceleration enabled. You can still browse the studio, gallery and model catalogue."}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11.5px] text-mist-500">
          <span className="flex items-center gap-1.5">
            <Globe className="size-3.5" /> Weights stream from huggingface.co
          </span>
          <span className="flex items-center gap-1.5">
            <Boxes className="size-3.5" /> Check licences before commercial use
          </span>
          <span className="flex items-center gap-1.5">
            <HardDrive className="size-3.5" /> 8 GB+ VRAM recommended
          </span>
        </div>

        <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <a href="https://github.com/0x5457/diffusers-studio" target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 text-xs text-mist-400 transition hover:text-white">
            <GitHubIcon className="size-4" /> Open source on GitHub
          </a>
          <button
            type="button"
            data-autofocus
            onClick={dismiss}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-orange-400 px-5 py-3 text-sm font-semibold text-white shadow-[0_16px_40px_-14px_rgba(217,70,239,0.8)] transition hover:brightness-110 active:scale-[0.98]"
          >
            {ready ? "Enter the studio" : "Explore the studio"} <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
