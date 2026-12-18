import { useEffect, useState } from "react";
import { Command } from "cmdk";
import { Dialog as RadixDialog } from "radix-ui";
import {
  ArrowUpRight,
  Boxes,
  Database,
  Gauge,
  GalleryHorizontalEnd,
  Power,
  Search,
  Sparkles,
  Square,
  Download,
  CircleHelp,
  CornerDownLeft,
} from "lucide-react";
import { findModel, MODELS, TASK_ORDER, TASKS } from "../engine/catalog";
import { cn } from "../lib/cn";
import { REPO_URL } from "../lib/theme";
import { useCommandStore } from "../store/command";
import { useStudioStore } from "../store/studio";
import { TASK_ICONS } from "./ui/icons";
import { Kbd } from "./ui/primitives";

const GROUP_CLASS =
  "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.1em] [&_[cmdk-group-heading]]:text-fg-4";
const ITEM_CLASS =
  "group flex h-9 cursor-default select-none items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-fg-2 outline-none data-[selected=true]:bg-white/[0.065] data-[selected=true]:text-fg [&_[cmdk-item-shortcut]]:ml-auto [&_[cmdk-item-shortcut]]:font-mono [&_[cmdk-item-shortcut]]:text-[11px] [&_[cmdk-item-shortcut]]:text-fg-4";

