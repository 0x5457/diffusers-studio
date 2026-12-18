import { useEffect, useRef } from "react";
import { ShieldCheck } from "lucide-react";
import { TASKS } from "../../engine/catalog";
import { useStudioStore } from "../../store/studio";
import { EditControls } from "./controls/EditControls";
import { GenerateBar } from "./controls/GenerateBar";
import { ImageControls } from "./controls/ImageControls";
import { ModelPicker } from "./controls/ModelPicker";
import { MusicControls } from "./controls/MusicControls";
import { UpscaleControls } from "./controls/UpscaleControls";
import { VideoControls } from "./controls/VideoControls";

export function ControlsPanel() {
  const task = useStudioStore((s) => s.activeTask);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [task]);
  return (
    <aside
      id="controls-panel"
      className="flex w-full shrink-0 scroll-mt-0 flex-col border-t border-white/[0.07] bg-ink-925/55 lg:h-full lg:w-[408px] lg:border-l lg:border-t-0 xl:w-[424px]"
      aria-label={`${TASKS[task].title} controls`}
    >
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-5 px-4 py-5 sm:px-5 lg:overflow-y-auto lg:pb-5">
        <ModelPicker task={task} />
        {task === "image" && <ImageControls />}
        {task === "edit" && <EditControls />}
        {task === "upscale" && <UpscaleControls />}
        {task === "video" && <VideoControls />}
        {task === "music" && <MusicControls />}
        <p className="flex items-start gap-2 px-1 pb-1 text-[11px] leading-relaxed text-mist-600">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
          Prompts, reference pictures and results stay in this browser. Only model weights and kernels are fetched from huggingface.co.
        </p>
      </div>
      <GenerateBar />
    </aside>
  );
}
