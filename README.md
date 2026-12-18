# Diffusers Studio

**A local-first, pure-browser generative workbench for images, image editing, upscaling, video and music — powered by [Diffusers.js](https://github.com/huggingface/diffusers.js) on WebGPU.**

[![Live demo](https://img.shields.io/badge/live_demo-0x5457.github.io%2Fdiffusers--studio-a78bfa?style=for-the-badge)](https://0x5457.github.io/diffusers-studio/)
[![Deploy to GitHub Pages](https://github.com/0x5457/diffusers-studio/actions/workflows/deploy.yml/badge.svg)](https://github.com/0x5457/diffusers-studio/actions/workflows/deploy.yml)

![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![React Router 7](https://img.shields.io/badge/React_Router-7-ca4245?logo=reactrouter&logoColor=white)
![Radix UI](https://img.shields.io/badge/Radix_UI-primitives-161618)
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
| **Image** | Text-to-image with curated examples, **real generated showcase runs**, aspect ratio and size controls, seed locking, quantisation and LoRA options | Bonsai Image 4B (Ternary 2-bit) · 4 steps · Apache 2.0 |
| **Edit** | Text-to-image **and** reference-guided editing with up to four pictures ("Picture 1", "Picture 2"…), true-CFG + negative prompt, **live latent previews** decoded every step with TAEQI 2.1 | Qwen-Image 2.1 Turbo GGUF · 8 steps · or Qwen-Image 2.1 + DMD2 Lightning 2-step LoRA |
| **Upscale** | 1× enhancement, 2× and 4× super-resolution with tile overlap and creativity controls, before/after wipe viewer | Kandinsky ImageSR 2.0 GGUF · one flow step per tile · MIT |
| **Video** | Text-to-video at 16 fps with shot starters, resolution/frame presets, optional CausVid 4-step LoRA and first-block cache; output is H.264 MP4 via WebCodecs | Wan 2.1 T2V 1.3B · 4 steps with LoRA · Apache 2.0 (LoRA is non-commercial) |
| **Music** | Full songs from a style prompt and structured lyrics (`[Verse]`, `[Chorus]`…), tempo/key/meter/vocal-language controls, custom waveform player | ACE-Step 1.5 XL Turbo · 8 steps · 48 kHz stereo WAV · MIT |

### The interface

The UI was rebuilt from scratch in a crisp, restrained **Vercel / Linear / Cloudflare-dashboard** style: Geist typography, near-black surfaces, hairline borders, monochrome primary actions and one quiet accent colour per task.

- **Real component library** — Radix UI primitives (Dialog, Popover, Select, Slider, Switch, ToggleGroup, Collapsible, Tooltip) style every control, **Sonner** powers toasts, **cmdk** powers the `⌘K` command palette, and **Lucide** supplies icons.
- **Three-pane studio** — sidebar navigation, a dotted canvas stage, and a 392 px inspector panel with a single white *Generate* button and live recipe/cost footer.
- **Command palette (`⌘K` / `Ctrl+K`)** — jump to tasks, library pages, any of the ten checkpoints, or run actions (generate, stop, load weights only, eject, onboarding, GitHub).
- **Real routing** — React Router 7 with deep-linkable URLs: `/studio/:task`, `/gallery`, `/models`, `/benchmarks`, `/storage`, plus a styled 404. Browser back/forward works; GitHub Pages deep links are handled by a generated `404.html` fallback.
- **Benchmarks & examples page** — what we measured, how long things take, the real images generated during testing, and your own local timings aggregated from the gallery.
- **Storage & cache manager** — see exactly what this origin keeps in IndexedDB and Cache Storage, with per-database/bucket deletion, bulk cache clearing, persistence requests and gallery-size tracking.
- **Measured timing hints in the studio** — for checkpoints we actually timed, the Generate footer shows e.g. `measured ≈ 12 s` with the benchmark context on hover.
- Responsive mobile layout with bottom navigation, drag-and-drop and clipboard-paste image inputs, keyboard shortcuts (`⌘/Ctrl+Enter` generate, `Esc` cancel), reduced-motion support.

## Real results & timings

These three pictures were generated by the app itself with **Bonsai Image 4B** on an **NVIDIA GeForce RTX 4060 Ti (8 GB)** in Chrome 159, 4 steps at 1024 × 1024:

| Lighthouse at dusk · oil painting | Kyoto in autumn · 35 mm film | Icy bonsai · macro photo |
| --- | --- | --- |
| ![Lighthouse generated with Bonsai Image 4B](docs/lighthouse.png) | ![Kyoto generated with Bonsai Image 4B](docs/sample-kyoto.png) | ![Icy bonsai generated with Bonsai Image 4B](public/showcase/icy-bonsai.webp) |

What we measured on that machine (all with the production bundle):

| Scenario | Result |
| --- | --- |
| Cold start — 3.9 GB streamed from huggingface.co | 5 min 21 s download (8–14 MB/s) + 12 s for 4 steps + decode |
| Warm cache — restore weights, generate again | ≈ 9 s restore + 12 s sampling → ≈ 21 s end-to-end |
| Repeat run after automatic Low VRAM fallback | ≈ 15 s total (3 s cached reload + 12–15 s sampling) |
| Pure sampling time per 1024² image | **10.5–12.0 s** across measured runs (4 steps) |
| 8 GB VRAM check | A second consecutive Fast-mode run hit `GPUOutOfMemoryError`; the studio caught the lost device, switched the task to Low VRAM, reloaded from cache and retried the same seed successfully |
| Compatibility checks | 10 / 10 checkpoints compatible on this adapter (`shader-f16` available) |

The **Benchmarks & examples** view on the live site shows the full breakdown, explains what changes sampling time, and lists the other families (Qwen-Image, Kandinsky, Wan, ACE-Step) honestly as compatibility-checked but not downloaded during the test session. Your own run history is aggregated locally into an average/best table.

## Where downloads live & cache management

Model weights are never bundled with the app. Diffusers.js downloads them from `huggingface.co` into browser storage on the page's origin:

- **Weights → IndexedDB.** With the default *Fast* strategy, weights stream straight into WebGPU while a byte-range cache is kept in a per-checkpoint database — for Bonsai Image 4B we observed **`bonsai-image-v1`** (version 2, object stores `chunks` with 172 entries and `meta` with 6). It can be partial; reruns reuse any cached ranges. *Balanced* and *Low VRAM* load with `device_map: "cpu"`, which verifies the full selected weights in IndexedDB before `from_pretrained` resolves, so warm restores take seconds.
- **Compiled kernels → Cache Storage.** Buckets such as `huggingface-kernels` and `bonsai-image-v1` hold compiled WebGPU kernels; deleting them only costs a rebuild on the next run.
- **Gallery & preferences → IndexedDB `diffusers-studio`.** Results, prompts, lyrics, seeds and settings. Managed by the studio itself.

The **Storage & cache** page (`/storage`) reads `indexedDB.databases()`, `caches.keys()` and `navigator.storage.estimate({ usageDetails })` to show a byte breakdown (gallery / model weights / kernels / quota) and let you:

- delete an individual model database or cache bucket,
- **Clear model cache** in one click (ejects any loaded pipeline first so Diffusers.js releases its database connections, removes every non-gallery IndexedDB database and all Cache Storage buckets, keeps the gallery),
- **Clear everything** (gallery + caches),
- request persistent storage so the browser does not evict weights and results.

This flow was verified end-to-end: before clearing, the origin held `bonsai-image-v1` (IndexedDB) + 2 kernel buckets at **3.35 GB**; after *Clear model cache* only `diffusers-studio` remained, cache buckets were empty and usage dropped to **39 MB** with all 12 gallery results intact. The next generation would simply re-download the weights.

## Supported checkpoints

All repository IDs come from the library's `SUPPORTED_MODELS` registry and are verified against it in unit tests.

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

Extras: `madebyollin/taeqi2_1` (tiny preview decoder, ~306 MB), `linoyts/Qwen-Image-2.1-DMD2-2steps`, `linoyts/Ideogram-4.6-dev-DMD2-2steps`, `Kijai/WanVideo_comfy`.

## Screenshots

| Benchmarks — measured runs | Benchmarks — generated examples |
| --- | --- |
| ![Measured runs](docs/benchmarks.png) | ![Showcase examples](docs/showcase.png) |

| Benchmarks — your local runs | Text to music |
| --- | --- |
| ![Local stats](docs/benchmarks-local.png) | ![Music](docs/music.png) |

| Models & vault | Storage & cache |
| --- | --- |
| ![Models](docs/models.png) | ![Storage](docs/storage.png) |

| Gallery | Detail viewer |
| --- | --- |
| ![Gallery](docs/gallery.png) | ![Lightbox](docs/lightbox.png) |

| Text to video | Studio — generated result |
| --- | --- |
| ![Video](docs/video.png) | ![Studio](docs/studio.png) |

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

- **Lazy chunk.** `src/lib/diffusers.ts` wraps a dynamic `import("@huggingface/diffusers")`. Vite splits the engine (about 228 kB gzipped) into its own chunk that is prefetched when the browser is idle and only evaluated when a model check, load or generation needs it.
- **Model families** are handled through `DiffusionPipeline` and `ModularPipeline` (FLUX.3 Klein and Kandinsky ImageSR are modular pipelines), with explicit options for GGUF quants, LoRA adapters, `FlowMatchEulerDiscreteScheduler.from_config` overrides for DMD2, `FirstBlockCacheConfig` for Wan and `AutoencoderTiny` previews for Qwen-Image.
- **Outputs** use the library's own `RawImage.toBlob()`, `RawAudio.toBlob()`, `export_to_video()` and `Generator`, so seeds reproduce the same noise as PyTorch Diffusers.
- **No copied code.** No file from `diffusers.js` lives in this repository. Even the small pieces of math around it (aspect-ratio fitting for "match picture", waveform peak extraction, live-preview extrapolation) are original implementations written against the documented options and the Diffusers conventions.

## Tech stack

- **React 19** + **TypeScript 7** (strict) + **Vite 8**
- **React Router 7** (`BrowserRouter`, nested route views, router-synced store, 404 fallback generated at build time)
- **Radix UI** (`radix-ui` unified package) for accessible dialogs, popovers, selects, sliders, switches, toggle groups, collapsible sections and tooltips
- **cmdk** command palette, **Sonner** toasts, **lucide-react** icons
- **Tailwind CSS 4** with custom theme tokens (`bg-bg`, `surface`, `line`, `fg-*`) and self-hosted **Geist Sans / Geist Mono** via Fontsource
- **Zustand 5** for studio, gallery, lightbox and command stores; **idb** for IndexedDB
- **Vitest 5** (59 unit tests)
- **GitHub Actions + GitHub Pages** for CI/CD

## Getting started

Requirements: Node.js 22.14+ (24 recommended), npm, and a WebGPU browser — recent desktop **Chrome** or **Edge** is recommended (hardware acceleration on). The page must be served over HTTPS or from `localhost`.

```bash
npm install
npm run dev        # http://localhost:5173/diffusers-studio/
npm test           # 59 unit tests
npm run build      # type-check + production bundle in dist/ (includes 404.html)
npm run preview    # serve the production build
```

Routes: `/studio/image`, `/studio/edit`, `/studio/upscale`, `/studio/video`, `/studio/music`, `/gallery`, `/models`, `/benchmarks`, `/storage`.

The first generation downloads the weights of the selected model directly from the Hugging Face Hub. Start with **Bonsai Image 4B** (≈ 3.9 GB) for images or **Kandinsky ImageSR** (≈ 4.4 GB) for upscaling. Interrupted downloads resume from cached ranges, and repeated runs reuse the loaded pipeline without downloading again.

> **Tip for 8 GB GPUs:** after the first Bonsai / Qwen / Wan / ACE-Step run, either keep *Low VRAM* selected or simply press Generate again — if memory runs out, the studio downgrades automatically and retries once.

### Deploying to GitHub Pages

The workflow at `.github/workflows/deploy.yml` runs on every push to `main` (and manually via *Run workflow*):

1. `npm ci`, unit tests and `npm run build` with `VITE_BASE` set to the base path reported by `actions/configure-pages` (so forks and renames work).
2. The Vite plugin `diffusers-studio:spa-fallback` copies `dist/index.html` to `dist/404.html`, so GitHub Pages serves the SPA for deep links such as `/diffusers-studio/storage` and `/diffusers-studio/studio/video`.
3. `dist/` is uploaded with `actions/upload-pages-artifact@v5` and published with `actions/deploy-pages@v5`.

In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions** (done for this repo).

## Project structure

```
src/
├── main.tsx                   # BrowserRouter (basename = Vite base)
├── App.tsx                    # shell, RouterSync, routes, 404, Toaster
├── data/
│   ├── benchmarks.ts          # measured runs, test setup, timing hints
│   └── showcase.ts            # real generated examples shown in-app
├── engine/
│   ├── catalog.ts             # checkpoints, licences, quants, LoRAs, task themes
│   ├── dimensions.ts          # aspect/size math (stride-aware calculate_dimensions)
│   ├── forms.ts               # form state, request building, "reuse settings"
│   ├── gpu.ts                 # WebGPU adapter probe (vendor, limits, shader-f16)
│   ├── progress.ts            # LoadProgressTracker: load events → UI snapshot
│   ├── runner.ts              # StudioEngine: load/dispose/run + live preview callback
│   └── types.ts               # media, gallery, task and availability types
├── store/
│   ├── studio.ts              # Zustand store: forms, pipeline lifecycle, generation
│   ├── gallery.ts             # IndexedDB-backed gallery store
│   ├── lightbox.ts, command.ts, toasts.ts (Sonner), selectors.ts
├── lib/
│   ├── router.ts              # paths, parseRoute, navigator bridge
│   ├── storage.ts             # storage report, cache clearing, persistence
│   ├── theme.ts, hooks.ts, item.ts, image.ts, audio.ts, prompts.ts, format.ts, idb.ts
├── components/
│   ├── ui/                    # button, dialog, popover, select, slider, switch,
│   │                          # toggle-group, tooltip, primitives, icons
│   ├── layout/                # Sidebar, Topbar, MobileNav
│   ├── studio/                # StageArea, EmptyState, GeneratingOverlay, LoadProgressView,
│   │   └── controls/          # ResultStage, ControlsPanel, ModelPicker, per-task controls, GenerateBar
│   ├── gallery/GalleryView.tsx
│   ├── models/ModelsView.tsx
│   ├── storage/StorageView.tsx
│   ├── benchmarks/BenchmarksView.tsx
│   ├── media/                 # AudioPlayer, WaveformBars
│   ├── CommandMenu.tsx, Lightbox.tsx, Onboarding.tsx
public/showcase/               # webp versions of the real generated examples
```

### How a generation runs

1. `buildRequest()` validates the active form and lowers it into a `GenerationJob` plus a `LoadDescriptor`.
2. `sessionKey()` checks whether the pipeline already on the GPU satisfies that descriptor. If not, the studio tracks load progress, calls `StudioEngine.ensureLoaded()` (disposes the old pipeline first, runs `checkAvailability`, then `from_pretrained` with the right memory strategy, quant, LoRA and precision), and keeps the UI responsive throughout.
3. `StudioEngine.run()` invokes the pipeline with a fresh `AbortController`, forwarding stage/step events and, for Qwen-Image, decoding live previews inside `callback_on_step_end`.
4. Outputs become PNG/WebP thumbnails, an MP4 + filmstrip (video) or WAV + waveform peaks (music), are stored in the gallery and shown on the stage with recipe, compare wipe (upscale/edit) and follow-up actions.
5. If the GPU runs out of memory or loses its device, the studio disposes the pipeline, switches the task to *Low VRAM*, reloads from cache and retries the same seed once automatically.

## Verification

- `npm test` — **59 unit tests**: dimension math, load-progress aggregation, request building/validation, LoRA/step/guidance recipes, catalogue integrity against `SUPPORTED_MODELS`, prompt presets, waveform extraction, formatting, storage-size accounting, router parsing, benchmark/showcase data and theme mapping.
- `tsc --noEmit` — strict type-check, zero errors.
- **Real WebGPU generation on the rebuilt UI** (Chrome 159, RTX 4060 Ti 8 GB, production bundle):
  - “Icy bonsai” — cached load in ≈ 2 s, 4 steps + decode in **10.5 s**, saved to IndexedDB with a valid WebP thumbnail, opened in the new viewer.
  - “Lighthouse at dusk” — repeated after the UI rebuild: **11 s** pure sampling, task kept the model warm, timing displayed in the result footer and toast.
  - The previous cold-cache (3.9 GB, 5 min 21 s) and 8 GB OOM → Low VRAM fallback measurements were re-checked against the same checkpoint and are presented in the app's Benchmarks view.
- **Routing & platform flows** exercised headlessly and headed: deep links (`/studio/video`, `/gallery`, `/models`, `/benchmarks`, `/storage`), browser back/forward, command palette navigation, 404 page, model popover, picture upload/aspect matching in Edit and Upscale, mobile layouts at 390 × 844.
- **Cache management** verified end-to-end in the browser: origin usage 3.35 GB with `bonsai-image-v1` + 2 kernel buckets → *Clear model cache* → 39 MB remaining, only `diffusers-studio` kept, gallery intact.
- **GitHub Pages** — workflow deploys successfully; live site loads with base-path assets, `showcase/` images, working deep links via `404.html`, and real-GPU adapter/compatibility checks (10/10 ready).
- **Not timed here:** Qwen-Image 2.1 (editing + live previews, 9.3 GB), Kandinsky ImageSR (4.4 GB), Wan 2.1 (6.7 GB) and ACE-Step (10.8 GB) passed compatibility checks but were not downloaded during testing; their call signatures and options follow the library's type declarations and docs. Running them on your machine adds your own timings to the Benchmarks view automatically.

## Licences and credits

- Application code: [MIT](LICENSE) — see [NOTICE](NOTICE) for third-party components.
- [Diffusers.js](https://github.com/huggingface/diffusers.js) © Hugging Face: Apache 2.0 — consumed as an npm dependency, not vendored.
- Model weights, LoRAs and tiny autoencoders belong to their authors and keep their own licences (Apache 2.0, MIT, CC BY-NC 4.0, Qwen research licence, FLUX Kommunity licence, Ideogram non-commercial terms). Check each row in **Models & vault** or on Hugging Face before commercial use.
- Fonts: Geist Sans & Geist Mono via Fontsource (SIL Open Font License).
- UI libraries: Radix UI (MIT), cmdk (MIT), Sonner (MIT), Lucide (ISC), React Router (MIT).