export function CommandMenu() {
  const open = useCommandStore((s) => s.open);
  const setOpen = useCommandStore((s) => s.setOpen);
  const [search, setSearch] = useState("");
  const activeTask = useStudioStore((s) => s.activeTask);
  const generating = useStudioStore((s) => s.generating);
  const loaded = useStudioStore((s) => s.pipeline.loaded);

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const run = (action: () => void) => {
    setOpen(false);
    window.setTimeout(action, 20);
  };

  const loadedModel = loaded ? findModel(loaded.modelId) : undefined;

  return (
    <RadixDialog.Root open={open} onOpenChange={setOpen}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="radix-overlay fixed inset-0 z-[200] bg-black/70 backdrop-blur-[2px]" />
        <RadixDialog.Content
          aria-label="Command menu"
          className="radix-pop fixed left-1/2 top-[12vh] z-[210] w-[calc(100vw-1.5rem)] max-w-[580px] -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-panel shadow-[0_40px_110px_-18px_rgba(0,0,0,0.95)] focus:outline-none"
        >
          <RadixDialog.Title className="sr-only">Command menu</RadixDialog.Title>
          <Command loop className="flex max-h-[min(72dvh,560px)] flex-col">
            <div className="flex items-center gap-2.5 border-b border-line px-3.5">
              <Search className="size-4 shrink-0 text-fg-4" />
              <Command.Input
                autoFocus
                value={search}
                onValueChange={setSearch}
                placeholder="Search tasks, models and actions…"
                className="h-12 w-full bg-transparent text-[13.5px] text-fg outline-none placeholder:text-fg-4"
              />
              <Kbd>ESC</Kbd>
            </div>
            <Command.List className="overflow-y-auto p-1.5">
              <Command.Empty className="py-12 text-center text-[13px] text-fg-3">No matching commands.</Command.Empty>

              <Command.Group heading="Create" className={GROUP_CLASS}>
                {TASK_ORDER.map((task) => {
                  const meta = TASKS[task];
                  const Icon = TASK_ICONS[task];
                  const isCurrent = activeTask === task;
                  return (
                    <Command.Item
                      key={task}
                      value={`new ${meta.label} ${meta.title} ${meta.navHint}`}
                      onSelect={() =>
                        run(() => {
                          const state = useStudioStore.getState();
                          state.openTask(task);
                        })
                      }
                      className={ITEM_CLASS}
                    >
                      <Icon className="size-4 text-fg-3" style={{ color: isCurrent ? `rgb(${meta.theme.rgb})` : undefined }} />
                      <span className="truncate">{meta.title}</span>
                      <span cmdk-item-shortcut="">{meta.navHint}</span>
                    </Command.Item>
                  );
                })}
              </Command.Group>

              <Command.Group heading="Library" className={GROUP_CLASS}>
                <Command.Item value="gallery library results history" onSelect={() => run(() => useStudioStore.getState().setView("gallery"))} className={ITEM_CLASS}>
                  <GalleryHorizontalEnd className="size-4 text-fg-3" />
                  Open gallery
                  <span cmdk-item-shortcut="">Library</span>
                </Command.Item>
                <Command.Item value="models vault checkpoints licences benchmarks performance timings" onSelect={() => run(() => useStudioStore.getState().setView("models"))} className={ITEM_CLASS}>
                  <Boxes className="size-4 text-fg-3" />
                  Models &amp; vault
                  <span cmdk-item-shortcut="">Vault</span>
                </Command.Item>
                <Command.Item value="benchmarks performance test results timing showcase examples" onSelect={() => run(() => useStudioStore.getState().setView("benchmarks"))} className={ITEM_CLASS}>
                  <Gauge className="size-4 text-fg-3" />
                  Benchmarks &amp; examples
                  <span cmdk-item-shortcut="">Measured</span>
                </Command.Item>
                <Command.Item value="storage cache clear weights indexeddb delete free space downloaded models" onSelect={() => run(() => useStudioStore.getState().setView("storage"))} className={ITEM_CLASS}>
                  <Database className="size-4 text-fg-3" />
                  Storage &amp; cache
                  <span cmdk-item-shortcut="">Manage</span>
                </Command.Item>
              </Command.Group>

              <Command.Group heading="Models" className={GROUP_CLASS}>
                {MODELS.map((model) => (
                  <Command.Item
                    key={model.id}
                    value={`${model.family} ${model.name} ${model.variant} ${model.id} ${TASKS[model.task].label}`}
                    onSelect={() =>
                      run(() => {
                        const state = useStudioStore.getState();
                        state.setModel(model.task, model.id);
                        state.openTask(model.task);
                      })
                    }
                    className={ITEM_CLASS}
                  >
                    <span className="size-1.5 shrink-0 rounded-full" style={{ background: `rgb(${TASKS[model.task].theme.rgb})` }} />
                    <span className="truncate">{model.family}</span>
                    <span className="truncate text-[11.5px] text-fg-4">{model.variant}</span>
                    <span cmdk-item-shortcut="">{model.sizeLabel}</span>
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="Actions" className={GROUP_CLASS}>
                {generating ? (
                  <Command.Item value="stop cancel generation" onSelect={() => run(() => useStudioStore.getState().cancel())} className={ITEM_CLASS}>
                    <Square className="size-3.5 fill-current text-red-300" />
                    Stop generating
                    <span cmdk-item-shortcut="">Esc</span>
                  </Command.Item>
                ) : (
                  <Command.Item value="generate run create start" onSelect={() => run(() => useStudioStore.getState().generate())} className={ITEM_CLASS}>
                    <Sparkles className="size-4 text-fg-3" />
                    Generate with the current settings
                    <span cmdk-item-shortcut=""><span className="inline-flex items-center gap-0.5"><Kbd>⌘</Kbd><Kbd>↵</Kbd></span></span>
                  </Command.Item>
                )}
                <Command.Item value="load weights preload model only" onSelect={() => run(() => void useStudioStore.getState().loadOnly())} className={ITEM_CLASS}>
                  <Download className="size-4 text-fg-3" />
                  Load weights only {loadedModel ? `(${loadedModel.name} already loaded)` : ""}
                  <span cmdk-item-shortcut="">Warm up</span>
                </Command.Item>
                {loadedModel && (
                  <Command.Item value="eject unload free vram dispose model" onSelect={() => run(() => void useStudioStore.getState().disposeLoaded())} className={ITEM_CLASS}>
                    <Power className="size-4 text-fg-3" />
                    Eject {loadedModel.name} from the GPU
                    <span cmdk-item-shortcut="">Free VRAM</span>
                  </Command.Item>
                )}
                <Command.Item value="welcome onboarding tour help" onSelect={() => run(() => useStudioStore.getState().showOnboarding())} className={ITEM_CLASS}>
                  <CircleHelp className="size-4 text-fg-3" />
                  Show the welcome tour
                  <span cmdk-item-shortcut="">Help</span>
                </Command.Item>
                <Command.Item value="github source repository star" onSelect={() => run(() => window.open(REPO_URL, "_blank", "noopener"))} className={ITEM_CLASS}>
                  <ArrowUpRight className="size-4 text-fg-3" />
                  Open the repository on GitHub
                  <span cmdk-item-shortcut="">Source</span>
                </Command.Item>
              </Command.Group>
            </Command.List>
            <div className={cn("flex items-center justify-between gap-3 border-t border-line px-3.5 py-2.5 text-[11px] text-fg-4")}>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
                to navigate
                <span className="mx-1 text-fg-5">·</span>
                <CornerDownLeft className="size-3" />
                to run
              </span>
              <span className="font-mono">Diffusers Studio</span>
            </div>
          </Command>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
