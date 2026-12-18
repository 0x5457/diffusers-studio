import { useEffect } from "react";
import { TASKS } from "../../engine/catalog";
import { themeVars } from "../../lib/theme";
import { useLightboxStore } from "../../store/lightbox";
import { useStudioStore } from "../../store/studio";
import { ControlsPanel } from "./ControlsPanel";
import { StageArea } from "./StageArea";

export function StudioView() {
  const activeTask = useStudioStore((s) => s.activeTask);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const state = useStudioStore.getState();
      if (state.onboardingOpen || useLightboxStore.getState().items.length > 0) return;
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key === "Enter") {
        event.preventDefault();
        if (!state.generating) state.generate();
      } else if (event.key === "Escape" && state.generating && state.generating.phase !== "saving") {
        event.preventDefault();
        state.cancel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const preventFileNavigation = (event: DragEvent) => {
      if (event.dataTransfer?.types?.includes("Files")) event.preventDefault();
    };
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of items) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (!files.length) return;
      const state = useStudioStore.getState();
      if (state.activeTask === "edit") {
        event.preventDefault();
        void state.addEditImages(files);
      } else if (state.activeTask === "upscale") {
        event.preventDefault();
        void state.setUpscalePicture(files[0]!);
      }
    };
    window.addEventListener("dragover", preventFileNavigation);
    window.addEventListener("drop", preventFileNavigation);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("dragover", preventFileNavigation);
      window.removeEventListener("drop", preventFileNavigation);
      window.removeEventListener("paste", onPaste);
    };
  }, []);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden" style={themeVars(TASKS[activeTask].theme)}>
      <StageArea />
      <ControlsPanel />
    </div>
  );
}
