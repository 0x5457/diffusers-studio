# Diffusers Studio

**A local-first, pure-browser generative workbench for images, image editing, upscaling, video and music — powered by [Diffusers.js](https://github.com/huggingface/diffusers.js) on WebGPU.**

[![Live demo](https://img.shields.io/badge/live_demo-0x5457.github.io%2Fdiffusers--studio-8b5cf6?style=for-the-badge)](https://0x5457.github.io/diffusers-studio/)
[![Deploy to GitHub Pages](https://github.com/0x5457/diffusers-studio/actions/workflows/deploy.yml/badge.svg)](https://github.com/0x5457/diffusers-studio/actions/workflows/deploy.yml)

![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white)
![WebGPU](https://img.shields.io/badge/WebGPU-local_inference-34d399)
![License MIT](https://img.shields.io/badge/license-MIT-blue)

> **Unofficial demo.** This is an independent application built **with** the published [`@huggingface/diffusers`](https://www.npmjs.com/package/@huggingface/diffusers) package. It does not copy, vendor or rebundle the library's source; Diffusers.js is consumed as a normal npm dependency.

![Diffusers Studio — text to image](docs/studio.png)

## What it does

Diffusers Studio turns Diffusers.js into a complete creative tool. Everything — model loading, denoising, decoding, even encoding the final MP4 — happens in your browser on WebGPU. There is no backend, no account and no telemetry. Only model weights and kernels are fetched from `huggingface.co`, and your prompts, pictures and results never leave the device.

| Task | What you get | Default checkpoint |
| --- | --- | --- |
| **Image** | Text-to-image from a curated prompt library, aspect ratio and size controls, seed locking, quantisation and LoRA options | Bonsai Image 4B (Ternary 2-bit) · 4 steps · Apache 2.0 |
| **Edit** | Text-to-image **and** reference-guided editing with up to four pictures ("Picture 1", "Picture 2"…), optional true-CFG + negative prompt, **live latent previews** decoded every step with TAEQI 2.1 | Qwen-Image 2.1 Turbo GGUF · 8 steps · or Qwen-Image 2.1 + DMD2 Lightning 2-step LoRA |
| **Upscale** | 1× enhancement, 2× and 4× super-resolution with tile overlap and creativity controls, plus a before/after wipe viewer | Kandinsky ImageSR 2.0 GGUF · one flow step per tile · MIT |
| **Video** | Text-to-video at 16 fps with four-shot prompt starters, resolution/frame presets, optional CausVid 4-step LoRA and first-block cache; output is an H.264 MP4 encoded with WebCodecs | Wan 2.1 T2V 1.3B · 4 steps with LoRA · Apache 2.0 (LoRA is non-commercial) |
| **Music** | Full songs from a style prompt and structured lyrics (`[Verse]`, `[Chorus]`…), tempo/key/meter/vocal-language controls, custom waveform player | ACE-Step 1.5 XL Turbo · 8 steps · 48 kHz stereo WAV · MIT |

### More than a bare demo

- **Real-time weight streaming UI** — per-component progress (text encoder, denoiser, VAE, LoRA), overall bytes, transfer rate, ETA, cache hits and GPU memory residency, straight from `from_pretrained`'s `progress_callback`.
- **Two-phase progress & cancellation** — separate `AbortSignal`s for loading and sampling, with a stage stepper (encode → denoise → decode), step counter, elapsed time and ETA. Cancelling loading leaves nothing on the GPU; cancelling sampling keeps the model warm.
- **Live latent previews** for Qwen-Image (Turbo and DMD2). Intermediate latents read from `callback_on_step_end` are extrapolated to a clean-image estimate along the flow-matching trajectory and decoded with `AutoencoderTiny` (TAEQI 2.1).
- **One-pipeline-at-a-time lifecycle** — a session key (model · GGUF quant · memory strategy · LoRA · precision) decides whether the loaded pipeline can be reused; switching models disposes the old one first, and the sidebar can eject it at any time.
- **Memory strategies** — Fast (stream straight to WebGPU), Balanced (CPU-resident weights, encoder kept on GPU) and Low VRAM (offload every stage), mapped to Diffusers.js' `device_map` + `enable_model_cpu_offload()`.
- **Persistent local gallery** — every result is saved to IndexedDB with its prompt, lyrics, seed, recipe and inputs. Browse by task or favourites, open the detail viewer, download PNG/MP4/WAV, copy seeds, restore settings, or send any image to Edit / Upscale as a reference picture.
- **Model vault** — a catalogue of all ten checkpoints plus their LoRAs, with per-model downloads, defaults, licences, `checkAvailability()` results on the current device, persistent-storage controls and GPU limits.
- **Gated checkpoint support** — Ideogram 4.6 asks for your own Hugging Face read token at runtime; it is held in memory for the tab only and never persisted or logged.
- **Modern, responsive UI** — React 19, Tailwind CSS 4, Zustand, a task-aware accent system, dark aurora surfaces, glass overlays, custom sliders, drag-and-drop and clipboard paste, keyboard shortcuts (`⌘/Ctrl+Enter` to generate, `Esc` to cancel), reduced-motion support and a dedicated mobile layout with bottom navigation.
- **Honest about licences** — every model card shows its licence and flags non-commercial checkpoints and LoRAs before you download anything.

## Supported checkpoints

All repository IDs come from the library's `SUPPORTED_MODELS` registry and were verified against it in unit tests.

| Task | Checkpoint | Download | Steps | Licence |
| --- | --- | ---: | --- | --- |
| Image | `prism-ml/bonsai-image-ternary-4B-mlx-2bit` — Bonsai Image 4B (Ternary) | 3.9 GB | 4 | Apache 2.0 |
| Image | `prism-ml/bonsai-image-binary-4B-mlx-1bit` — Bonsai Image 4B (Binary 1-bit) | 3.4 GB | 4 | Apache 2.0 |
| Image | `carlofkl/DreamLite-mobile` — DreamLite Mobile | 3.6 GB | 4 | CC BY-NC 4.0 |
| Image | `unsloth/flux-3-image-klein-GGUF` — FLUX.3 Klein (10 quants) | 11.8–20.3 GB | 4–16 | FLUX Kommunity |
| Image | `ideogram-ai/Ideogram-4.6-dev-nf4` — Ideogram 4.6 (gated, optional DMD2 2-step LoRA) | 9.7 GB | 12 / 2 | Non-commercial |
| Edit | `unsloth/Qwen-Image-2.1-Turbo-GGUF` — Qwen-Image 2.1 Turbo (11 quants) | 7.6–12.7 GB | 8 | Qwen research licence |
| Edit | `unsloth/Qwen-Image-2.1-GGUF` — Qwen-Image 2.1 + DMD2 Lightning v1.5 LoRA | ≈ 10.0 GB | 2 | Qwen research licence |
| Upscale | `kandinskylab/Kandinsky-ImageSR-2.0-GGUF` — Kandinsky ImageSR 2.0 | 4.4 GB | 1 per tile | MIT |
| Video | `Wan-AI/Wan2.1-T2V-1.3B-Diffusers` — Wan 2.1 T2V 1.3B (+ optional CausVid LoRA) | 6.7 GB | 4 (LoRA) / 30 | Apache 2.0; CausVid LoRA CC BY-NC 4.0 |
| Music | `ACE-Music/acestep-v15-xl-turbo-diffusers` — ACE-Step 1.5 XL Turbo | 10.8 GB | 8 | MIT |

Extras used by the studio: `madebyollin/taeqi2_1` (tiny preview decoder, ~306 MB), `linoyts/Qwen-Image-2.1-DMD2-2steps`, `linoyts/Ideogram-4.6-dev-DMD2-2steps`, `Kijai/WanVideo_comfy`.

### Generated in the studio

Both pictures below were produced by the app itself on an RTX 4060 Ti: first run downloads Bonsai Image 4B (≈ 3.9 GB), then four denoising steps take about 12 seconds.

| Lighthouse at dusk · oil painting | Kyoto in autumn · 35 mm film |
| --- | --- |
| ![Lighthouse generated with Bonsai Image 4B](docs/lighthouse.png) | ![Kyoto generated with Bonsai Image 4B](docs/sample-kyoto.png) |

## Screenshots

| Text to image | Music |
| --- | --- |
| ![Image task](docs/studio.png) | ![Music task](docs/music.png) |

| Models & vault | Gallery |
| --- | --- |
| ![Models](docs/models.png) | ![Gallery](docs/gallery.png) |

| Detail viewer | Video controls |
| --- | --- |
| ![Lightbox](docs/lightbox.png) | ![Video task](docs/video.png) |

## Using the Diffusers.js library

Everything generative goes through the public API of `@huggingface/diffusers@0.0.1-preview.2`:

```ts
import { DiffusionPipeline, Generator } from "@huggingface/diffusers";

const pipe = await DiffusionPipeline.from_pretrained(modelId, {
  progress_callback, // byte-level load progress for the UI
  signal,           // cancels loading
});

const { images } = await pipe({
  prompt,
  width,
  height,
  num_inference_steps: steps,
  generator: new Generator().manual_seed(seed),
  progress_callback, // stage + per-step events
  signal,            // stops between steps
});
```

How the app integrates it:

- **Lazy chunk.** `src/lib/diffusers.ts` wraps a dynamic `import("@huggingface/diffusers")`. Vite splits the engine (about 228 kB gzipped) into its own chunk that is prefetched when the browser is idle and only evaluated when a model check, load or generation needs it. The initial page ships React, the UI and fonts.
- **Model families** are handled through `DiffusionPipeline` and `ModularPipeline` (FLUX.3 Klein and Kandinsky ImageSR are modular pipelines), with explicit options for GGUF quants, LoRA adapters, `FlowMatchEulerDiscreteScheduler.from_config` overrides for DMD2, `FirstBlockCacheConfig` for Wan and `AutoencoderTiny` previews for Qwen-Image.
- **Outputs** use the library's own `RawImage.toBlob()`, `RawAudio.toBlob()`, `export_to_video()` and `Generator`, so seeds reproduce the same noise as PyTorch Diffusers.
- **No copied code.** No file from `diffusers.js` lives in this repository. Even the tiny pieces of math around it (aspect-ratio fitting for "match picture", waveform peak extraction, live-preview extrapolation) are original implementations written against the documented options and the Diffusers conventions.

## Tech stack

- **React 19** + **TypeScript 7** (strict) + **Vite 8**
- **Tailwind CSS 4** with a custom design-token theme, component layer and keyframe animations
- **Zustand 5** for the studio, gallery and lightbox stores
- **idb** for the IndexedDB gallery and preferences
- **lucide-react** icons, **@fontsource-variable** (Inter, Space Grotesk, JetBrains Mono) self-hosted fonts
- **Vitest 5** for the unit tests
- **GitHub Actions + GitHub Pages** for CI/CD

## Getting started

Requirements: Node.js 22.14+ (24 recommended), npm, and a WebGPU browser — recent desktop **Chrome** or **Edge** is recommended (hardware acceleration on). The page must be served over HTTPS or from `localhost`.

```bash
npm install
npm run dev        # http://localhost:5173/diffusers-studio/
npm test           # 50 unit tests
npm run build      # type-check + production bundle in dist/
npm run preview    # serve the production build
```

The first generation downloads the weights of the selected model directly from the Hugging Face Hub. Start with **Bonsai Image 4B** (≈ 3.9 GB) for images or **Kandinsky ImageSR** (≈ 4.4 GB) for upscaling. Interrupted downloads resume from cached ranges, and repeated runs reuse the loaded pipeline without downloading again.

### Deploying to GitHub Pages

The workflow at `.github/workflows/deploy.yml` runs on every push to `main` (and manually via *Run workflow*):

1. `npm ci`, unit tests and `npm run build` with `VITE_BASE` set to the base path reported by `actions/configure-pages` (so forks and renames work).
2. The `dist/` folder is uploaded with `actions/upload-pages-artifact` and published with `actions/deploy-pages`.

In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions** (done for this repo).

## Project structure

```
src/
├── App.tsx                    # shell: sidebar, topbar, views, overlays
├── engine/
│   ├── catalog.ts             # all checkpoints, licences, quants, LoRAs, task themes
│   ├── dimensions.ts          # aspect/size math (stride-aware, Diffusers' calculate_dimensions)
│   ├── forms.ts               # form state, request building, "reuse settings"
│   ├── gpu.ts                 # WebGPU adapter probe (vendor, limits, shader-f16)
│   ├── progress.ts            # LoadProgressTracker: load events → UI snapshot
│   ├── runner.ts              # StudioEngine: load/dispose/run + live preview callback
│   └── types.ts               # shared media, gallery and availability types
├── store/
│   ├── studio.ts              # Zustand store: forms, pipeline lifecycle, generation
│   ├── gallery.ts             # IndexedDB-backed gallery store
│   ├── lightbox.ts, toasts.ts, selectors.ts
├── lib/                       # formatting, hooks, image/audio helpers, prompt presets, theme
├── components/
│   ├── layout/                # Sidebar, Topbar, MobileNav
│   ├── studio/                # Stage, GeneratingOverlay, LoadProgressView, ResultStage…
│   │   └── controls/          # ModelPicker, per-task controls, shared controls, GenerateBar
│   ├── gallery/               # GalleryView (masonry cards, filters, storage info)
│   ├── models/                # ModelsView (vault, availability checks, memory guide)
│   ├── media/                 # AudioPlayer, WaveformBars
│   ├── Lightbox.tsx, Onboarding.tsx, Toasts.tsx
│   └── ui/                    # primitives: Slider, Segmented, Switch, Modal, Badge…
```

### How a generation runs

1. `buildRequest()` validates the active form and lowers it into a `GenerationJob` plus a `LoadDescriptor`.
2. `sessionKey()` checks whether the pipeline already on the GPU satisfies that descriptor. If not, the studio tracks load progress, calls `StudioEngine.ensureLoaded()` (which disposes the old pipeline first, runs `checkAvailability`, then `from_pretrained` with the right memory strategy, quant, LoRA and precision), and keeps the old UI responsive throughout.
3. `StudioEngine.run()` invokes the pipeline with a fresh `AbortController`, forwarding stage/step events and, for Qwen-Image, decoding live previews inside `callback_on_step_end`.
4. Outputs are converted to PNG/WebP thumbnails, an MP4 + filmstrip (video) or WAV + waveform peaks (music), stored in the gallery and shown on the stage with its recipe, compare wipe (upscale/edit) and follow-up actions.

## Verification

- `npm test` — 50 unit tests covering dimension math, load-progress aggregation, request building and validation, LoRA/step/guidance recipes, catalogue integrity against the library's `SUPPORTED_MODELS`, prompt presets, waveform extraction and formatting helpers.
- `tsc --noEmit` — strict type-check.
- **Real end-to-end generation** in Chrome 159 with WebGPU on an NVIDIA GeForce RTX 4060 Ti (8 GB), against the production bundle:
  - **First run** — Bonsai Image 4B streamed ≈ 3.9 GB from the Hugging Face Hub (text encoder → denoiser → VAE) with live byte, rate, ETA and GPU-residency readouts; 4 denoising steps + VAE decode produced a 1024 × 1024 PNG in ≈ 12 s, saved to IndexedDB and opened in the detail viewer. (That was the lighthouse above.)
  - **Later runs** — weights were restored from the browser cache in seconds, so a second image took ≈ 21 s end-to-end including opening the page and loading the pipeline.
  - **8 GB VRAM reality check** — a repeat run in *Fast* mode exhausted the GPU (`GPUOutOfMemoryError` / `VK_ERROR_OUT_OF_DEVICE_MEMORY`). The studio caught the lost device, disposed the pipeline, switched the task to *Low VRAM* automatically, reloaded the checkpoint from cached ranges and retried the same seed; the retry and a further repeat run both completed in ≈ 15 s. This is why *Low VRAM* exists in Model options and why the fallback is automatic.
  - **Models & vault** — adapter probe (NVIDIA · Lovelace, `shader-f16`, buffer limits) and `checkAvailability()` across the catalogue.
- UI flows exercised headlessly at desktop and mobile sizes: onboarding, all five task panels, model picker, prompt presets, lyrics tag insertion, picture upload/drag targets, "Picture 1" mentions and aspect matching, the gallery, detail viewer and the 404-free GitHub Pages base path.
- Unit tests cover the transformation code; the other model families (Qwen-Image editing with live previews, Kandinsky upscaling, Wan video + MP4 export, ACE-Step music) follow the library's documented call signatures and were reviewed against its type declarations, but were not downloaded in this session because of their 4–11 GB size.

> **Tip for 8 GB GPUs:** after the first Bonsai / Qwen / Wan / ACE-Step run, either keep *Low VRAM* selected or simply press Generate again — if memory runs out, the studio downgrades automatically and retries once.

## Licences and credits

- Application code: [MIT](LICENSE) — see [NOTICE](NOTICE) for third-party components.
- [Diffusers.js](https://github.com/huggingface/diffusers.js) © Hugging Face: Apache 2.0 — consumed as an npm dependency, not vendored.
- Model weights, LoRAs and tiny autoencoders belong to their authors and keep their own licences (Apache 2.0, MIT, CC BY-NC 4.0, Qwen research licence, FLUX Kommunity licence, Ideogram non-commercial terms). Check each card in the **Models & vault** view or on Hugging Face before commercial use.
- Fonts: Inter, Space Grotesk and JetBrains Mono via Fontsource (SIL Open Font License).
- Icons: [Lucide](https://lucide.dev) (ISC).
